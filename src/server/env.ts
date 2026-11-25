/**
 * Server configuration. Every secret comes from the environment (Vercel
 * project settings, or a local .env that is git-ignored); nothing is
 * committed. See docs/OWNER-SETUP.md.
 */

export interface ServerEnv {
  /** Public origin, e.g. https://joshuabumatay.com. Used for redirect URIs and Origin checks. */
  siteUrl: string | null;
  /** scrypt hash from `npm run owner:hash`. */
  ownerPasswordHash: string | null;
  /** ≥ 32 random bytes, base64. Signs the owner session cookie. */
  sessionSecret: string | null;
  /** 32 random bytes, base64. Encrypts Spotify tokens and private originals. */
  encryptionKey: string | null;
  spotifyClientId: string | null;
  /** Exact redirect URI registered with Spotify. Defaults to {siteUrl}/studio/spotify/callback. */
  spotifyRedirectUri: string | null;
  /** Upstash / Vercel KV REST endpoint and token. */
  kvUrl: string | null;
  kvToken: string | null;
  /** Vercel Blob read-write token. */
  blobToken: string | null;
  /** Vercel deploy hook: publishing content rebuilds the static pages. */
  deployHookUrl: string | null;
  /** Bearer secret for /api/cron/music (Vercel Cron sends it). */
  cronSecret: string | null;
  production: boolean;
}

const read = (name: string): string | null => {
  const v = process.env[name];
  return v && v.trim() ? v.trim() : null;
};

export function serverEnv(): ServerEnv {
  const siteUrl = read('SITE_URL')?.replace(/\/+$/, '') ?? null;
  return {
    siteUrl,
    ownerPasswordHash: read('OWNER_PASSWORD_HASH'),
    sessionSecret: read('SESSION_SECRET'),
    encryptionKey: read('TOKEN_ENCRYPTION_KEY'),
    spotifyClientId: read('SPOTIFY_CLIENT_ID'),
    spotifyRedirectUri: read('SPOTIFY_REDIRECT_URI') ?? (siteUrl ? `${siteUrl}/studio/spotify/callback` : null),
    kvUrl: read('KV_REST_API_URL') ?? read('UPSTASH_REDIS_REST_URL'),
    kvToken: read('KV_REST_API_TOKEN') ?? read('UPSTASH_REDIS_REST_TOKEN'),
    blobToken: read('BLOB_READ_WRITE_TOKEN'),
    deployHookUrl: read('DEPLOY_HOOK_URL'),
    cronSecret: read('CRON_SECRET'),
    production: process.env.NODE_ENV === 'production' || Boolean(read('VERCEL')),
  };
}

export class ConfigError extends Error {}

export function need<T>(value: T | null, name: string): T {
  if (value === null || value === undefined) throw new ConfigError(`${name} is not configured. See docs/OWNER-SETUP.md.`);
  return value;
}
