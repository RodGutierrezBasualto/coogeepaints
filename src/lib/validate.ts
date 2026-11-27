/**
 * Turns admin form input into clean content records, with friendly messages (plain Australian English) for anything
 * missing or malformed. Every function returns the cleaned value plus a list of problems to show Tonya.
 */
import crypto from 'node:crypto';
import type { GalleryItem, Product, Session } from '../data/types';
import { pageDefaults, type PageName } from './content';
import { slugify, UPLOAD_NAME, uploadsExist } from './store';

type Input = Record<string, unknown>;

export const str = (v: unknown, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : typeof v === 'number' ? String(v) : '');
const bool = (v: unknown) => v === true || v === 'true' || v === 'on';
const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const isTime = (v: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const isWebAddress = (v: string) => /^https:\/\/[^\s/]+\.[^\s]+$/.test(v);
const LINK_HINT = 'Links must be full web addresses starting with https:// (copy them from the address bar or the app’s Share button).';
/** "$45", "45.00", "45" → 45. Empty → undefined. NaN when it isn't a price. */
function price(v: unknown) {
  const s = str(v, 20).replace(/[$,\s]|AUD/gi, '');
  if (!s) return undefined;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 && n < 100000 ? Math.round(n * 100) / 100 : NaN;
}
/** Adds a link's https:// if it was pasted without it. */
function link(v: unknown, max = 600) {
  const s = str(v, max);
  if (!s) return '';
  return /^[a-z][\w+.-]*:/i.test(s) ? s : `https://${s.replace(/^\/+/, '')}`;
}

async function checkFiles(names: string[], errors: string[], what = 'A photo') {
  const wanted = [...new Set(names.filter(Boolean))];
  const bad = wanted.filter((n) => !UPLOAD_NAME.test(n));
  const found = await uploadsExist(wanted.filter((n) => UPLOAD_NAME.test(n)));
  if (bad.length || wanted.some((n) => UPLOAD_NAME.test(n) && !found.has(n))) errors.push(`${what} couldn’t be found. Please choose it again.`);
}

/* ---------- Tuesday classes ---------- */
export async function cleanSession(input: Input): Promise<{ item: Session; errors: string[] }> {
  const errors: string[] = [];
  const draft = bool(input.draft);
  const p = price(input.priceFrom);
  const item: Session = {
    slug: str(input.slug, 90),
    title: str(input.title, 100),
    date: str(input.date, 10),
    doorsTime: str(input.doorsTime, 5) || undefined,
    startTime: str(input.startTime, 5),
    endTime: str(input.endTime, 5) || undefined,
    venue: str(input.venue, 100),
    address: str(input.address, 200) || undefined,
    priceFrom: p === undefined || Number.isNaN(p) ? undefined : p,
    image: str(input.image, 120),
    imageAlt: str(input.imageAlt, 200),
    blurb: str(input.blurb, 160) || undefined,
    bookingUrl: link(input.bookingUrl) || undefined,
    soldOut: bool(input.soldOut) || undefined,
    kind: str(input.kind) === 'special' ? 'special' : 'weekly',
    draft: draft || undefined,
  };
  if (!item.title) errors.push('Please give the class a name (the painting theme, e.g. “Tropical Toucan”).');
  if (!isDate(item.date)) errors.push('Please choose the date.');
  if (!isTime(item.startTime)) errors.push('Please set the time the painting starts.');
  if ((item.doorsTime && !isTime(item.doorsTime)) || (item.endTime && !isTime(item.endTime))) errors.push('Please check the times.');
  if (item.endTime && isTime(item.startTime) && item.endTime <= item.startTime) errors.push('The finish time needs to be after the start time.');
  if (item.doorsTime && isTime(item.startTime) && item.doorsTime > item.startTime) errors.push('Doors open needs to be before (or the same as) the painting start time.');
  if (!item.venue) errors.push('Please add the venue (e.g. Cafe Rafaele).');
  if (Number.isNaN(p)) errors.push('The price should be a number, like 45.');
  if (item.bookingUrl && !isWebAddress(item.bookingUrl)) errors.push(`Booking link: ${LINK_HINT}`);
  if (!item.image && !draft) errors.push('Please add the painting photo (or save it as a draft for now).');
  if (!item.imageAlt) item.imageAlt = item.title ? `${item.title} painting` : 'Painting';
  if (item.image) await checkFiles([item.image], errors, 'The painting photo');
  // Leave optional fields out of the file rather than saving them empty.
  for (const k of Object.keys(item) as (keyof Session)[]) if (item[k] === undefined) delete item[k];
  return { item, errors };
}

/* ---------- Cheers gallery ---------- */
const TAGS = ['class', 'private', 'collab', 'special'] as const;
const VIDEO_LINK = /^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be|instagram\.com)\//i;
const GENERIC_ALT = /^A (moment|video) from Coogee Paints$/;
const newId = (prefix: string) => `${prefix}-${crypto.randomBytes(4).toString('hex')}`;

