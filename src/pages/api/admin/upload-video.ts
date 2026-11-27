import type { APIRoute } from 'astro';
import { img } from '../../../lib/content';
import { failure, storeVideo } from '../../../lib/store';
import { isMp4, MAX_VIDEO_BYTES, uploadName } from '../../../lib/uploads';

export const prerender = false;

/**
 * Receives an MP4 as base64 text (the browser encodes it, so the Worker only passes it through to GitHub without
 * decoding it: Cloudflare's free plan allows very little processing time per request).
 * Query: ?name=<hint for the file name>
 */
export const POST: APIRoute = async ({ request, url }) => {
  const length = Number(request.headers.get('content-length'));
  const maxB64 = Math.ceil(MAX_VIDEO_BYTES / 3) * 4;
  if (!request.body || !Number.isFinite(length) || length <= 0) return Response.json({ errors: ['No video received.'] }, { status: 411 });
  if (length > maxB64) return Response.json({ errors: ['That video is over 25 MB. Please trim it, or upload it to YouTube or Instagram and paste the link instead.'] }, { status: 413 });

  // Peek at the first bytes to check it really is an MP4, then pass everything through untouched.
  const reader = request.body.getReader();
  const head: Uint8Array[] = [];
  let got = 0;
  while (got < 16) {
    const { done, value } = await reader.read();
    if (done) break;
    head.push(value);
    got += value.length;
  }
  const headBytes = Buffer.concat(head);
  const start = headBytes.toString('ascii', 0, 16);
  if (!/^[A-Za-z0-9+/]{16}$/.test(start) || !isMp4(Buffer.from(start, 'base64'))) {
    reader.cancel().catch(() => {});
    return Response.json({ errors: ['Please choose an MP4 video.'] }, { status: 415 });
  }
  const stream = new ReadableStream<Uint8Array>({
    start(controller) { controller.enqueue(new Uint8Array(headBytes)); },
    async pull(controller) {
      const { done, value } = await reader.read();
      if (done) controller.close();
      else controller.enqueue(value);
    },
    cancel(reason) { return reader.cancel(reason); },
  });

  const name = uploadName('photo', url.searchParams.get('name') ?? 'video', 'mp4').replace(/^photo-/, 'video-');
  try {
    await storeVideo(name, stream, length);
  } catch (err) {
    return failure(err);
  }
  return Response.json({ name, url: img(name) });
};
