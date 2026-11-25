/** Wires environment and storage into the server services. */

import { serverEnv } from './env.ts';
import { getStore } from './store.ts';
import type { SpotifyDeps } from './spotify.ts';

export function spotifyDeps(): SpotifyDeps {
  const env = serverEnv();
  return {
    store: getStore(),
    clientId: env.spotifyClientId,
    redirectUri: env.spotifyRedirectUri,
    encryptionKey: env.encryptionKey,
  };
}

/** 303 back to a studio tab with a notice code (never echoes free text). */
export function backToStudio(tab: string, params: Record<string, string> = {}) {
  const q = new URLSearchParams({ tab, ...params });
  return new Response(null, { status: 303, headers: { Location: `/studio?${q}` } });
}

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
  });