export async function cleanGallery(input: unknown): Promise<{ list: GalleryItem[]; errors: string[] }> {
  const errors: string[] = [];
  const seen = new Set<string>();
  const list: GalleryItem[] = [];
  const raw = (Array.isArray(input) ? input : []).slice(0, 400) as Input[];
  raw.forEach((v, i) => {
    const n = `Item ${i + 1}`;
    let id = str(v.id, 60).replace(/[^\w-]/g, '');
    if (!id || seen.has(id)) id = newId('g');
    seen.add(id);
    const type = str(v.type) === 'video' ? 'video' : 'photo';
    const tag = (TAGS as readonly string[]).includes(str(v.tag)) ? (str(v.tag) as GalleryItem['tag']) : 'class';
    const caption = str(v.caption, 200);
    const item: GalleryItem = {
      id, type,
      image: str(v.image, 120),
      // The generic description given to photos added in bulk is replaced by the caption once there is one.
      imageAlt: (GENERIC_ALT.test(str(v.imageAlt)) ? '' : str(v.imageAlt, 200)) || caption || (type === 'video' ? 'A video from Coogee Paints' : 'A moment from Coogee Paints'),
      tag,
    };
    if (caption) item.caption = caption;
    const date = str(v.date, 10);
    if (date) { if (isDate(date)) item.date = date; else errors.push(`${n}: please check the date.`); }
    if (type === 'video') {
      const video = str(v.video, 600);
      const asLink = link(video);
      if (UPLOAD_NAME.test(video) && video.endsWith('.mp4')) item.video = video;
      else if (VIDEO_LINK.test(asLink)) item.video = asLink;
      else errors.push(`${n}: the video needs an uploaded MP4, or a YouTube or Instagram link.`);
    }
    if (!item.image) errors.push(`${n}: please add ${type === 'video' ? 'a cover photo for the video' : 'the photo'}.`);
    if (bool(v.draft)) item.draft = true;
    list.push(item);
  });
  await checkFiles(list.flatMap((g) => [g.image, g.video && UPLOAD_NAME.test(g.video) ? g.video : '']), errors, 'One of the photos or videos');
  return { list, errors: [...new Set(errors)] };
}

/* ---------- Little Paints ---------- */
const STATUSES = ['available', 'sold', 'coming-soon'] as const;

export async function cleanProducts(input: unknown): Promise<{ list: Product[]; errors: string[] }> {
  const errors: string[] = [];
  const taken = new Set<string>(['new']);
  const list: Product[] = [];
  const raw = (Array.isArray(input) ? input : []).slice(0, 200) as Input[];
  raw.forEach((v, i) => {
    const title = str(v.title, 100);
    const n = title ? `“${title}”` : `Item ${i + 1}`;
    let slug = str(v.slug, 80).replace(/[^a-z0-9-]/g, '') || slugify(title || 'painting', 50);
    for (let k = 2; taken.has(slug); k++) slug = `${slugify(title || 'painting', 50)}-${k}`;
    taken.add(slug);
    const p = price(v.price);
    const item: Product = {
      slug, title,
      image: str(v.image, 120),
      imageAlt: str(v.imageAlt, 200) || title,
      status: (STATUSES as readonly string[]).includes(str(v.status)) ? (str(v.status) as Product['status']) : 'available',
    };
    if (p !== undefined && !Number.isNaN(p)) item.price = p;
    const details = str(v.details, 200);
    if (details) item.details = details;
    const buyUrl = link(v.buyUrl);
    if (buyUrl) item.buyUrl = buyUrl;
    if (bool(v.draft)) item.draft = true;
    if (!title) errors.push(`${n}: please add a name.`);
    if (!item.image) errors.push(`${n}: please add a photo.`);
    if (Number.isNaN(p)) errors.push(`${n}: the price should be a number, like 120.`);
    if (buyUrl && !isWebAddress(buyUrl)) errors.push(`${n}: ${LINK_HINT}`);
    list.push(item);
  });
  await checkFiles(list.map((p) => p.image), errors);
  return { list, errors: [...new Set(errors)] };
}

