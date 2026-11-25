import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { decrypt, encrypt, hashPassword, sign, unsign, verifyPassword } from '../src/server/crypto.ts';
import { FileStore, RestStore } from '../src/server/store.ts';
import { login, LoginError, ownerSession, sameOrigin } from '../src/server/session.ts';
import * as spotify from '../src/server/spotify.ts';

const key = randomBytes(32).toString('base64');
const tempStore = () => new FileStore(join(mkdtempSync(join(tmpdir(), 'board-')), 'store.json'));

test('passwords hash with scrypt and verify in constant time', async () => {
  const hash = await hashPassword('correct horse battery');
  assert.match(hash, /^scrypt\$/);
  assert.equal(await verifyPassword('correct horse battery', hash), true);
  assert.equal(await verifyPassword('wrong horse battery', hash), false);
  await assert.rejects(() => hashPassword('short'));
});

test('signed cookies reject tampering; sealed values are bound to their purpose', () => {
  const s = sign('abc', 'secret');
  assert.equal(unsign(s, 'secret'), 'abc');
  assert.equal(unsign(s.replace('abc', 'abd'), 'secret'), null);
  assert.equal(unsign(s, 'other'), null);
  const sealed = encrypt('refresh-token', key, 'spotify-tokens');
  assert.equal(decrypt(sealed, key, 'spotify-tokens').toString(), 'refresh-token');
  assert.ok(!sealed.toString('latin1').includes('refresh-token'));
  assert.throws(() => decrypt(sealed, key, 'other-purpose'));
});

test('file store: ttl, single-use take and serialized compare-and-set', async () => {
  const store = tempStore();
  await store.set('a', { n: 1 });
  assert.deepEqual(await store.get('a'), { n: 1 });
  await store.set('gone', 1, { ttlSeconds: -1 });
  assert.equal(await store.get('gone'), null);
  assert.deepEqual(await store.take('a'), { n: 1 });
  assert.equal(await store.take('a'), null);
  // Two writers race from version 0: exactly one wins.
  const [x, y] = await Promise.all([store.cas('doc', 0, 'first'), store.cas('doc', 0, 'second')]);
  assert.equal([x.ok, y.ok].filter(Boolean).length, 1);
  const loser = x.ok ? y : x;
  assert.equal(loser.ok, false);
  if (!loser.ok) assert.equal(loser.current?.version, 1);
  const next = await store.cas('doc', 1, 'third');
  assert.ok(next.ok && next.record.version === 2);
});

test('REST store speaks the Upstash command protocol', async () => {
  const sent: unknown[] = [];
  const fake = (async (_url: string, init: RequestInit) => {
    const args = JSON.parse(String(init.body));
    sent.push(args);
    if (args[0] === 'GET') return Response.json({ result: JSON.stringify({ hello: 'world' }) });
    if (args[0] === 'EVAL') return Response.json({ result: [1, args[5]] });
    return Response.json({ result: 'OK' });
  }) as typeof fetch;
  const store = new RestStore('https://kv.example', 'token', fake);
  assert.deepEqual(await store.get('k'), { hello: 'world' });
  await store.set('k', 1, { ttlSeconds: 60 });
  const cas = await store.cas('doc', 0, { a: 1 });
  assert.ok(cas.ok);
  assert.deepEqual(sent[1], ['SET', 'k', '1', 'EX', '60']);
});

test('owner login: password, rate limit and server-side session', async () => {
  const store = tempStore();
  const passwordHash = await hashPassword('a long owner password');
  await assert.rejects(() => login(store, { password: 'nope', passwordHash, secret: 's', clientKey: 'ip' }), LoginError);
  const { cookie, id } = await login(store, { password: 'a long owner password', passwordHash, secret: 's', clientKey: 'ip' });
  assert.equal(await ownerSession(store, 's', cookie), id);
  assert.equal(await ownerSession(store, 's', `${id}.forged`), null);
  for (let i = 0; i < 8; i++) await login(store, { password: 'x', passwordHash, secret: 's', clientKey: 'ip2' }).catch(() => {});
  await assert.rejects(
    () => login(store, { password: 'a long owner password', passwordHash, secret: 's', clientKey: 'ip2' }),
    (e: LoginError) => e.status === 429,
  );
});

test('mutations must come from the site origin', () => {
  const req = (origin?: string) => new Request('https://board.example/studio/x', { method: 'POST', headers: origin ? { origin } : {} });
  assert.equal(sameOrigin(req('https://board.example'), null), true);
  assert.equal(sameOrigin(req('https://evil.example'), null), false);
  assert.equal(sameOrigin(req(), null), false);
});

// ---- Spotify -----------------------------------------------------------

function fakeSpotify(opts: { revoke?: boolean } = {}) {
  const calls: string[] = [];
  let tokenN = 0;
  const request = (async (input: string | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    if (url.hostname === 'accounts.spotify.com') {
      const body = new URLSearchParams(String(init?.body));
      calls.push(`token:${body.get('grant_type')}`);
      if (opts.revoke && body.get('grant_type') === 'refresh_token') return Response.json({ error: 'invalid_grant' }, { status: 400 });
      tokenN++;
      return Response.json({ access_token: `access-${tokenN}`, refresh_token: 'refresh-1', expires_in: 3600 });
    }
    const auth = (init?.headers as Record<string, string>).Authorization;
    calls.push(`${url.pathname}?${url.searchParams.get('time_range')}&${url.searchParams.get('offset')} ${auth}`);
    const offset = Number(url.searchParams.get('offset'));
    const kind = url.pathname.endsWith('tracks') ? 'tracks' : 'artists';
    const total = 60;
    const items = Array.from({ length: Math.min(50, total - offset) }, (_, i) => ({
      id: `${kind}-${offset + i}`,
      name: `${kind} ${offset + i}`,
      artists: [{ name: 'A' }],
      external_urls: { spotify: `https://open.spotify.com/${kind}/${offset + i}` },
    }));
    return Response.json({ items, next: offset + 50 < total ? `https://api.spotify.com/v1/me/top/${kind}?offset=${offset + 50}` : null });
  }) as typeof fetch;
  return { request, calls };
}

