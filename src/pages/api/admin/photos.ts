import type { APIRoute } from 'astro';
import { img } from '../../../lib/content';
import { failure, photoLibrary } from '../../../lib/store';

export const prerender = false;

/** The photo library for "Choose from my photos". */
export const GET: APIRoute = async () => {
  try {
    const photos = await photoLibrary();
    return Response.json({ photos: photos.map((p) => ({ ...p, url: img(p.name) })) });
  } catch (err) {
    return failure(err);
  }
};
