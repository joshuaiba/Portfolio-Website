/**
 * The owner's Spotify connection (prompt 05), built on spotify/provider.mjs.
 *
 * - Authorization Code with PKCE. State and verifier are single-use, expire
 *   after 10 minutes and are bound to the owner's session id.
 * - Tokens are encrypted (AES-256-GCM) before they reach storage; only the
 *   server ever sees them. Access is refreshed once when expired; a revoked
 *   grant disconnects and asks the owner to connect again.
 * - Visitors never use the owner's credentials: the public listening room
 *   reads a snapshot the owner explicitly published. Unpublishing or
 *   disconnecting deletes the snapshot and invalidates the private cache.
 */

import { createHash } from 'node:crypto';
// Plain ESM module from the kit (spotify/provider.mjs).
import { fetchShelf as kitFetchShelf, ProviderError as KitProviderError } from '../../spotify/provider.mjs';
import { openString, randomToken, sealString } from './crypto.ts';
import type { Store } from './store.ts';
import { KINDS, RANGES, isRange, type Kind, type Range, type ShelfItem, type ShelfPage } from '../lib/shelf.ts';

type FetchShelf = (token: string, kind: Kind, range: Range, offset: number, request?: typeof fetch) => Promise<ShelfPage>;
const fetchShelf = kitFetchShelf as FetchShelf;

export class SpotifyError extends Error {
  status: number;
  retryAfter: string | null;
  constructor(message: string, status: number, retryAfter: string | null = null) {
    super(message);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

export interface SpotifyDeps {
  store: Store;
  clientId: string | null;
  redirectUri: string | null;
  encryptionKey: string | null;
  request?: typeof fetch;
  now?: () => number;
}

interface Tokens {
  access: string;
  refresh: string;
  expires: number;
}

export interface Snapshot {
  publishedAt: string;
  shelves: Record<Range, Record<Kind, ShelfItem[]>>;
}

const KEY = {
  pending: (state: string) => `spotify:pending:${state}`,
  tokens: 'spotify:tokens',
  connectedAt: 'spotify:connected-at',
  snapshot: 'music:snapshot',
  cacheGen: 'music:cache-gen',
  cache: (gen: number, kind: Kind, range: Range, offset: number) => `music:cache:${gen}:${kind}:${range}:${offset}`,
};

const AUTH_TTL = 600;
const PRIVATE_CACHE_TTL = 60;
const MAX_PAGES = 10;
export const PUBLIC_PAGE = 20;

function toError(e: unknown): SpotifyError {
  if (e instanceof SpotifyError) return e;
  if (e instanceof KitProviderError) {
    const err = e as { status: number; message: string; retryAfter?: string | null };
    return new SpotifyError(err.message, err.status, err.retryAfter ?? null);
  }
  return new SpotifyError('Spotify could not be reached.', 502);
}

export function configured(deps: SpotifyDeps) {
  return Boolean(deps.clientId && deps.redirectUri && deps.encryptionKey);
}

function requireConfig(deps: SpotifyDeps) {
  if (!configured(deps)) throw new SpotifyError('Spotify isn’t configured on the server yet (SPOTIFY_CLIENT_ID, TOKEN_ENCRYPTION_KEY, SITE_URL).', 503);
  return { clientId: deps.clientId!, redirectUri: deps.redirectUri!, key: deps.encryptionKey! };
}

// ---- authorization ------------------------------------------------------

export async function beginAuthorization(deps: SpotifyDeps, sessionId: string): Promise<string> {
  const { clientId, redirectUri } = requireConfig(deps);
  const state = randomToken();
  const verifier = randomToken(48);
  await deps.store.set(KEY.pending(state), { sessionId, verifier }, { ttlSeconds: AUTH_TTL });
  const url = new URL('https://accounts.spotify.com/authorize');
  url.search = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: 'user-top-read',
    state,
    code_challenge_method: 'S256',
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
  }).toString();
  return url.href;
}

