/**
 * Runs for on-demand routes only (studio and API). Resolves the owner's
 * session, refuses cross-site mutations, and keeps private pages out of
 * caches, frames and search engines.
 */

import { defineMiddleware } from 'astro:middleware';
import { serverEnv } from './server/env.ts';
import { getStore } from './server/store.ts';
import { SESSION_COOKIE, ownerSession, sameOrigin } from './server/session.ts';

export const onRequest = defineMiddleware(async (ctx, next) => {
  ctx.locals.owner = null;
  if (ctx.isPrerendered) return next();

  const env = serverEnv();
  const method = ctx.request.method;
  if (method !== 'GET' && method !== 'HEAD' && !sameOrigin(ctx.request, env.siteUrl)) {
    console.warn(`Refused ${method} ${ctx.url.pathname}: origin ${ctx.request.headers.get('origin')} ≠ ${new URL(ctx.request.url).origin}`);
    return new Response('Cross-site request refused.', { status: 403 });
  }
  try {
    ctx.locals.owner = await ownerSession(getStore(), env.sessionSecret, ctx.cookies.get(SESSION_COOKIE)?.value);
  } catch {
    ctx.locals.owner = null; // storage not configured: everyone is a visitor
  }

  const res = await next();
  if (ctx.url.pathname.startsWith('/studio')) {
    res.headers.set('Cache-Control', 'no-store');
    res.headers.set('X-Frame-Options', 'DENY');
    // same-origin (not no-referrer): no-referrer makes browsers send `Origin: null`
    // on form posts, which the CSRF check above would rightly refuse.
    res.headers.set('Referrer-Policy', 'same-origin');
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    res.headers.set('X-Content-Type-Options', 'nosniff');
  }
  return res;
});
