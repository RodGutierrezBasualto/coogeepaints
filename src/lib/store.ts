/**
 * The admin's content store: Tuesday classes, Cheers gallery, Little Paints products, page wording, settings and
 * the registry of files uploaded through the admin.
 *
 * The public pages don't use this (they read content/ at build time through content.ts). The admin runs on
 * Cloudflare, where every request reloads the latest content from GitHub (see storage.ts) and every save is one
 * commit; locally it reads and writes content/ on disk. The middleware calls ensureStore() before admin pages read.
 * Saves run one at a time.
 */
import type { GalleryItem, Product, Session } from '../data/types';
import { merge, pageDefaults, type PageName } from './content';
import type { getPage } from './content';
import { getBackend } from './storage';

/** A file uploaded through the admin. Files that aren't registered (the photos the site started with) are never deleted automatically. */
export interface UploadEntry { type: 'image' | 'video'; bytes: number; w?: number; h?: number; uploadedAt: number }

export const PAGE_NAMES = Object.keys(pageDefaults) as PageName[];
const pageFile = (name: PageName) => `${name}.json` as `${string}.json`;

type Collections = {
  'sessions.json': Session[];
  'gallery.json': GalleryItem[];
  'products.json': Product[];
  'uploads.json': Record<string, UploadEntry>;
  [page: `${string}.json`]: unknown;
};
type File = keyof Collections & string;
const FILES = ['sessions.json', 'gallery.json', 'products.json', 'uploads.json', ...PAGE_NAMES.map(pageFile)] as File[];
const EMPTY: Record<string, unknown> = { 'sessions.json': [], 'gallery.json': [], 'products.json': [], 'uploads.json': {} };

/** A problem Tonya can fix (shown to her as is). */
export class UserError extends Error {}

/* ---------- Loading ---------- */
const mem: Partial<Record<File, unknown>> = {};
const memMtime: Partial<Record<File, number>> = {};
let loading: Promise<void> | null = null;

async function load(force = false) {
  const backend = getBackend();
  await Promise.all(
    FILES.map(async (file) => {
      if (backend.mtime) {
        // Local files: reload only when changed on disk.
        const m = backend.mtime(file);
        if (!force && m && m === memMtime[file] && mem[file] !== undefined) return;
        memMtime[file] = m;
      }
      const data = await backend.read(file);
      mem[file] = data === undefined ? structuredClone(EMPTY[file] ?? {}) : data;
    }),
  );
}

/** Makes sure content is loaded. On Cloudflare the server can run in several places at once, so it always reads the latest copy. */
export async function ensureStore() {
  loading ??= load().finally(() => (loading = null));
  await loading;
}

function read<F extends File>(file: F): Collections[F] {
  return (mem[file] ?? EMPTY[file] ?? {}) as Collections[F];
}

/* ---------- Writing (one at a time) ---------- */
let queue: Promise<unknown> = Promise.resolve();
/** Runs a change on the freshest content, then saves everything it touched as one commit. */
function serial<T>(label: string, fn: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const backend = getBackend();
    try {
      if (backend.kind === 'github') await load(true);
      const result = await fn();
      await backend.commit(`Website admin: ${label}`);
      return result;
    } catch (err) {
      backend.discard();
      throw err;
    }
  });
  queue = run.catch(() => {});
  return run;
}
async function write<F extends File>(file: F, data: Collections[F]) {
  const backend = getBackend();
  await backend.write(file, data);
  mem[file] = data;
  if (backend.mtime) memMtime[file] = backend.mtime(file);
}
const clone = <T>(v: T): T => structuredClone(v);

/* ---------- Reads ---------- */
/** All classes, drafts included, oldest first. */
export const allSessions = (): Session[] => clone(read('sessions.json')).sort((a, b) => a.date.localeCompare(b.date));
export const getSession = (slug: string) => allSessions().find((s) => s.slug === slug);
/** Cheers items in the order Tonya set (newest added at the top). */
export const allGallery = (): GalleryItem[] => clone(read('gallery.json'));
export const allProducts = (): Product[] => clone(read('products.json'));
export const uploadsRegistry = (): Record<string, UploadEntry> => clone(read('uploads.json'));

type PageOf<N extends PageName> = ReturnType<typeof getPage<N>>;
/** A page's wording as the website shows it: what was saved in the admin, with defaults for the rest. */
export function getPageContent<N extends PageName>(name: N): PageOf<N> {
  return clone(merge(pageDefaults[name], read(pageFile(name)))) as PageOf<N>;
}

