/**
 * Prints the owner secrets for .env / Vercel environment variables.
 *   npm run owner:setup
 * Asks for the studio password without echoing it, then prints
 * OWNER_PASSWORD_HASH, SESSION_SECRET and TOKEN_ENCRYPTION_KEY.
 * Nothing is written to disk.
 */
import { randomBytes } from 'node:crypto';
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
console.log('\nAdd these to .env (local) and to the Vercel project environment variables:\n');
console.log(`OWNER_PASSWORD_HASH='${hash}'`);
console.log(`SESSION_SECRET='${randomBytes(32).toString('base64')}'`);
console.log(`TOKEN_ENCRYPTION_KEY='${randomBytes(32).toString('base64')}'`);
console.log(`CRON_SECRET='${randomBytes(24).toString('base64url')}'`);