async function connected(opts: { revoke?: boolean } = {}) {
  const store = tempStore();
  const fake = fakeSpotify(opts);
  let now = 1_000_000;
  const deps: spotify.SpotifyDeps = {
    store,
    clientId: 'client',
    redirectUri: 'https://board.example/studio/spotify/callback',
    encryptionKey: key,
    request: fake.request,
    now: () => now,
  };
  const url = new URL(await spotify.beginAuthorization(deps, 'session-1'));
  assert.equal(url.searchParams.get('scope'), 'user-top-read');
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
  const state = url.searchParams.get('state')!;
  assert.equal(await spotify.finishAuthorization(deps, 'session-1', new URLSearchParams({ state, code: 'c' })), 'connected');
  return { deps, store, fake, advance: (ms: number) => (now += ms), state };
}

test('spotify: state is single-use and bound to the owner session; denial is reported', async () => {
  const store = tempStore();
  const deps: spotify.SpotifyDeps = { store, clientId: 'c', redirectUri: 'https://x/cb', encryptionKey: key, request: fakeSpotify().request };
  const state = new URL(await spotify.beginAuthorization(deps, 'owner')).searchParams.get('state')!;
  await assert.rejects(() => spotify.finishAuthorization(deps, 'someone-else', new URLSearchParams({ state, code: 'c' })));
  // The failed attempt consumed the state, so it cannot be replayed.
  await assert.rejects(() => spotify.finishAuthorization(deps, 'owner', new URLSearchParams({ state, code: 'c' })));
  const state2 = new URL(await spotify.beginAuthorization(deps, 'owner')).searchParams.get('state')!;
  assert.equal(await spotify.finishAuthorization(deps, 'owner', new URLSearchParams({ state: state2, error: 'access_denied' })), 'declined');
  assert.equal((await spotify.status(deps)).connected, false);
});

test('spotify: tokens are encrypted at rest and refreshed once when expired', async () => {
  const { deps, store, fake, advance } = await connected();
  const raw = JSON.stringify(await store.get('spotify:tokens'));
  assert.ok(!raw.includes('access-1') && !raw.includes('refresh-1'));
  await spotify.ownerShelf(deps, 'tracks', 'medium_term', 0);
  advance(2 * 3600 * 1000);
  await Promise.all([spotify.ownerShelf(deps, 'tracks', 'short_term', 0), spotify.ownerShelf(deps, 'artists', 'short_term', 0)]);
  assert.equal(fake.calls.filter((c) => c === 'token:refresh_token').length, 1);
  assert.ok(fake.calls.some((c) => c.endsWith('Bearer access-2')));
});

test('spotify: a revoked grant disconnects', async () => {
  const { deps, advance } = await connected({ revoke: true });
  advance(2 * 3600 * 1000);
  await assert.rejects(() => spotify.ownerShelf(deps, 'tracks', 'medium_term', 0), (e: spotify.SpotifyError) => e.status === 401);
  assert.equal((await spotify.status(deps)).connected, false);
});

test('spotify: publish snapshots every page in order; unpublish and disconnect clear it', async () => {
  const { deps, store } = await connected();
  assert.equal(await spotify.publicShelf(store, 'tracks', 'medium_term', 0), null);
  await spotify.publish(deps);
  const first = (await spotify.publicShelf(store, 'tracks', 'medium_term', 0))!;
  assert.equal(first.items.length, spotify.PUBLIC_PAGE);
  assert.deepEqual(first.items.map((i) => i.rank), Array.from({ length: 20 }, (_, i) => i + 1));
  const last = (await spotify.publicShelf(store, 'tracks', 'medium_term', 40))!;
  assert.equal(last.items.length, 20);
  assert.equal(last.next, null);
  assert.equal(last.items.at(-1)!.rank, 60);
  await spotify.unpublish(store);
  assert.equal(await spotify.publicShelf(store, 'tracks', 'medium_term', 0), null);
  await spotify.publish(deps);
  await spotify.disconnect(deps);
  assert.equal(await spotify.publicShelf(store, 'artists', 'long_term', 0), null);
  assert.deepEqual(
    { connected: (await spotify.status(deps)).connected, published: (await spotify.status(deps)).published },
    { connected: false, published: false },
  );
});

test('spotify: bad shelf requests are rejected before reaching Spotify', async () => {
  const { deps } = await connected();
  await assert.rejects(() => spotify.ownerShelf(deps, 'tracks', 'lifetime' as never, 0), (e: spotify.SpotifyError) => e.status === 400);
  await assert.rejects(() => spotify.ownerShelf(deps, 'tracks', 'short_term', -1), (e: spotify.SpotifyError) => e.status === 400);
});
