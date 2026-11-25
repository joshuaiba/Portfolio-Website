import type { APIRoute } from 'astro';
import { readFile } from 'node:fs/promises';
import { join, normalize, resolve } from 'node:path';

export const prerender = false;

/** Development only: serves studio uploads from .data/media/public. Production uses Vercel Blob URLs. */
export const GET: APIRoute = async ({ params }) => {
  if (!import.meta.env.DEV) return new Response('Not found', { status: 404 });
  const root = resolve('.data/media/public');
  const file = normalize(join(root, params.path ?? ''));
  if (!file.startsWith(root)) return new Response('Not found', { status: 404 });
  try {
    return new Response(await readFile(file), { headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'no-store' } });
  } catch {
    return new Response('Not found', { status: 404 });
  }
};
