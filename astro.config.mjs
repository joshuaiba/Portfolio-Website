// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import { createReadStream, cpSync, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * The kit's runtime artwork lives in ./assets (catalog paths are
 * "assets/props/…"). Serve those folders at /assets in dev and copy them into
 * the build, so catalog paths work unchanged. Illustrative development photos
 * (assets/media) are only shipped when drafts are shown.
 */
const ROOT = fileURLToPath(new URL('.', import.meta.url));

// Local secrets for the studio and Spotify live in a git-ignored .env file;
// on Vercel they come from the project's environment variables.
try {
  process.loadEnvFile(join(ROOT, '.env'));
} catch {
  /* no .env: fine */
}
const SHOW_DRAFTS = process.env.SHOW_DRAFTS === 'true';
const PUBLIC_DIRS = ['props', 'sleeves', 'surfaces', 'photos'];
const TYPES = { '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4', '.vtt': 'text/vtt' };

/** @returns {import('astro').AstroIntegration} */
function kitAssets() {
  return {
    name: 'kit-assets',
    hooks: {
      'astro:config:setup': ({ updateConfig }) => {
        updateConfig({
          vite: {
            plugins: [
              {
                name: 'kit-assets-dev',
                configureServer(server) {
                  // Dev only: design plates for the ?overlay alignment check.
                  server.middlewares.use('/design', (req, res, next) => {
                    const path = decodeURIComponent((req.url ?? '').split('?')[0]);
                    const file = normalize(join(ROOT, 'design', path));
                    if (!file.startsWith(resolve(ROOT, 'design', 'screens')) || !existsSync(file) || !statSync(file).isFile()) return next();
                    res.setHeader('Content-Type', 'image/jpeg');
                    createReadStream(file).pipe(res);
                  });
                  server.middlewares.use('/assets', (req, res, next) => {
                    const path = decodeURIComponent((req.url ?? '').split('?')[0]);
                    const file = normalize(join(ROOT, 'assets', path));
                    const dir = path.split('/')[1];
                    const allowed = [...PUBLIC_DIRS, 'media'].includes(dir) && file.startsWith(resolve(ROOT, 'assets'));
                    if (!allowed || !existsSync(file) || !statSync(file).isFile()) return next();
                    res.setHeader('Content-Type', TYPES[/** @type {keyof typeof TYPES} */ (extname(file))] ?? 'application/octet-stream');
                    createReadStream(file).pipe(res);
                  });
                },
              },
            ],
          },
        });
      },
      'astro:build:done': ({ dir }) => {
        const out = fileURLToPath(dir);
        for (const folder of SHOW_DRAFTS ? [...PUBLIC_DIRS, 'media'] : PUBLIC_DIRS) {
          const from = join(ROOT, 'assets', folder);
          if (existsSync(from)) cpSync(from, join(out, 'assets', folder), { recursive: true, filter: (f) => !f.endsWith('.DS_Store') });
        }
      },
    },
  };
}

export default defineConfig({
  // Pages are prerendered; the studio and /api routes run on demand (Vercel functions).
  adapter: vercel(),
  integrations: [kitAssets()],
  build: { format: 'directory' },
  // Loopback only: Spotify's local redirect must be http://127.0.0.1:4321/…,
  // and the studio should never be reachable from the local network.
  server: { host: '127.0.0.1', port: 4321 },
  trailingSlash: 'ignore',
  devToolbar: { enabled: false },
});
