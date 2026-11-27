// robots.txt: everything public is welcome; the admin isn't for search engines.
import type { APIRoute } from 'astro';
import { url } from '../lib/content';
import { abs } from '../components/helpers';

export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nAllow: /\nDisallow: ${url('/admin/')}\n\nSitemap: ${abs(url('sitemap.xml'), site)}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
