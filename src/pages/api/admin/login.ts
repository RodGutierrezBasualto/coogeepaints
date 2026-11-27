import type { APIRoute } from 'astro';
import { checkCredentials, createSession, rateLimited, clearAttempts } from '../../../lib/auth';
import { url } from '../../../lib/content';

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies, redirect, clientAddress, url: here }) => {
  const form = await request.formData();
  const next = String(form.get('next') || '');
  const safeNext = next.startsWith(url('/admin')) ? next : url('/admin/');
  const ip = request.headers.get('cf-connecting-ip') || clientAddress || 'unknown';
  if (rateLimited(ip)) return redirect(url('/admin/login/?error=locked'), 303);
  if (!checkCredentials(String(form.get('username') ?? ''), String(form.get('password') ?? ''))) {
    return redirect(url(`/admin/login/?error=invalid&next=${encodeURIComponent(safeNext)}`), 303);
  }
  clearAttempts(ip);
  createSession(cookies, here.protocol === 'https:');
  return redirect(safeNext, 303);
};
