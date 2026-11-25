import type { APIRoute } from 'astro';
import { json, spotifyDeps } from '../../server/context.ts';
import { SpotifyError, ownerShelf, publicShelf } from '../../server/spotify.ts';
import { KINDS, isRange, type Kind } from '../../lib/shelf.ts';

export const prerender = false;

/**
 * GET /api/shelf?kind=tracks&range=medium_term&offset=0
 * Visitors read the owner's published snapshot. `preview=1` (owner only)
 * reads live from Spotify for the studio preview.
 */
export const GET: APIRoute = async ({ url, locals }) => {
  const kind = url.searchParams.get('kind') as Kind;
  const range = url.searchParams.get('range');
  const offset = Number(url.searchParams.get('offset') ?? 0);
  if (!KINDS.includes(kind) || !isRange(range) || !Number.isSafeInteger(offset) || offset < 0) {
    return json({ error: 'Unknown shelf.' }, 400);
  }
  const deps = spotifyDeps();
  if (url.searchParams.get('preview') === '1') {
    if (!locals.owner) return json({ error: 'Owner only.' }, 401);
    try {
      return json(await ownerShelf(deps, kind, range, offset));
    } catch (e) {
      const err = e instanceof SpotifyError ? e : new SpotifyError('Spotify could not be reached.', 502);
      const message =
        err.status === 429 ? 'Spotify is rate limiting requests.' : err.status === 403 ? 'Spotify refused: check the app’s user allowlist.' : err.message;
      return json({ error: message }, err.status, err.retryAfter ? { 'Retry-After': err.retryAfter } : {});
    }
  }
  const page = await publicShelf(deps.store, kind, range, offset);
  if (!page) return json({ error: 'The listening room isn’t shared yet.' }, 404);
  return json(page);
};