/* ---------- Slugs ---------- */
export function slugify(text: string, max = 60) {
  return (
    text
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/['’]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, max)
      .replace(/-+$/, '') || 'item'
  );
}

function uniqueSlug(base: string, taken: Set<string>) {
  taken.add('new'); // reserved for the admin's "add new" page
  let slug = base;
  for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`;
  return slug;
}

/* ---------- Which uploaded files are in use ---------- */
export const UPLOAD_NAME = /^[a-z0-9][a-z0-9-]*\.(webp|jpg|png|mp4)$/;

/** Every file name mentioned anywhere in the content (classes, Cheers, products, pages and settings). */
function referencedFiles() {
  const out = new Set<string>();
  const walk = (v: unknown): void => {
    if (typeof v === 'string') { if (UPLOAD_NAME.test(v)) out.add(v); }
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(read('sessions.json'));
  walk(read('gallery.json'));
  walk(read('products.json'));
  for (const p of PAGE_NAMES) walk(getPageContent(p));
  return out;
}
export const filesInUse = () => referencedFiles();

/** Deletes a file uploaded through the admin once nothing uses it any more. */
async function removeIfUnused(name: string) {
  const entry = read('uploads.json')[name];
  if (!entry || referencedFiles().has(name)) return;
  await getBackend().deleteUploads([name]);
  const next = clone(read('uploads.json'));
  delete next[name];
  await write('uploads.json', next);
}
async function removeUnused(before: Iterable<string>) {
  for (const name of new Set(before)) await removeIfUnused(name);
}
const filesOf = (v: unknown) => {
  const out: string[] = [];
  const walk = (x: unknown): void => {
    if (typeof x === 'string') { if (UPLOAD_NAME.test(x)) out.push(x); }
    else if (Array.isArray(x)) x.forEach(walk);
    else if (x && typeof x === 'object') Object.values(x).forEach(walk);
  };
  walk(v);
  return out;
};

/* ---------- Tuesday classes ---------- */
const shortDate = (iso: string) => new Intl.DateTimeFormat('en-AU', { timeZone: 'UTC', day: 'numeric', month: 'short' }).format(new Date(`${iso}T00:00:00Z`));

export const saveSession = (item: Session, originalSlug?: string) =>
  serial(`${originalSlug ? 'update' : 'add'} class “${item.title}” (${shortDate(item.date)})`, async () => {
    const list = clone(read('sessions.json'));
    const idx = originalSlug ? list.findIndex((s) => s.slug === originalSlug) : -1;
    if (originalSlug && idx < 0) throw new UserError('This class no longer exists (it may have been deleted on another device).');
    const taken = new Set(list.filter((_, i) => i !== idx).map((s) => s.slug));
    // Keep an existing class's slug stable when its title or date changes.
    item.slug = idx >= 0 ? list[idx].slug : uniqueSlug(`${item.date}-${slugify(item.title, 50)}`, taken);
    const before = idx >= 0 ? filesOf(list[idx]) : [];
    if (idx >= 0) list[idx] = item;
    else list.push(item);
    list.sort((a, b) => a.date.localeCompare(b.date));
    await write('sessions.json', list);
    await removeUnused(before);
    return item.slug;
  });

export const deleteSessions = (slugs: string[]) =>
  serial(slugs.length > 1 ? `delete ${slugs.length} classes` : 'delete a class', async () => {
    const list = read('sessions.json');
    const removed = list.filter((s) => slugs.includes(s.slug));
    await write('sessions.json', list.filter((s) => !slugs.includes(s.slug)));
    await removeUnused(filesOf(removed));
    return removed.length;
  });

/* ---------- Cheers gallery and Little Paints ---------- */
export const saveGallery = (list: GalleryItem[]) =>
  serial('update Cheers gallery', async () => {
    const before = filesOf(read('gallery.json'));
    await write('gallery.json', list);
    await removeUnused(before);
  });

/** Adds new photos to the top of the Cheers gallery: stores the files and the new items as one commit. */
export const addGalleryPhotos = (files: { name: string; body: Buffer; w: number; h: number }[], items: GalleryItem[]) =>
  serial(files.length > 1 ? `add ${files.length} photos to Cheers` : 'add a photo to Cheers', async () => {
    const backend = getBackend();
    const reg = clone(read('uploads.json'));
    for (const f of files) {
      await backend.putUpload(f.name, f.body);
      reg[f.name] = { type: 'image', bytes: f.body.length, w: f.w, h: f.h, uploadedAt: Date.now() };
    }
    await write('uploads.json', reg);
    await write('gallery.json', [...items, ...read('gallery.json')]);
  });

export const saveProducts = (list: Product[]) =>
  serial('update Little Paints', async () => {
    const before = filesOf(read('products.json'));
    await write('products.json', list);
    await removeUnused(before);
  });

/* ---------- Pages and settings ---------- */
const isPlainObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Only what differs from the defaults is saved, so later wording improvements in defaults.ts still show elsewhere. */
function diffFromDefaults(base: unknown, value: unknown): unknown {
  if (same(base, value)) return undefined;
  if (!isPlainObject(base) || !isPlainObject(value)) return value;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value)) {
    const d = diffFromDefaults(base[k], v);
    if (d !== undefined) out[k] = d;
  }
  return Object.keys(out).length ? out : undefined;
}

export const savePage = (name: PageName, content: unknown, label: string) =>
  serial(`update ${label}`, async () => {
    const before = filesOf(getPageContent(name));
    await write(pageFile(name) as File, diffFromDefaults(pageDefaults[name], content) ?? {});
    await removeUnused(before);
  });

/* ---------- Uploads ---------- */
/** Stores photos (already resized and compressed in the browser) and registers them, as one commit. */
export const storeImages = (files: { name: string; body: Buffer; w: number; h: number }[]) =>
  serial(files.length > 1 ? `add ${files.length} photos` : 'add a photo', async () => {
    const backend = getBackend();
    const reg = clone(read('uploads.json'));
    for (const f of files) {
      await backend.putUpload(f.name, f.body);
      reg[f.name] = { type: 'image', bytes: f.body.length, w: f.w, h: f.h, uploadedAt: Date.now() };
    }
    await write('uploads.json', reg);
  });

/** Stores a video sent as base64 text (streamed, never held in memory on Cloudflare) and registers it. */
export const storeVideo = (name: string, base64: ReadableStream<Uint8Array>, base64Length: number) =>
  serial('add a video', async () => {
    await getBackend().putLargeUpload(name, base64, base64Length);
    const reg = clone(read('uploads.json'));
    reg[name] = { type: 'video', bytes: Math.floor((base64Length * 3) / 4), uploadedAt: Date.now() };
    await write('uploads.json', reg);
  });

/* Uploaded files never change (unique names), so keep recently used photos in memory for the /uploads fallback. */
const photoCache = new Map<string, Buffer>();
let photoCacheBytes = 0;
export async function getUpload(filename: string): Promise<Buffer | null> {
  const hit = photoCache.get(filename);
  if (hit) return hit;
  const backend = getBackend();
  const body = await backend.getUpload(filename);
  if (body && backend.kind !== 'local' && body.length < 3e6) {
    photoCache.set(filename, body);
    photoCacheBytes += body.length;
    for (const [k, v] of photoCache) {
      if (photoCacheBytes <= 60e6) break; // ~60 MB cap
      photoCache.delete(k);
      photoCacheBytes -= v.length;
    }
  }
  return body;
}

/** The photos Tonya can pick from: everything in content/uploads, newest uploads first. */
export async function photoLibrary() {
  const reg = read('uploads.json');
  const inUse = referencedFiles();
  const files = await getBackend().listUploads();
  return files
    .filter((f) => /\.(webp|jpg|png)$/.test(f.name) && UPLOAD_NAME.test(f.name))
    .map((f) => ({ name: f.name, inUse: inUse.has(f.name), uploadedAt: reg[f.name]?.uploadedAt ?? 0, w: reg[f.name]?.w, h: reg[f.name]?.h }))
    .sort((a, b) => b.uploadedAt - a.uploadedAt || a.name.localeCompare(b.name));
}

/** True when a file exists in content/uploads (checked before saving a reference to it). */
export async function uploadsExist(names: string[]) {
  if (!names.length) return new Set<string>();
  const reg = read('uploads.json');
  const inUse = referencedFiles();
  // Registered or already used files exist; only ask storage about anything else.
  if (names.every((n) => reg[n] || inUse.has(n))) return new Set(names);
  const files = new Set((await getBackend().listUploads()).map((f) => f.name));
  return new Set(names.filter((n) => files.has(n)));
}

/**
 * Removes uploads that were never saved into anything (e.g. a photo chosen, then the page closed without saving).
 * Only touches files older than a day, so a photo in an editor that's still open is safe.
 */
export async function sweepUnusedUploads() {
  const cutoff = Date.now() - 24 * 3600e3;
  const stale = () => {
    const inUse = referencedFiles();
    return Object.entries(read('uploads.json')).filter(([name, e]) => (e.uploadedAt ?? 0) < cutoff && !inUse.has(name)).map(([n]) => n);
  };
  if (!stale().length) return; // nothing to do: skip the commit
  await serial('tidy up unused photos', () => removeUnused(stale()));
}

/** Friendly JSON error for the admin API (problems Tonya can fix as 4xx, anything else as "please try again"). */
export function failure(err: unknown) {
  if (err instanceof UserError) return Response.json({ errors: [err.message] }, { status: 409 });
  console.error(err);
  const detail = err instanceof Error ? err.message : String(err);
  return Response.json({ errors: ['Sorry, that didn’t save. Please check your connection and try again in a minute.', `(Details for Rod: ${detail.slice(0, 300)})`] }, { status: 502 });
}

/* ---------- Dates for "copy last week" ---------- */
export function addDays(iso: string, days: number) {
  return new Date(Date.parse(`${iso}T12:00:00Z`) + days * 864e5).toISOString().slice(0, 10);
}
/** The first Tuesday after a date. */
export function nextTuesdayAfter(iso: string) {
  const day = new Date(`${iso}T12:00:00Z`).getUTCDay(); // 0 Sunday … 2 Tuesday
  return addDays(iso, ((2 - day + 7) % 7) || 7);
}
/** Where a new class most likely goes: the first Tuesday after every class already planned (and not in the past). */
export function suggestedNextDate(sessions: Session[], today: string) {
  const latest = sessions.reduce((max, s) => (s.date > max ? s.date : max), '');
  const yesterday = addDays(today, -1);
  return nextTuesdayAfter(latest > yesterday ? latest : yesterday);
}
