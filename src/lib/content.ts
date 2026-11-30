// Read API for the public site (build time). The admin may extend this module with its own store/save functions,
// but these exported read functions and their return types are the contract the public pages rely on.
import fs from 'node:fs';
import path from 'node:path';
import type {
  AboutContent, CheersContent, ContactContent, CorporateContent, EventsContent, GalleryItem, HomeContent,
  LittlePaintsContent, PrivateEventsContent, Product, Session, Settings, VenuesContent,
} from '../data/types';
import {
  defaultAbout, defaultCheers, defaultContact, defaultCorporate, defaultEvents, defaultHome, defaultLittlePaints,
  defaultPrivateEvents, defaultSettings, defaultVenues,
} from '../data/defaults';

const CONTENT = path.resolve(process.cwd(), 'content');

function readJson<T>(name: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(path.join(CONTENT, `${name}.json`), 'utf8')) as T;
  } catch {
    return fallback;
  }
}

/** Deep-merge saved page content over its defaults (objects merge; arrays and values replace). Also used by the admin. */
export function merge<T>(base: T, saved: unknown): T {
  if (saved === undefined || saved === null) return base;
  if (Array.isArray(base) || typeof base !== 'object' || base === null) return saved as T;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(saved as Record<string, unknown>)) {
    out[k] = k in out ? merge(out[k], v) : v;
  }
  return out as T;
}

export const pageDefaults = {
  settings: defaultSettings,
  home: defaultHome,
  about: defaultAbout,
  events: defaultEvents,
  'private-events': defaultPrivateEvents,
  corporate: defaultCorporate,
  venues: defaultVenues,
  cheers: defaultCheers,
  'little-paints': defaultLittlePaints,
  contact: defaultContact,
} as const;
export type PageName = keyof typeof pageDefaults;

type PageType<N extends PageName> = {
  settings: Settings; home: HomeContent; about: AboutContent; events: EventsContent;
  'private-events': PrivateEventsContent; corporate: CorporateContent; venues: VenuesContent; cheers: CheersContent;
  'little-paints': LittlePaintsContent; contact: ContactContent;
}[N];

export function getPage<N extends PageName>(name: N): PageType<N> {
  return merge(pageDefaults[name] as PageType<N>, readJson<unknown>(name, null));
}
export const getSettings = () => getPage('settings');

/** Today's date in Sydney as YYYY-MM-DD (the site is rebuilt nightly, so "upcoming" stays right). */
export function sydneyToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

export function getSessions(): Session[] {
  return readJson<Session[]>('sessions', []).filter((s) => !s.draft).sort((a, b) => a.date.localeCompare(b.date));
}
export const getUpcomingSessions = () => getSessions().filter((s) => s.date >= sydneyToday());
export const getPastSessions = () => getSessions().filter((s) => s.date < sydneyToday()).reverse();

/** Cheers items in the order Tonya arranged them in the admin (new ones are added at the top). */
export const getGallery = () => readJson<GalleryItem[]>('gallery', []).filter((g) => !g.draft);
export const getProducts = () => readJson<Product[]>('products', []).filter((p) => !p.draft);

/** Site base path ("/" on the custom domain, "/coogeepaints/" on the GitHub Pages preview). */
export const BASE = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;
/** A site path with the base added: url('/events/') → '/coogeepaints/events/' on the preview. */
export const url = (p: string) => BASE + p.replace(/^\//, '');
/** An uploaded image (file name in content/uploads/). */
export const img = (file: string) => url(`uploads/${file}`);

/** "Tuesday 1 December" */
export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }) {
  return new Intl.DateTimeFormat('en-AU', { timeZone: 'UTC', ...opts }).format(new Date(`${iso}T00:00:00Z`));
}
/** "18:30" → "6:30 pm" */
export function formatTime(t?: string) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  return `${((h + 11) % 12) + 1}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'am' : 'pm'}`;
}
