// Build-time helpers for the public pages: the bubble sections, "TO CONFIRM" stripping, the next session, image sizes
// and structured data. Content itself comes from src/lib/content.ts (the shared read API).
import fs from 'node:fs';
import path from 'node:path';
import type { Session } from '../data/types';
import {
  formatDate, formatTime, getPage, getSettings, getUpcomingSessions, img, sydneyToday, url, type PageName,
} from '../lib/content';

/* ---------- The bubbles (the site's menu) ---------- */

export type SectionKey =
  | 'about' | 'events' | 'private-events' | 'corporate' | 'venues' | 'cheers' | 'little-paints' | 'contact';
export interface Section {
  key: SectionKey;
  href: string;
  /** Plain-text name (footer, alt text, screen readers). The bubble art carries the hand lettering. */
  label: string;
  /** Short line under the bubble so people know what's inside. */
  hint: string;
  /** Footer link text. */
  short: string;
}
export const SECTIONS: Section[] = [
  { key: 'about', href: '/about/', label: 'About Coogee Paints', hint: 'About us', short: 'About us' },
  { key: 'events', href: '/events/', label: 'Upcoming Events', hint: 'Dates & tickets', short: 'Upcoming events' },
  { key: 'private-events', href: '/private-events/', label: 'Private Events', hint: 'Private parties', short: 'Private parties' },
  { key: 'corporate', href: '/corporate/', label: 'Corporate & Teams', hint: 'Team building', short: 'Corporate & teams' },
  { key: 'venues', href: '/venue-collaborations/', label: 'Venue Collaborations', hint: 'Venue collaborations', short: 'Venue collaborations' },
  { key: 'cheers', href: '/cheers/', label: 'Cheers', hint: 'Gallery', short: 'Gallery' },
  { key: 'little-paints', href: '/little-paints/', label: 'Little Paints', hint: 'The little shop', short: 'Little Paints shop' },
  { key: 'contact', href: '/contact/', label: 'Contact', hint: 'Get in touch', short: 'Contact' },
];
export const bubbleSrc = (key: SectionKey) => url(`img/bubbles/${key}.webp`);
/** The view-transition name shared by a section's bubble on every page (the morph from menu to page header). */
export const bubbleVt = (key: SectionKey) => `bubble-${key}`;

/* ---------- "TO CONFIRM" placeholders ---------- */
// Tonya's defaults mark unconfirmed facts with "TO CONFIRM". She sees them in the admin; the public site never does.
// "(TO CONFIRM …)" asides are removed, and "TO CONFIRM: …" removes the rest of the text. Nothing left → hidden.

export function pub(text: string | undefined | null): string {
  if (!text) return '';
  return text
    .replace(/\s*\(TO CONFIRM[^)]*\)/g, '')
    .replace(/\s*TO CONFIRM\b[\s\S]*$/, '')
    .replace(/\s+([.,;:!?])/g, '$1')
    .trim();
}

/** Deep copy with every string passed through pub(); empty strings are dropped from lists. */
export function clean<T>(value: T): T {
  if (typeof value === 'string') return pub(value) as T;
  if (Array.isArray(value)) {
    return value.map((v) => clean(v)).filter((v) => !(typeof v === 'string' && v === '')) as T;
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, clean(v)])) as T;
  }
  return value;
}

/** A page's content, ready for the public site. */
export const page = <N extends PageName>(name: N) => clean(getPage(name));
export const settings = () => clean(getSettings());

/* ---------- Sessions ---------- */

export const upcoming = () => clean(getUpcomingSessions());

/** The session the "Book" button points at: the next one people can actually book. */
export function nextBookable(): Session | undefined {
  return upcoming().find((s) => s.bookingUrl && !s.soldOut);
}
/** Where every "Book" button goes: the next bookable event on Eventbrite, or the Upcoming Events page (its
 *  "coming soon" message and Instagram button) while no dates are published. */
export function bookLink(): { href: string; external: boolean } {
  const next = nextBookable();
  return next?.bookingUrl ? { href: next.bookingUrl, external: true } : { href: url('/events/'), external: false };
}

