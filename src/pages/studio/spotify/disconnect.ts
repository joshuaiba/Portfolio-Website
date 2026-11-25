import type { APIRoute } from 'astro';
import { backToStudio, spotifyDeps } from '../../../server/context.ts';
import { disconnect } from '../../../server/spotify.ts';

export const prerender = false;

export const POST: APIRoute = async ({ locals }) => {
  if (!locals.owner) return new Response('Owner only.', { status: 401 });
  await disconnect(spotifyDeps());
  return backToStudio('music', { notice: 'disconnected' });
};
