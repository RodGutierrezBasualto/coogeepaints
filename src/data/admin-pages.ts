// The admin's "edit page" screens: which boxes each page has, with labels and hints in plain words for Tonya.
// Paths point into the page's content (see src/data/types.ts and defaults.ts). Saved content is cleaned against the
// shape of the defaults (src/lib/validate.ts → cleanPage), so a field missing here simply keeps its default.
import type { PageDef, Section } from '../components/admin/page-fields';
import type { PageName } from '../lib/content';

const header = (what: string): Section => ({
  title: 'Top of the page',
  fields: [
    { type: 'text', path: 'header.title', label: 'Page title', hint: `The big title at the top of ${what}.` },
    { type: 'textarea', path: 'header.lead', label: 'Introduction', hint: 'A sentence or two under the title.' },
  ],
});

export const adminPages: PageDef[] = [
  {
    name: 'home', title: 'Home page', viewPath: '/',
    summary: 'The welcome, the next class box and the bubble menu.',
    intro: 'The first thing people see, usually on their phone after tapping the link in your Instagram bio.',
    sections: [
      {
        title: 'Welcome', intro: 'Beside the painting of Coogee at the top of the page.',
        fields: [
          { type: 'text', path: 'hero.kicker', label: 'Small line above the title', placeholder: 'e.g. Paint · Sip · Connect' },
          { type: 'text', path: 'hero.title', label: 'Big title' },
          { type: 'textarea', path: 'hero.text', label: 'Welcome text' },
        ],
      },
      {
        title: 'Next class', intro: 'The box that shows the next Tuesday class. The class itself comes from “Tuesday classes”.',
        fields: [
          { type: 'text', path: 'next.heading', label: 'Heading', placeholder: 'e.g. This Tuesday' },
          { type: 'textarea', path: 'next.empty', label: 'When there’s no class booked', hint: 'Shown when there are no upcoming classes.' },
        ],
      },
      {
        title: 'Bubble menu',
        fields: [{ type: 'text', path: 'menuHint', label: 'Hint next to the bubbles', placeholder: 'e.g. Pop a bubble' }],
      },
      {
        title: 'Everyone can paint',
        fields: [
          { type: 'text', path: 'intro.heading', label: 'Heading' },
          { type: 'textarea', path: 'intro.text', label: 'Text' },
        ],
      },
    ],
  },
  {
    name: 'about', title: 'About', viewPath: '/about/',
    summary: 'Your story, your photo and what Coogee Paints is about.',
    intro: 'Who you are, how Coogee Paints started and what it’s about.',
    sections: [
      header('the About page'),
      {
        title: 'Your photo',
        fields: [{ type: 'photo', path: 'portrait.image', altPath: 'portrait.imageAlt', label: 'Photo of you', ratio: 'free' }],
      },
      { title: 'Your story', fields: [{ type: 'paragraphs', path: 'story.paragraphs', label: 'Story' }] },
      {
        title: 'How it started',
        fields: [
          { type: 'text', path: 'origin.heading', label: 'Heading' },
          { type: 'paragraphs', path: 'origin.paragraphs', label: 'Text' },
        ],
      },
      {
        title: 'What it’s about',
        fields: [{
          type: 'list', path: 'values.items', label: 'Values', itemLabel: 'Value',
          fields: [{ key: 'title', label: 'Title', placeholder: 'e.g. Everyone can paint' }, { key: 'text', label: 'Text', type: 'textarea' }],
        }],
      },
      { title: 'Sign-off', fields: [{ type: 'textarea', path: 'signoff', label: 'Closing line', hint: 'The friendly line at the end of the page.' }] },
    ],
  },
  {
    name: 'tuesdays', title: 'Tuesdays page', viewPath: '/tuesdays/',
    summary: 'Ticket options, what’s included, times and questions.',
    intro: 'The wording on the Every Tuesday’s Theme page. The classes themselves (dates, paintings and booking links) are under “Tuesday classes”.',
    sections: [
      header('the Tuesdays page'),
      {
        title: 'Ticket options',
        fields: [
          {
            type: 'list', path: 'packages.items', label: 'Options', itemLabel: 'Ticket option',
            fields: [
              { key: 'name', label: 'Name', placeholder: 'e.g. Sip & Paint', width: 'half' },
              { key: 'price', label: 'Price', placeholder: 'e.g. $55', width: 'half' },
              { key: 'text', label: 'What you get', type: 'textarea' },
            ],
          },
          { type: 'textarea', path: 'packages.note', label: 'Note under the options' },
        ],
      },
      {
        title: 'What’s included',
        fields: [{ type: 'lines', path: 'includes.items', label: 'Included', itemLabel: 'Thing included', placeholder: 'e.g. All art materials included' }],
      },
      {
        title: 'Times', intro: 'The usual times. Each class can still have its own.',
        fields: [
          { type: 'text', path: 'times.doors', label: 'Doors open', placeholder: 'e.g. 6:00 pm', width: 'half' },
          { type: 'text', path: 'times.painting', label: 'Painting', placeholder: 'e.g. 6:30 – 9:00 pm', width: 'half' },
          { type: 'text', path: 'times.note', label: 'Note', placeholder: 'e.g. Venue open 6:00 – 9:00 pm' },
        ],
      },
      {
        title: 'Past themes', intro: 'Above the wall of past paintings (they come from your past classes automatically).',
        fields: [
          { type: 'text', path: 'pastThemes.heading', label: 'Heading' },
          { type: 'textarea', path: 'pastThemes.text', label: 'Text' },
        ],
      },
      {
        title: 'Questions',
        fields: [{
          type: 'list', path: 'faq.items', label: 'Questions and answers', itemLabel: 'Question',
          fields: [{ key: 'q', label: 'Question' }, { key: 'a', label: 'Answer', type: 'textarea' }],
        }],
      },
    ],
  },
  {
    name: 'cheers', title: 'Cheers page', viewPath: '/cheers/',
    summary: 'Venues you work with and the special events text.',
    intro: 'The wording on the Cheers page. The photos and videos themselves are under “Cheers gallery”.',
    sections: [
      header('the Cheers page'),
      {
        title: 'Venues and collaborations',
        fields: [
          { type: 'text', path: 'collabs.heading', label: 'Heading' },
          {
            type: 'list', path: 'collabs.items', label: 'Venues', itemLabel: 'Venue',
            fields: [
              { key: 'name', label: 'Name', placeholder: 'e.g. Cafe Rafaele', width: 'half' },
              { key: 'url', label: 'Link (optional)', placeholder: 'https://…', width: 'half' },
              { key: 'text', label: 'A line about it', type: 'textarea' },
              { key: 'image', label: 'Photo', type: 'photo', ratio: 'free' },
            ],
          },
        ],
      },
      {
        title: 'Special events',
        fields: [
          { type: 'text', path: 'special.heading', label: 'Heading' },
          { type: 'textarea', path: 'special.text', label: 'Text' },
        ],
      },
    ],
  },
  {
    name: 'little-paints', title: 'Little Paints page', viewPath: '/little-paints/',
    summary: 'The shop’s wording and the “coming soon” message.',
    intro: 'The wording on the Little Paints page. The paintings for sale are under “Little Paints shop”.',
    sections: [
      header('the Little Paints page'),
      {
        title: 'Coming soon', intro: 'Shown while there’s nothing in the shop yet.',
        fields: [
          { type: 'text', path: 'comingSoon.heading', label: 'Heading' },
          { type: 'textarea', path: 'comingSoon.text', label: 'Text' },
          { type: 'text', path: 'comingSoon.ctaLabel', label: 'Button text', hint: 'The button opens your Instagram.' },
        ],
      },
      { title: 'Shop note', fields: [{ type: 'textarea', path: 'shopNote', label: 'Note under the paintings' }] },
    ],
  },
  {
    name: 'private-events', title: 'Private Events page', viewPath: '/private-events/',
    summary: 'Occasions, packages and prices, how it works and the enquiry form.',
    intro: 'Birthdays, hens, team building and Christmas parties: what you offer and how people enquire.',
    sections: [
      header('the Private Events page'),
      {
        title: 'Occasions',
        fields: [{ type: 'lines', path: 'occasions.items', label: 'Occasions', itemLabel: 'Occasion', placeholder: 'e.g. Hens parties' }],
      },
      {
        title: 'Packages',
        fields: [
          {
            type: 'list', path: 'packages.items', label: 'Packages', itemLabel: 'Package',
            fields: [
              { key: 'name', label: 'Name', placeholder: 'e.g. Sip & Paint Party', width: 'half' },
              { key: 'price', label: 'Price', placeholder: 'e.g. From $65 per person', width: 'half' },
              { key: 'guests', label: 'Group size', placeholder: 'e.g. 8 to 30 guests' },
              { key: 'includes', label: 'What’s included (one per line)', type: 'lines' },
            ],
          },
          { type: 'textarea', path: 'packages.note', label: 'Note under the packages' },
        ],
      },
      {
        title: 'How it works',
        fields: [{
          type: 'list', path: 'howItWorks.items', label: 'Steps', itemLabel: 'Step',
          fields: [{ key: 'title', label: 'Step' }, { key: 'text', label: 'Text', type: 'textarea' }],
        }],
      },
      {
        title: 'Enquiry form',
        fields: [
          { type: 'text', path: 'enquiry.heading', label: 'Heading' },
          { type: 'textarea', path: 'enquiry.text', label: 'Text above the form' },
        ],
      },
    ],
  },
  {
    name: 'contact', title: 'Contact page', viewPath: '/contact/',
    summary: 'The introduction and the topics in the contact form.',
    intro: 'The Contact page. Your email address and Instagram are under “Settings”.',
    sections: [
      header('the Contact page'),
      {
        title: 'Contact form',
        fields: [{ type: 'lines', path: 'topics', label: '“What’s it about?” choices', itemLabel: 'Topic', placeholder: 'e.g. Private event' }],
      },
    ],
  },
  {
    name: 'settings', title: 'Settings', viewPath: '/contact/',
    summary: 'Email, Instagram, Eventbrite, the usual venue, footer and Google text.',
    intro: 'Details used all over the website. Change them here and every page updates.',
    sections: [
      {
        title: 'Contact details',
        fields: [
          { type: 'text', path: 'email', label: 'Email address', hint: 'Enquiries from the website go here.' },
          { type: 'text', path: 'instagramHandle', label: 'Instagram name', placeholder: '@coogeepaints', width: 'half' },
          { type: 'text', path: 'instagram', label: 'Instagram link', placeholder: 'https://www.instagram.com/…', width: 'half' },
          { type: 'text', path: 'eventbrite', label: 'Eventbrite page', hint: 'Your organiser page. Used when a class has no booking link of its own.' },
        ],
      },
      {
        title: 'Usual venue', intro: 'Where Tuesday classes are held. New classes start with these details.',
        fields: [
          { type: 'text', path: 'venue.name', label: 'Venue name', width: 'half' },
          { type: 'text', path: 'venue.address', label: 'Address', width: 'half' },
          { type: 'text', path: 'venue.mapUrl', label: 'Map link', hint: 'Open the venue in Google Maps, tap Share and paste the link here.' },
        ],
      },
      {
        title: 'Website text',
        fields: [
          { type: 'textarea', path: 'footerNote', label: 'Footer line', hint: 'Shown at the bottom of every page.' },
          { type: 'textarea', path: 'seoDescription', label: 'Google description', hint: 'What Google shows under the site name, and the text when the site is shared. About 160 characters works best.' },
        ],
      },
    ],
  },
];

export const adminPage = (name: string) => adminPages.find((p) => p.name === name);

/** Field path → label, for friendlier error messages. */
export function pageLabels(def: PageDef) {
  const out: Record<string, string> = {};
  for (const s of def.sections) {
    for (const f of s.fields) {
      if (f.type === 'note') continue;
      out[f.path] = f.label;
      if (f.type === 'photo') out[f.altPath] = `${f.label} description`;
      if (f.type === 'list') for (const lf of f.fields) out[`${f.path}.${lf.key}`] = lf.label;
    }
  }
  return out;
}

/** How many "TO CONFIRM" placeholders are still in a page's content. */
export const todoCount = (content: unknown) => (JSON.stringify(content).match(/TO CONFIRM/g) ?? []).length;

export type { PageName };
