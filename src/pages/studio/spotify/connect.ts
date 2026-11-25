import type { APIRoute } from 'astro';
import { backToStudio, spotifyDeps } from '../../../server/context.ts';
import { SpotifyError, beginAuthorization } from '../../../server/spotify.ts';

export const prerender = false;

export const POST: APIRoute = async ({ locals }) => {
  if (!locals.owner) return new Response('Owner only.', { status: 401 });
  try {
    const url = await beginAuthorization(spotifyDeps(), locals.owner);
    return new Response(null, { status: 303, headers: { Location: url } });
  } catch (e) {
    return backToStudio('music', { error: e instanceof SpotifyError && e.status === 503 ? 'spotify-setup' : 'spotify' });
  }
};
