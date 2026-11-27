import type { APIRoute } from 'astro';
import { destroySession } from '../../../lib/auth';
import { url } from '../../../lib/content';

export const prerender = false;

export const POST: APIRoute = ({ cookies, redirect }) => {
  destroySession(cookies);
  return redirect(url('/admin/login/?loggedout=1'), 303);
};
