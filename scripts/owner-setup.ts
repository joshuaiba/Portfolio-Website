/**
 * Owner secrets for the studio.
 *   npm run owner:setup              → asks for a password, writes .env
 *   npm run owner:setup -- --print   → prints the values instead (for Vercel)
 * The password is never echoed or stored; only its scrypt hash is.
 * Other .env lines (Spotify client ID, storage tokens) are kept.
 */
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { hashPassword } from '../src/server/crypto.ts';

function ask(prompt: string): Promise<string> {
  return new Promise((resolve) => {
    process.stdout.write(prompt);
    const stdin = process.stdin;
    let value = '';
    if (stdin.isTTY) stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    const onData = (ch: string) => {
      for (const c of ch) {
        if (c === '\r' || c === '\n') {
          if (stdin.isTTY) stdin.setRawMode(false);
          stdin.pause();
          stdin.off('data', onData);
          process.stdout.write('\n');
          return resolve(value);
        }
        if (c === '\u0003') process.exit(130);
        if (c === '\u007f') value = value.slice(0, -1);
        else value += c;
      }
    };
    stdin.on('data', onData);
  });
}

const password = await ask('Studio password (12+ characters): ');
const again = await ask('Repeat password: ');
if (password !== again) {
  console.error('Passwords did not match.');
  process.exit(1);
}
const hash = await hashPassword(password);
const values: Record<string, string> = {
  OWNER_PASSWORD_HASH: hash,
  SESSION_SECRET: randomBytes(32).toString('base64'),
  TOKEN_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  CRON_SECRET: randomBytes(24).toString('base64url'),
};

if (process.argv.includes('--print')) {
  console.log('\nAdd these to the Vercel project environment variables:\n');
  for (const [k, v] of Object.entries(values)) console.log(`${k}='${v}'`);
} else {
  const source = existsSync('.env') ? readFileSync('.env', 'utf8') : existsSync('.env.example') ? readFileSync('.env.example', 'utf8') : '';
  const lines = source.split('\n');
  for (const [k, v] of Object.entries(values)) {
    const i = lines.findIndex((l) => l.startsWith(`${k}=`));
    if (i >= 0) lines[i] = `${k}=${v}`;
    else lines.push(`${k}=${v}`);
  }
  if (!lines.some((l) => l.startsWith('SITE_URL='))) lines.unshift('SITE_URL=http://127.0.0.1:4321');
  writeFileSync('.env', lines.join('\n').replace(/\n*$/, '\n'), { mode: 0o600 });
  console.log('\nSaved to .env (git-ignored). Restart the dev server, then sign in at http://127.0.0.1:4321/studio');
  console.log('For production, run `npm run owner:setup -- --print` and add the values in Vercel.');
}
