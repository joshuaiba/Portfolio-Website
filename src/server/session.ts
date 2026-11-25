/**
 * Owner authentication: one owner, a password checked against an scrypt hash,
 * and a random session id kept server-side. The cookie carries only the
 * signed id (HttpOnly, SameSite=Lax, Secure on https). Mutating requests must
 * come from the site's own origin.
 */

import { randomToken, sign, unsign, verifyPassword } from './crypto.ts';
import type { Store } from './store.ts';

export const SESSION_COOKIE = 'board_owner';
export const SESSION_TTL = 60 * 60 * 24 * 7; // 7 days
const LOGIN_WINDOW = 15 * 60;
const LOGIN_LIMIT = 8;

export class LoginError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

export async function login(
  store: Store,
  opts: { password: string; passwordHash: string; secret: string; clientKey: string },
): Promise<{ cookie: string; id: string }> {
  const attempts = await store.incr(`login:${opts.clientKey}`, LOGIN_WINDOW);
  if (attempts > LOGIN_LIMIT) throw new LoginError('Too many attempts. Wait 15 minutes and try again.', 429);
  if (!(await verifyPassword(opts.password, opts.passwordHash))) throw new LoginError('That password didn’t match.');
  await store.del(`login:${opts.clientKey}`);
  const id = randomToken();
  await store.set(`session:${id}`, { created: new Date().toISOString() }, { ttlSeconds: SESSION_TTL });
  return { id, cookie: sign(id, opts.secret) };
}

/** The owner's session id, or null for visitors. */
export async function ownerSession(store: Store, secret: string | null, cookie: string | undefined): Promise<string | null> {
  if (!secret) return null;
  const id = unsign(cookie, secret);
  if (!id) return null;
  return (await store.get(`session:${id}`)) ? id : null;
}

export async function logout(store: Store, id: string | null) {
  if (id) await store.del(`session:${id}`);
}

/** CSRF guard: a mutating request must name this site as its Origin. */
export function sameOrigin(request: Request, siteUrl: string | null): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  const allowed = new Set([new URL(request.url).origin]);
  if (siteUrl) allowed.add(new URL(siteUrl).origin);
  return allowed.has(origin);
}

export const cookieOptions = (secure: boolean) => ({
  httpOnly: true,
  sameSite: 'lax' as const,
  secure,
  path: '/',
  maxAge: SESSION_TTL,
});
