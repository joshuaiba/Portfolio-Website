import type { APIRoute } from 'astro';
import { backToStudio, spotifyDeps } from '../../../server/context.ts';
import { finishAuthorization } from '../../../server/spotify.ts';

export const prerender = false;

// Spotify redirects the owner's browser here. The state must match a pending
// authorization started by this same owner session.
export const GET: APIRoute = async ({ locals, url }) => {
  if (!locals.owner) return backToStudio('music', { error: 'signed-out' });
  try {
    const result = await finishAuthorization(spotifyDeps(), locals.owner, url.searchParams);
    return backToStudio('music', { notice: result === 'declined' ? 'declined' : 'connected' });
  } catch {
    return backToStudio('music', { error: 'state' });
  }
};