/** Whole days from today (Sydney) to an ISO date. */
export function daysUntil(iso: string) {
  return Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${sydneyToday()}T00:00:00Z`)) / 86400000);
}

/** "6:30 – 9 pm" (+ "Doors 6 pm" separately). */
export function sessionTime(s: Session) {
  const start = formatTime(s.startTime);
  const end = formatTime(s.endTime);
  const same = s.endTime && (Number(s.startTime.slice(0, 2)) >= 12) === (Number(s.endTime.slice(0, 2)) >= 12);
  return end ? `${same ? start.replace(/ (am|pm)$/, '') : start} – ${end}` : start;
}
export const sessionDate = (s: Session) => formatDate(s.date);
export const shortDate = (iso: string) => formatDate(iso, { day: 'numeric', month: 'short', year: 'numeric' });
export const priceFrom = (s: Session) => (s.priceFrom ? `From $${s.priceFrom}` : '');

/* ---------- Image sizes (read from the file headers so pages don't jump while photos load) ---------- */

const sizeCache = new Map<string, { width?: number; height?: number }>();
export function imgSize(file: string): { width?: number; height?: number } {
  if (sizeCache.has(file)) return sizeCache.get(file)!;
  let out: { width?: number; height?: number } = {};
  try {
    const b = fs.readFileSync(path.resolve(process.cwd(), 'content/uploads', file));
    if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
      const chunk = b.toString('ascii', 12, 16);
      if (chunk === 'VP8 ') out = { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
      else if (chunk === 'VP8L') {
        const bits = b.readUInt32LE(21);
        out = { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
      } else if (chunk === 'VP8X') out = { width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1 };
    } else if (b[0] === 0x89 && b.toString('ascii', 1, 4) === 'PNG') {
      out = { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
    } else if (b[0] === 0xff && b[1] === 0xd8) {
      let i = 2;
      while (i < b.length) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1];
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
          out = { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
          break;
        }
        i += 2 + b.readUInt16BE(i + 2);
      }
    }
  } catch {
    /* missing file: let the browser work it out */
  }
  sizeCache.set(file, out);
  return out;
}

/* ---------- Video links (Cheers) ---------- */

export type VideoKind = { kind: 'mp4'; src: string } | { kind: 'youtube'; id: string; src: string } | { kind: 'link'; src: string };
export function videoInfo(video?: string): VideoKind | undefined {
  if (!video) return undefined;
  const yt = video.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return { kind: 'youtube', id: yt[1], src: video };
  if (/^https?:\/\//.test(video)) return { kind: 'link', src: video };
  return { kind: 'mp4', src: img(video) };
}

/* ---------- Structured data (JSON-LD) ---------- */

/** Absolute URL for a site path (canonical links, Open Graph, JSON-LD). */
export const abs = (p: string, site?: URL) => new URL(p, site ?? 'https://coogeepaints.com').href;

/** "+11:00": Sydney's UTC offset on a given date and time. */
function sydneyOffset(date: string, time: string) {
  const parts = new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Sydney', timeZoneName: 'longOffset' })
    .formatToParts(new Date(`${date}T${time}:00Z`));
  return (parts.find((p) => p.type === 'timeZoneName')?.value || 'GMT+10:00').replace('GMT', '') || '+00:00';
}

function postalAddress(address: string) {
  const m = address.match(/^(.*?),\s*(.+?)\s+(NSW|VIC|QLD|SA|WA|TAS|ACT|NT)\s+(\d{4})$/);
  return m
    ? { '@type': 'PostalAddress', streetAddress: m[1], addressLocality: m[2], addressRegion: m[3], postalCode: m[4], addressCountry: 'AU' }
    : { '@type': 'PostalAddress', streetAddress: address, addressLocality: 'Coogee', addressRegion: 'NSW', addressCountry: 'AU' };
}

export function businessLd(site?: URL) {
  const s = settings();
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': abs(url('/#business'), site),
    name: 'Coogee Paints',
    description: s.seoDescription,
    url: abs(url('/'), site),
    logo: abs(url('icon-512.png'), site),
    image: abs(url('og-image.jpg'), site),
    email: s.email,
    founder: { '@type': 'Person', name: 'Tonya' },
    address: { '@type': 'PostalAddress', addressLocality: 'Coogee', addressRegion: 'NSW', postalCode: '2034', addressCountry: 'AU' },
    areaServed: 'Coogee and the Eastern Suburbs of Sydney',
    sameAs: [s.instagram, s.eventbrite].filter(Boolean),
  };
}

export function eventLd(sess: Session, site?: URL) {
  const s = settings();
  const address = sess.address || '';
  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: `${sess.title}: paint and sip at ${sess.venue}`,
    description: sess.blurb || `A guided step-by-step painting class in Coogee. All materials included, no experience needed. Paint “${sess.title}” and take it home.`,
    startDate: `${sess.date}T${sess.startTime}:00${sydneyOffset(sess.date, sess.startTime)}`,
    ...(sess.endTime ? { endDate: `${sess.date}T${sess.endTime}:00${sydneyOffset(sess.date, sess.endTime)}` } : {}),
    ...(sess.doorsTime ? { doorTime: `${sess.doorsTime}:00` } : {}),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name: sess.venue, ...(address ? { address: postalAddress(address) } : {}) },
    image: [abs(img(sess.image), site)],
    organizer: { '@type': 'Organization', name: 'Coogee Paints', url: abs(url('/'), site) },
    ...(sess.priceFrom || sess.bookingUrl
      ? {
          offers: {
            '@type': 'Offer',
            ...(sess.priceFrom ? { price: String(sess.priceFrom), priceCurrency: 'AUD' } : {}),
            url: sess.bookingUrl || s.eventbrite,
            availability: sess.soldOut ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock',
          },
        }
      : {}),
  };
}

/** JSON for a <script type="application/ld+json"> (safe against "</script>" in content). */
export const ldJson = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');
