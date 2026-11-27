import type { APIRoute } from 'astro';
import { adminPage, pageLabels } from '../../../../data/admin-pages';
import { url } from '../../../../lib/content';
import { failure, getPageContent, savePage } from '../../../../lib/store';
import { cleanPage } from '../../../../lib/validate';

export const prerender = false;

/** Saves a page's wording (or the Settings). */
export const POST: APIRoute = async ({ params, request }) => {
  const def = adminPage(params.name ?? '');
  if (!def) return Response.json({ errors: ['Unknown page.'] }, { status: 404 });
  const { item } = await request.json();
  const { content, errors } = await cleanPage(def.name, item, pageLabels(def), getPageContent(def.name));
  if (errors.length) return Response.json({ errors }, { status: 422 });
  try {
    await savePage(def.name, content, def.title);
    return Response.json({ redirect: url(`/admin/pages/${def.name}/?saved=1`) });
  } catch (err) {
    return failure(err);
  }
};
