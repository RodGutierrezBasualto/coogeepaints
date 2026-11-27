// Admin guard: login check, cross-site request protection and no-cache headers for /admin and /api/admin.
// Public pages are built ahead of time (they read content/ directly) and pass straight through.
import { defineMiddleware } from 'astro:middleware';
import { isValidSession, SESSION_COOKIE } from './lib/auth';
import { BASE } from './lib/content';
import { ensureStore } from './lib/store';

const PUBLIC_ADMIN = ['/admin/login', '/api/admin/login'];

function sameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin) return true; // same-origin navigations from some browsers omit it
  let host: string;
  try { host = new URL(origin).host; } catch { return false; }
  const allowed = [request.headers.get('host'), ...(request.headers.get('x-forwarded-host') ?? '').split(',')]
    .map((h) => h?.trim())
    .filter(Boolean);
  return allowed.includes(host);
}

export const onRequest = defineMiddleware(async (ctx, next) => {
  if (ctx.isPrerendered) {
    ctx.locals.isAdmin = false;
    return next();
  }
  // Path without the site's base (e.g. "/coogeepaints/admin/" → "/admin/").
  const path = `/${ctx.url.pathname.slice(BASE.length - 1).replace(/^\/+/, '')}`;
  const isAdminArea = path.startsWith('/admin') || path.startsWith('/api/admin');
  const isPublicAdmin = PUBLIC_ADMIN.some((p) => path.startsWith(p));
  ctx.locals.isAdmin = isValidSession(ctx.cookies.get(SESSION_COOKIE)?.value);

  if (isAdminArea) {
    // Block cross-site form posts / API calls to the admin.
    if (ctx.request.method !== 'GET' && ctx.request.method !== 'HEAD' && !sameOrigin(ctx.request)) {
      return new Response('Forbidden', { status: 403 });
    }
    if (!ctx.locals.isAdmin && !isPublicAdmin) {
      if (path.startsWith('/api/')) return Response.json({ errors: ['Please log in again.'] }, { status: 401 });
      return ctx.redirect(`${BASE}admin/login/?next=${encodeURIComponent(ctx.url.pathname + ctx.url.search)}`);
    }
    if (!isPublicAdmin) {
      try {
        await ensureStore();
      } catch (err) {
        console.error(err);
        const message = err instanceof Error ? err.message : String(err);
        if (path.startsWith('/api/')) return Response.json({ errors: [message] }, { status: 503 });
        return new Response(`The admin couldn’t load the website content.\n\n${message}`, { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      }
    }
  }

  const res = await next();
  if (isAdminArea) {
    res.headers.set('Cache-Control', 'no-store');
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  return res;
});
