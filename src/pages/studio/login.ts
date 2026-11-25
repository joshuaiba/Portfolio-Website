import type { APIRoute } from 'astro';
import { serverEnv } from '../../server/env.ts';
import { getStore } from '../../server/store.ts';
import { LoginError, SESSION_COOKIE, cookieOptions, login } from '../../server/session.ts';
import { backToStudio } from '../../server/context.ts';

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies, clientAddress, url }) => {
  const env = serverEnv();
  if (!env.ownerPasswordHash || !env.sessionSecret) return backToStudio('music', { error: 'setup' });
  const form = await request.formData();
  const password = String(form.get('password') ?? '');
  try {
    const { cookie } = await login(getStore(), {
      password,
      passwordHash: env.ownerPasswordHash,
      secret: env.sessionSecret,
      clientKey: clientAddress || 'unknown',
    });
    cookies.set(SESSION_COOKIE, cookie, cookieOptions(url.protocol === 'https:'));
    return backToStudio('trips');
  } catch (e) {
    return backToStudio('trips', { error: e instanceof LoginError && e.status === 429 ? 'locked' : 'login' });
  }
};
