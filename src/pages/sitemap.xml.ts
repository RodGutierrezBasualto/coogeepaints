// sitemap.xml: the public pages (the admin is never listed).
import type { APIRoute } from 'astro';
import { url } from '../lib/content';
import { SECTIONS, abs } from '../components/helpers';

export const GET: APIRoute = ({ site }) => {
  const paths = ['/', ...SECTIONS.map((s) => s.href)];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <url><loc>${abs(url(p), site)}</loc></url>`).join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