async function tokenRequest(deps: SpotifyDeps, fields: Record<string, string>): Promise<{ access_token: string; refresh_token?: string; expires_in: number }> {
  const { clientId } = requireConfig(deps);
  const res = await (deps.request ?? fetch)('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, ...fields }),
    signal: AbortSignal.timeout(15000),
  });
  if (res.status === 400 || res.status === 401) throw new SpotifyError('Spotify needs to be connected again.', 401);
  if (!res.ok) throw new SpotifyError('Spotify could not issue a token.', res.status, res.headers.get('retry-after'));
  const body = (await res.json()) as { access_token?: string; refresh_token?: string; expires_in?: number };
  if (!body.access_token) throw new SpotifyError('Spotify returned an incomplete token.', 502);
  return { access_token: body.access_token, refresh_token: body.refresh_token, expires_in: body.expires_in ?? 3600 };
}

async function saveTokens(deps: SpotifyDeps, t: Tokens) {
  const { key } = requireConfig(deps);
  await deps.store.set(KEY.tokens, sealString(JSON.stringify(t), key, 'spotify-tokens'));
}

async function loadTokens(deps: SpotifyDeps): Promise<Tokens | null> {
  const { key } = requireConfig(deps);
  const sealed = await deps.store.get<string>(KEY.tokens);
  if (!sealed) return null;
  try {
    return JSON.parse(openString(sealed, key, 'spotify-tokens')) as Tokens;
  } catch {
    return null; // key rotated or data tampered: treat as disconnected
  }
}

/** Completes the redirect. Returns 'declined' when the owner said no on Spotify. */
export async function finishAuthorization(deps: SpotifyDeps, sessionId: string, params: URLSearchParams): Promise<'connected' | 'declined'> {
  const { redirectUri } = requireConfig(deps);
  const state = params.get('state') ?? '';
  const pending = state ? await deps.store.take<{ sessionId: string; verifier: string }>(KEY.pending(state)) : null;
  if (!pending || pending.sessionId !== sessionId) throw new SpotifyError('This authorization expired or didn’t start here. Connect again from the studio.', 400);
  if (params.get('error')) return 'declined';
  const code = params.get('code');
  if (!code) throw new SpotifyError('Spotify didn’t return an authorization code.', 400);
  const t = await tokenRequest(deps, { grant_type: 'authorization_code', code, redirect_uri: redirectUri, code_verifier: pending.verifier });
  if (!t.refresh_token) throw new SpotifyError('Spotify didn’t return a refresh token.', 502);
  const now = (deps.now ?? Date.now)();
  await saveTokens(deps, { access: t.access_token, refresh: t.refresh_token, expires: now + t.expires_in * 1000 });
  await deps.store.set(KEY.connectedAt, new Date(now).toISOString());
  await invalidatePrivateCache(deps.store);
  return 'connected';
}

let refreshing: Promise<Tokens> | null = null;

async function accessToken(deps: SpotifyDeps, force = false): Promise<string> {
  const tokens = await loadTokens(deps);
  if (!tokens) throw new SpotifyError('Connect Spotify from the studio first.', 401);
  const now = (deps.now ?? Date.now)();
  if (!force && tokens.expires - 30000 > now) return tokens.access;
  // One refresh at a time; concurrent requests share it.
  refreshing ??= (async () => {
    try {
      const t = await tokenRequest(deps, { grant_type: 'refresh_token', refresh_token: tokens.refresh });
      const next = { access: t.access_token, refresh: t.refresh_token ?? tokens.refresh, expires: (deps.now ?? Date.now)() + t.expires_in * 1000 };
      await saveTokens(deps, next);
      return next;
    } catch (e) {
      if (e instanceof SpotifyError && e.status === 401) await disconnect(deps); // revoked grant
      throw e;
    }
  })().finally(() => {
    refreshing = null;
  });
  return (await refreshing).access;
}

// ---- shelves -------------------------------------------------------------

