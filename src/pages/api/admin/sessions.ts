import type { APIRoute } from 'astro';
import { deleteSessions, failure, saveSession } from '../../../lib/store';
import { cleanSession } from '../../../lib/validate';

export const prerender = false;

/** Saves one Tuesday class (new or edited). */
export const POST: APIRoute = async ({ request }) => {
  const { item: input, originalSlug } = await request.json();
  const { item, errors } = await cleanSession(input ?? {});
  if (errors.length) return Response.json({ errors }, { status: 422 });
  try {
    const slug = await saveSession(item, typeof originalSlug === 'string' && originalSlug ? originalSlug : undefined);
    return Response.json({ slug });
  } catch (err) {
    return failure(err);
  }
};

/** Deletes one or more classes. */
export const DELETE: APIRoute = async ({ request }) => {
  const { slugs } = await request.json();
  if (!Array.isArray(slugs) || !slugs.length) return Response.json({ errors: ['Nothing selected.'] }, { status: 400 });
  try {
    return Response.json({ deleted: await deleteSessions(slugs.map(String)) });
  } catch (err) {
    return failure(err);
  }
};
