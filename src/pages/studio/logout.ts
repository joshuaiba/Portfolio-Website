import type { APIRoute } from 'astro';
import { getStore } from '../../server/store.ts';
import { SESSION_COOKIE, logout } from '../../server/session.ts';

export const prerender = false;

export const POST: APIRoute = async ({ locals, cookies }) => {
  await logout(getStore(), locals.owner);
  cookies.delete(SESSION_COOKIE, { path: '/' });
  return new Response(null, { status: 303, headers: { Location: '/studio' } });
};