/* ---------- Pages and settings (cleaned against the shape of their defaults) ---------- */
const isPlainObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const LONG_KEYS = /^(text|lead|a|note|paragraphs|seoDescription|footerNote|empty|signoff|shopNote)$/;
const maxFor = (key: string) => (LONG_KEYS.test(key) ? 1500 : /url$/i.test(key) ? 600 : 300);
const LINK_KEYS = /^(url|mapUrl|instagram|eventbrite)$/;
/** Settings that can't be left empty (every page's title is required too). */
const REQUIRED: Partial<Record<PageName, string[]>> = {
  settings: ['email', 'instagram', 'instagramHandle', 'eventbrite', 'venue.name', 'venue.address'],
};

/**
 * Cleans a page against its defaults: every field the defaults have is kept (nothing else), with the type the
 * defaults imply. `labels` maps a field path (e.g. "venue.name") to its admin label, for friendlier messages.
 */
export async function cleanPage(name: PageName, input: unknown, labels: Record<string, string> = {}, current: unknown = pageDefaults[name]) {
  const errors: string[] = [];
  const images: string[] = [];
  const label = (p: string) => labels[p] ?? labels[p.replace(/\.\d+(?=\.|$)/g, '')] ?? p;

  // `cur` is what's saved now: a field the form didn't send keeps it (so an old open tab can't blank anything).
  const clean = (def: unknown, v: unknown, key: string, path: string, cur: unknown): unknown => {
    if (v === undefined && !isPlainObject(def)) v = cur;
    if (typeof def === 'boolean') return bool(v);
    if (typeof def === 'number') { const n = price(v); return n === undefined || Number.isNaN(n) ? def : n; }
    if (typeof def === 'string') {
      const s = LINK_KEYS.test(key) ? link(v, maxFor(key)) : str(v, maxFor(key));
      if (s && LINK_KEYS.test(key) && !isWebAddress(s)) errors.push(`${label(path)}: ${LINK_HINT}`);
      if (s && key === 'email' && !isEmail(s)) errors.push(`${label(path)}: “${s}” doesn’t look like an email address.`);
      if (key === 'image' && s) images.push(s);
      return s;
    }
    if (Array.isArray(def)) {
      const sample = def[0];
      if (sample === undefined || typeof sample === 'string') {
        const parts = Array.isArray(v) ? v.map((x) => str(x, maxFor(key))) : key === 'paragraphs' ? String(v ?? '').split(/\n\s*\n/) : String(v ?? '').split('\n');
        return parts.map((s) => s.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean).slice(0, 40);
      }
      const items = (Array.isArray(v) ? v : []).slice(0, 30)
        .map((x, i) => clean(sample, x, key, `${path}.${i}`, undefined) as Record<string, unknown>)
        .filter((x) => Object.values(x).some((f) => (Array.isArray(f) ? f.length : !!f)));
      const first = Object.keys(sample as object)[0];
      if (items.some((x) => !x[first])) errors.push(`${label(path)}: every item needs its ${(labels[`${path}.${first}`] ?? first).toLowerCase()} filled in (or remove it).`);
      return items;
    }
    if (isPlainObject(def)) {
      const src = isPlainObject(v) ? v : {};
      const now = isPlainObject(cur) ? cur : {};
      return Object.fromEntries(Object.keys(def).map((k) => [k, clean(def[k], src[k], k, path ? `${path}.${k}` : k, now[k])]));
    }
    return def;
  };

  const content = clean(pageDefaults[name], input, '', '', current) as Record<string, unknown>;
  const get = (p: string) => p.split('.').reduce<unknown>((o, k) => (isPlainObject(o) ? o[k] : undefined), content);
  for (const p of [...(REQUIRED[name] ?? []), ...(isPlainObject(content.header) ? ['header.title'] : [])]) {
    if (!get(p)) errors.push(`${label(p)} can’t be empty.`);
  }
  await checkFiles(images, errors);
  return { content, errors: [...new Set(errors)] };
}
