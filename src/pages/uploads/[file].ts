import type { APIRoute } from 'astro';
import { getUpload, UPLOAD_NAME } from '../../lib/store';

export const prerender = false;

const TYPES: Record<string, string> = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', mp4: 'video/mp4' };

/**
 * Serves uploaded files that aren't static files yet: new uploads in the admin (from GitHub, until the site has
 * rebuilt) and, during `npm run dev`, everything in content/uploads.
 */
export const GET: APIRoute = async ({ params, request }) => {
  const file = params.file ?? '';
  if (!UPLOAD_NAME.test(file)) return new Response('Not found', { status: 404 });
  const body = await getUpload(file).catch(() => null);
  if (!body) return new Response('Not found', { status: 404 });
  const headers: Record<string, string> = {
    'Content-Type': TYPES[file.split('.').pop()!],
    'Cache-Control': 'public, max-age=31536000, immutable',
    'Accept-Ranges': 'bytes',
  };
  // Videos: answer range requests (Safari won't play a video without them).
  const range = request.headers.get('range')?.match(/^bytes=(\d*)-(\d*)$/);
  if (range && (range[1] || range[2])) {
    const size = body.length;
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    return new Response(new Uint8Array(body.subarray(start, end + 1)), {
      status: 206,
      headers: { ...headers, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1) },
    });
  }
  return new Response(new Uint8Array(body), { headers: { ...headers, 'Content-Length': String(body.length) } });
};
