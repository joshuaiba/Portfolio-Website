import type { APIRoute } from 'astro';
import { json, spotifyDeps } from '../../server/context.ts';
import { status } from '../../server/spotify.ts';

export const prerender = false;

/** Public: is a listening snapshot shared? (No account details.) */
export const GET: APIRoute = async () => {
  try {
    const s = await status(spotifyDeps());
    return json({ published: s.published, publishedAt: s.publishedAt });
  } catch {
    return json({ published: false, publishedAt: null });
  }
};