async function invalidatePrivateCache(store: Store) {
  const gen = (await store.get<number>(KEY.cacheGen)) ?? 0;
  await store.set(KEY.cacheGen, gen + 1);
}

/** Live shelf page for the owner's private preview (cached ~1 minute). */
export async function ownerShelf(deps: SpotifyDeps, kind: Kind, range: Range, offset: number): Promise<ShelfPage> {
  if (!KINDS.includes(kind) || !isRange(range) || !Number.isSafeInteger(offset) || offset < 0) throw new SpotifyError('Unknown shelf.', 400);
  const gen = (await deps.store.get<number>(KEY.cacheGen)) ?? 0;
  const cacheKey = KEY.cache(gen, kind, range, offset);
  const hit = await deps.store.get<ShelfPage>(cacheKey);
  if (hit) return hit;
  let page: ShelfPage;
  try {
    page = await fetchShelf(await accessToken(deps), kind, range, offset, deps.request);
  } catch (e) {
    const err = toError(e);
    if (err.status !== 401) throw err;
    try {
      page = await fetchShelf(await accessToken(deps, true), kind, range, offset, deps.request);
    } catch (again) {
      throw toError(again);
    }
  }
  await deps.store.set(cacheKey, page, { ttlSeconds: PRIVATE_CACHE_TTL });
  return page;
}

/** Fetch every page for every range and both kinds, in Spotify's order. */
export async function buildSnapshot(deps: SpotifyDeps): Promise<Snapshot> {
  const shelves = {} as Snapshot['shelves'];
  for (const range of RANGES) {
    shelves[range] = {} as Record<Kind, ShelfItem[]>;
    for (const kind of KINDS) {
      const items: ShelfItem[] = [];
      let offset: number | null = 0;
      for (let pages = 0; offset !== null && pages < MAX_PAGES; pages++) {
        const page: ShelfPage = await ownerShelf(deps, kind, range, offset);
        const seen = new Set(items.map((i) => i.id));
        items.push(...page.items.filter((i) => !seen.has(i.id)));
        offset = page.items.length ? page.next : null;
      }
      shelves[range][kind] = items;
    }
  }
  return { publishedAt: new Date((deps.now ?? Date.now)()).toISOString(), shelves };
}

export async function publish(deps: SpotifyDeps): Promise<Snapshot> {
  const snapshot = await buildSnapshot(deps);
  await deps.store.set(KEY.snapshot, snapshot);
  return snapshot;
}

export async function unpublish(store: Store) {
  await store.del(KEY.snapshot);
}

export async function disconnect(deps: SpotifyDeps) {
  await deps.store.del(KEY.tokens, KEY.connectedAt, KEY.snapshot);
  await invalidatePrivateCache(deps.store);
}

export async function status(deps: SpotifyDeps) {
  const [tokens, connectedAt, snapshot] = await Promise.all([
    deps.store.get<string>(KEY.tokens),
    deps.store.get<string>(KEY.connectedAt),
    deps.store.get<Snapshot>(KEY.snapshot),
  ]);
  return {
    configured: configured(deps),
    connected: Boolean(tokens),
    connectedAt,
    published: Boolean(snapshot),
    publishedAt: snapshot?.publishedAt ?? null,
  };
}

/** Public, paginated read of the published snapshot. Null when not shared. */
export async function publicShelf(store: Store, kind: Kind, range: Range, offset: number, pageSize = PUBLIC_PAGE): Promise<ShelfPage | null> {
  const snapshot = await store.get<Snapshot>(KEY.snapshot);
  if (!snapshot) return null;
  const all = snapshot.shelves[range]?.[kind] ?? [];
  const items = all.slice(offset, offset + pageSize);
  return {
    source: 'spotify',
    kind,
    range,
    items,
    next: offset + pageSize < all.length ? offset + pageSize : null,
    fetchedAt: snapshot.publishedAt,
  };
}

export async function isPublished(store: Store) {
  return Boolean(await store.get(KEY.snapshot));
}
