import type { APIRoute } from 'astro';
import { serverEnv } from '../../../server/env.ts';
import { json, spotifyDeps } from '../../../server/context.ts';
import { publish, status } from '../../../server/spotify.ts';

export const prerender = false;

/** Daily refresh of an already-published snapshot (Vercel Cron, CRON_SECRET bearer). */
export const GET: APIRoute = async ({ request }) => {
  const secret = serverEnv().cronSecret;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) return json({ error: 'Unauthorized' }, 401);
  const deps = spotifyDeps();
  const s = await status(deps);
  if (!s.published || !s.connected) return json({ refreshed: false });
  await publish(deps);
  return json({ refreshed: true });
};
