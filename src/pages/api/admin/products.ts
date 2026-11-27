import type { APIRoute } from 'astro';
import { allProducts, failure, saveProducts } from '../../../lib/store';
import { cleanProducts } from '../../../lib/validate';

export const prerender = false;

/** Saves the whole Little Paints shop (details, order, deletions, new items). */
export const PUT: APIRoute = async ({ request }) => {
  const { items } = await request.json();
  const { list, errors } = await cleanProducts(items);
  if (errors.length) return Response.json({ errors }, { status: 422 });
  try {
    await saveProducts(list);
    return Response.json({ items: allProducts() });
  } catch (err) {
    return failure(err);
  }
};
