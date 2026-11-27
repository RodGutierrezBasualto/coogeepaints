import type { APIRoute } from 'astro';
import { img } from '../../../lib/content';
import { failure, storeImages } from '../../../lib/store';
import { readPhotos } from '../../../lib/uploads';

export const prerender = false;

/** Receives one or more photos (already cropped and compressed in the browser) and stores them as one commit. */
export const POST: APIRoute = async ({ request }) => {
  const result = await readPhotos(await request.formData());
  if ('error' in result) return Response.json({ errors: [result.error] }, { status: 400 });
  try {
    await storeImages(result.files);
  } catch (err) {
    return failure(err);
  }
  return Response.json({ files: result.files.map((f) => ({ name: f.name, url: img(f.name), w: f.w, h: f.h })) });
};
