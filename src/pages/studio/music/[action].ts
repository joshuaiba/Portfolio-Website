import type { APIRoute } from 'astro';
import { backToStudio, spotifyDeps } from '../../../server/context.ts';
import { SpotifyError, publish, unpublish } from '../../../server/spotify.ts';

export const prerender = false;

export const POST: APIRoute = async ({ locals, params }) => {
  if (!locals.owner) return new Response('Owner only.', { status: 401 });
  const deps = spotifyDeps();
  try {
    if (params.action === 'publish' || params.action === 'refresh') {
      await publish(deps);
      return backToStudio('music', { notice: params.action === 'publish' ? 'published' : 'refreshed' });
    }
    if (params.action === 'unpublish') {
      await unpublish(deps.store);
      return backToStudio('music', { notice: 'unpublished' });
    }
    return new Response('Unknown action.', { status: 404 });
  } catch (e) {
    const code = e instanceof SpotifyError ? (e.status === 429 ? 'rate' : e.status === 401 ? 'reconnect' : e.status === 403 ? 'forbidden' : 'spotify') : 'spotify';
    return backToStudio('music', { error: code });
  }
};
