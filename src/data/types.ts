// Content model for Coogee Paints — shared by the public site and the admin.
//
// Collections live in content/<name>.json (edited in the admin):
//   sessions.json   the events (upcoming ones are listed; past ones become the "past themes" wall)
//   gallery.json    Cheers: photos and videos from classes and events
//   products.json   Little Paints: paintings and prints for sale (can be empty: the page then shows "coming soon")
// Pages and site settings live in content/<page>.json; anything missing falls back to src/data/defaults.ts.
//
// Images are file names inside content/uploads/ (published at <base>/uploads/<file>), e.g. "painting-cactus.webp".
// Render them with img() from src/lib/content.ts so the GitHub Pages base path is added.

/** A paint and sip event (a regular session or a special one-off), at any venue. */
export interface Session {
  slug: string;
  /** The painting theme, e.g. "Tropical Toucan". */
  title: string;
  /** ISO date (YYYY-MM-DD), Sydney local. */
  date: string;
  /** 24h times, Sydney local. */
  doorsTime?: string;   // venue opens, e.g. "18:00"
  startTime: string;    // painting starts, e.g. "18:30"
  endTime?: string;     // e.g. "21:00"
  venue: string;        // e.g. "The Pier"
  address?: string;     // e.g. "1 Example Street, Coogee NSW 2034"
  /** Lowest ticket price in AUD, e.g. 45. */
  priceFrom?: number;
  /** The painting for this session (file in content/uploads/). */
  image: string;
  imageAlt: string;
  /** Short line under the title, e.g. "Christmas special: a festive wreath". */
  blurb?: string;
  /** Eventbrite (or other) booking link. */
  bookingUrl?: string;
  soldOut?: boolean;
  /** "special" sessions are highlighted (Christmas, seasonal…). */
  kind?: 'weekly' | 'special';
  /** Drafts are hidden from the public site. */
  draft?: boolean;
}

/** Cheers: a photo or a video from a class, private event or collaboration. */
export interface GalleryItem {
  id: string;
  type: 'photo' | 'video';
  /** Photo file (for videos: the poster frame). */
  image: string;
  imageAlt: string;
  /** For videos: an uploaded mp4 file name, or a YouTube / Instagram link. */
  video?: string;
  caption?: string;
  /** ISO date the photo/video was taken (optional, used for sorting). */
  date?: string;
  tag: 'class' | 'private' | 'collab' | 'special';
  draft?: boolean;
}

/** Little Paints: an original painting, illustration or print. */
export interface Product {
  slug: string;
  title: string;
  image: string;
  imageAlt: string;
  /** Price in AUD (leave empty for "price on request"). */
  price?: number;
  /** e.g. "Acrylic on canvas · 30 × 40 cm" */
  details?: string;
  status: 'available' | 'sold' | 'coming-soon';
  /** A checkout link (e.g. a Stripe Payment Link) — without it, the button opens an enquiry. */
  buyUrl?: string;
  draft?: boolean;
}

export interface Link { label: string; url: string }

export interface Settings {
  email: string;
  instagram: string;          // full URL
  instagramHandle: string;    // "@coogeepaints"
  eventbrite: string;         // organiser page URL
  /** The venue new events start with in the admin (each event has its own venue on the site). */
  venue: { name: string; address: string; mapUrl: string };
  footerNote: string;
  seoDescription: string;
}

export interface HomeContent {
  hero: { kicker: string; title: string; text: string; photos: { image: string; imageAlt: string }[] };
  next: { heading: string; empty: string };
  menuHint: string;
  intro: { heading: string; text: string };
}

export interface AboutContent {
  header: { title: string; lead: string };
  portrait: { image: string; imageAlt: string };
  story: { paragraphs: string[] };
  origin: { heading: string; paragraphs: string[] };
  values: { items: { title: string; text: string }[] };
  signoff: string;
}

export interface EventsContent {
  header: { title: string; lead: string };
  comingSoon: { heading: string; text: string };
  packages: { items: { name: string; price: string; text: string }[]; note: string };
  includes: { items: string[] };
  pastThemes: { heading: string; text: string };
  faq: { items: { q: string; a: string }[] };
}

export interface CheersContent {
  header: { title: string; lead: string };
  collabs: { heading: string; items: { name: string; text: string; url: string; image: string }[] };
  special: { heading: string; text: string };
}

export interface LittlePaintsContent {
  header: { title: string; lead: string };
  comingSoon: { heading: string; text: string; ctaLabel: string };
  shopNote: string;
}

export interface PrivateEventsContent {
  header: { title: string; lead: string };
  occasions: { items: string[] };
  packages: { items: { name: string; price: string; guests: string; includes: string[] }[]; note: string };
  howItWorks: { items: { title: string; text: string }[] };
  enquiry: { heading: string; text: string };
}

export interface CorporateContent {
  header: { title: string; lead: string };
  formats: { heading: string; items: { title: string; text: string }[] };
  why: { heading: string; items: string[] };
  howItWorks: { items: { title: string; text: string }[] };
  enquiry: { heading: string; text: string; types: string[] };
}

export interface VenuesContent {
  header: { title: string; lead: string };
  intro: { text: string };
  venueTypes: { items: string[] };
  benefits: { heading: string; items: { title: string; text: string }[] };
  howItWorks: { items: { title: string; text: string }[] };
  partners: { heading: string; text: string };
  enquiry: { heading: string; text: string };
}

export interface ContactContent {
  header: { title: string; lead: string };
  topics: string[];
}
