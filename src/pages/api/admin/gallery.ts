import type { APIRoute } from 'astro';
import crypto from 'node:crypto';
import type { GalleryItem } from '../../../data/types';
import { addGalleryPhotos, allGallery, failure, saveGallery } from '../../../lib/store';
import { readPhotos } from '../../../lib/uploads';
import { cleanGallery } from '../../../lib/validate';

export const prerender = false;

/** Saves the whole Cheers gallery (captions, order, deletions, new items). */
export const PUT: APIRoute = async ({ request }) => {
  const { items } = await request.json();
  const { list, errors } = await cleanGallery(items);
  if (errors.length) return Response.json({ errors }, { status: 422 });
  try {
    await saveGallery(list);
    return Response.json({ items: allGallery() });
  } catch (err) {
    return failure(err);
  }
};

const TAGS = ['class', 'private', 'collab', 'special'];

/** Adds several photos at once (form: files + optional tag), at the top of the gallery, as one commit. */
export const POST: APIRoute = async ({ request }) => {
  const form = await request.formData();
  const result = await readPhotos(form);
  if ('error' in result) return Response.json({ errors: [result.error] }, { status: 400 });
  const tag = (TAGS.includes(String(form.get('tag'))) ? String(form.get('tag')) : 'class') as GalleryItem['tag'];
  const items: GalleryItem[] = result.files.map((f) => ({
    id: `g-${crypto.randomBytes(4).toString('hex')}`,
    type: 'photo',
    image: f.name,
    imageAlt: 'A moment from Coogee Paints',
    tag,
  }));
  try {
    await addGalleryPhotos(result.files, items);
  } catch (err) {
    return failure(err);
  }
  return Response.json({ added: items });
};
