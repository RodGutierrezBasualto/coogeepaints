// Default wording for every page (Australian English). Saved edits in content/<page>.json override these, field by
// field, so the admin only stores what Tonya changes. Facts come from Tonya's Eventbrite and Instagram pages.
// Anything marked "TO CONFIRM" is a placeholder she should check in the admin.
import type {
  AboutContent, CheersContent, ContactContent, CorporateContent, EventsContent, HomeContent, LittlePaintsContent,
  PrivateEventsContent, Settings, VenuesContent,
} from './types';

export const defaultSettings: Settings = {
  email: 'coogeepaints@gmail.com',
  instagram: 'https://www.instagram.com/coogeepaints/',
  instagramHandle: '@coogeepaints',
  eventbrite: 'https://www.eventbrite.com.au/o/tonya-pou-121533747475',
  venue: { name: 'The Pier', address: '', mapUrl: '' },
  footerNote: 'Paint, sip and connect in the heart of Coogee.',
  seoDescription:
    'Guided paint and sip experiences in Coogee: public events, private parties, corporate team building and venue collaborations. No experience needed.',
};

export const defaultHome: HomeContent = {
  hero: {
    kicker: 'Paint · Sip · Connect',
    title: 'Paint and sip in the heart of Coogee',
    text: 'Guided step-by-step painting classes for everyone, no experience needed. Grab a drink, meet new people and take home something you made.',
    photos: [
      { image: 'class-6.webp', imageAlt: 'Tonya painting at her easel beside a vase of pink flowers' },
      { image: 'class-2.webp', imageAlt: 'Friends laughing around a long table of canvases' },
      { image: 'class-4.webp', imageAlt: 'Tonya guiding a table of painters' },
      { image: 'class-5.webp', imageAlt: 'A painter in a Coogee Paints apron smiling at her canvas' },
    ],
  },
  next: { heading: 'Upcoming events', empty: 'I’m planning the next sessions right now. Follow @coogeepaints on Instagram to be the first to know.' },
  menuHint: 'Pop a bubble',
  intro: {
    heading: 'Everyone can paint',
    text: 'Every class is guided step by step, so you just follow along and enjoy it. It isn’t about making the perfect painting. It’s about switching off, sharing a good night and taking home something you made yourself.',
  },
};

export const defaultAbout: AboutContent = {
  header: { title: 'About Coogee Paints', lead: 'Hi, I’m Tonya, the founder of Coogee Paints!' },
  portrait: { image: 'tonya.webp', imageAlt: 'Tonya, founder of Coogee Paints, on Coogee Beach with a lily in her hair' },
  story: {
    paragraphs: [
      'Coogee Paints was created with one simple goal: to bring people together through creativity, good conversation, and a relaxed, welcoming atmosphere. Whether you’ve never picked up a paintbrush before or you’re an experienced artist, my sessions are designed for everyone to enjoy.',
      'Each event is a guided paint and sip experience where you’ll create your own artwork step by step while enjoying delicious food, drinks, and great company. I host themed sessions, seasonal events, and private bookings for birthdays, hens parties, team building, and special celebrations.',
      'As someone who loves both art and building community, I wanted to create more than just a painting class. I wanted to create an experience where people can switch off, meet new people, celebrate with friends, and leave feeling proud of what they’ve created.',
    ],
  },
  origin: {
    heading: 'How it started',
    paragraphs: [
      'After living in the Eastern Suburbs for the last six years, I realised there weren’t many affordable, creative activities nearby where people could switch off, try something different and meet others.',
      'As someone who loves painting, I wanted to create the kind of experience I was looking for myself: something local, relaxed and welcoming, in the cosy atmosphere of a local café in the heart of Coogee.',
    ],
  },
  values: {
    items: [
      { title: 'Everyone can paint', text: 'Guided step by step, for complete beginners and experienced painters alike.' },
      { title: 'Switch off', text: 'No pressure and no perfect paintings, just enjoying the process.' },
      { title: 'Meet new people', text: 'Come with friends or come on your own. Plenty of people do.' },
      { title: 'Take it home', text: 'You leave with your own artwork and a story to go with it.' },
    ],
  },
  signoff: 'I can’t wait to paint with you at our next Coogee Paints session!',
};

export const defaultEvents: EventsContent = {
  header: {
    title: 'Upcoming Events',
    lead: 'Guided paint and sip sessions at venues around Coogee. Pick a date, book on Eventbrite and just bring yourself.',
  },
  comingSoon: {
    heading: 'New dates coming soon',
    text: 'I’m planning the next sessions right now. Follow @coogeepaints on Instagram to be the first to know.',
  },
  packages: {
    items: [
      { name: 'Paint', price: '$45', text: 'Guided painting class + one tea, coffee or soft drink.' },
      { name: 'Sip & Paint', price: '$55', text: 'Guided painting class + one glass of wine or beer.' },
    ],
    note: 'Add a taste of Spain with our optional Spanish-inspired grazing board when you book. More drinks are available from the venue (no BYO).',
  },
  includes: {
    items: [
      'Guided acrylic painting class with step-by-step instructions',
      'All art materials included',
      'Take your artwork home at the end of the night',
    ],
  },
  pastThemes: {
    heading: 'Past themes',
    text: 'A new painting every time, so you can come back again and again. Here’s what we’ve painted so far.',
  },
  faq: {
    items: [
      { q: 'Do I need painting experience?', a: 'Not at all! Sessions are designed for all skill levels, from complete beginners to experienced painters.' },
      { q: 'What’s included?', a: 'All art materials are provided, and you take your finished artwork home at the end of the session.' },
      { q: 'Can I come on my own?', a: 'Absolutely! Many people come solo. Coogee Paints is a welcoming space to meet new people and enjoy a creative evening.' },
      { q: 'Where are the sessions?', a: 'At different venues around Coogee. Every event shows its venue and address, so check the details before you book.' },
      { q: 'What food and drinks are available?', a: 'Choose the Paint or the Sip & Paint package, or upgrade with a Spanish-inspired grazing board inspired by my Spanish roots: cheeses, cured meats, fresh fruit, crackers, dips and olives. Vegetarian and dietary options are available with advance notice.' },
      { q: 'Can I bring my own food or drinks?', a: 'No BYO, sorry. Drinks are available to buy from the venue, and food can be added when you book.' },
      { q: 'Can I book for a group?', a: 'Yes! Birthdays, hens parties and team events are all welcome. Have a look at Private Events and Corporate & Teams, or send me a message.' },
      { q: 'Is the venue accessible?', a: 'It depends on the venue, and every event shows where it’s held. If you have any accessibility needs, let me know before you book and I’ll do my best to help.' },
      { q: 'What should I bring?', a: 'Just yourself! Everything you need to paint is provided.' },
      { q: 'Can I cancel my booking?', a: 'If you can’t make it, contact me as soon as possible and I’ll do my best to move your booking to another session. (TO CONFIRM: Eventbrite says refunds up to 7 days before; the FAQ says bookings are non-refundable.)' },
      { q: 'Is there an age limit?', a: 'Public sessions are 18+.' },
    ],
  },
};

export const defaultCheers: CheersContent = {
  header: {
    title: 'Cheers!',
    lead: 'Moments from our sessions, private parties and collaborations around Coogee. Tag @coogeepaints so we can share yours.',
  },
  collabs: {
    heading: 'Where you’ll find us',
    items: [
      { name: 'The Pier', text: 'Painting with a view. TO CONFIRM: a line about this collaboration.', url: '', image: '' },
    ],
  },
  special: { heading: 'Special events', text: 'Seasonal sessions and one-off collaborations. Keep an eye on Instagram for the next one.' },
};

export const defaultLittlePaints: LittlePaintsContent = {
  header: {
    title: 'Little Paints',
    lead: 'Original paintings, illustrations and prints by Tonya, made in Coogee.',
  },
  comingSoon: {
    heading: 'The little shop is coming soon',
    text: 'I’m getting my paintings and prints ready for their new homes. In the meantime, see what’s for sale on Instagram or send me a message.',
    ctaLabel: 'See what’s for sale',
  },
  shopNote: 'Every piece is one of a kind. Message me if you’d like something made just for you.',
};

export const defaultPrivateEvents: PrivateEventsContent = {
  header: {
    title: 'Private Events',
    lead: 'Your own paint and sip party: birthdays, hens, friends’ catch-ups, Christmas parties and more. I bring the paint, the guidance and the good vibes.',
  },
  occasions: {
    items: ['Birthdays', 'Hens parties', 'Friends’ catch-ups', 'Christmas parties', 'Celebrations'],
  },
  packages: {
    items: [
      { name: 'Paint Party', price: 'Price on enquiry', guests: 'TO CONFIRM: group size', includes: ['Guided step-by-step painting class', 'All art materials', 'Everyone takes their painting home'] },
      { name: 'Sip & Paint Party', price: 'Price on enquiry', guests: 'TO CONFIRM: group size', includes: ['Everything in the Paint Party', 'A drink for every guest', 'Optional Spanish-inspired grazing boards'] },
    ],
    note: 'Every party is tailored, so send me a few details and I’ll come back with options and pricing.',
  },
  howItWorks: {
    items: [
      { title: 'Tell me about it', text: 'Send the date, how many people and the occasion.' },
      { title: 'Pick your painting', text: 'Choose a theme from past classes or ask for something special.' },
      { title: 'Paint and celebrate', text: 'I guide everyone step by step; you enjoy the night.' },
    ],
  },
  enquiry: {
    heading: 'Enquire now',
    text: 'Fill this in and your email app will open with everything ready to send. I’ll get back to you within a couple of days.',
  },
};

export const defaultCorporate: CorporateContent = {
  header: {
    title: 'Corporate & Teams',
    lead: 'Creative team building, corporate events and conference experiences: a relaxed, hands-on way for your people to switch off and connect.',
  },
  formats: {
    heading: 'What I offer',
    items: [
      { title: 'Team building', text: 'A guided painting session that gets everyone talking, laughing and creating together. No experience needed.' },
      { title: 'Corporate events', text: 'End-of-year parties, client nights and celebrations with a creative twist.' },
      { title: 'Conferences', text: 'A creative break between sessions, or an evening activity your delegates will remember.' },
      { title: 'Hotel experiences', text: 'Paint and sip sessions for hotel guests and events: a memorable activity that’s easy to host.' },
    ],
  },
  why: {
    heading: 'Why teams love it',
    items: [
      'Everyone can join in, from first-timers to keen painters',
      'All art materials included',
      'A painting theme chosen with you',
      'At your office, a venue or your hotel (TO CONFIRM)',
      'Everyone takes their painting home',
    ],
  },
  howItWorks: {
    items: [
      { title: 'Tell me about your team', text: 'The date, how many people, where, and what you’re celebrating.' },
      { title: 'We plan it together', text: 'A painting theme, the timing, and food and drinks if you’d like them.' },
      { title: 'Paint and connect', text: 'I guide everyone step by step; your team just enjoys it.' },
    ],
  },
  enquiry: {
    heading: 'Plan your event',
    text: 'Tell me a little about your team and your email app will open with everything ready to send. I’ll come back to you with options and pricing.',
    types: ['Team building', 'Corporate event', 'Conference', 'Hotel experience'],
  },
};

export const defaultVenues: VenuesContent = {
  header: { title: 'Venue Collaborations', lead: 'Your space. Our creativity.' },
  intro: {
    text: 'Are you a café, bar, restaurant or venue owner looking to bring more life to your space on quieter days? Let’s collaborate and create unique experiences together.',
  },
  venueTypes: { items: ['Cafés', 'Bars', 'Restaurants', 'Hotels', 'Other venues'] },
  benefits: {
    heading: 'Why collaborate',
    items: [
      { title: 'Fill your quieter nights', text: 'A paint and sip session brings a full, happy room on the days that are usually slow.' },
      { title: 'New faces through the door', text: 'Guests discover your space and find a reason to come back.' },
      { title: 'Extra food and drink sales', text: 'Guests order from your menu while they paint.' },
      { title: 'An experience, ready to go', text: 'I bring the materials, the theme and the step-by-step guidance, and share the event with the Coogee Paints community.' },
    ],
  },
  howItWorks: {
    items: [
      { title: 'Tell me about your space', text: 'Where you are, how many people fit and which days are quieter.' },
      { title: 'We plan a night together', text: 'The date, the painting theme and the food and drink offer.' },
      { title: 'We spread the word', text: 'I list the event on Eventbrite and share it on Instagram.' },
      { title: 'Paint and sip', text: 'I host and guide the session; your team looks after food and drinks.' },
    ],
  },
  partners: { heading: 'Venues I work with', text: '' },
  enquiry: {
    heading: 'Let’s collaborate',
    text: 'Tell me about your venue and your email app will open with everything ready to send. I’ll get back to you within a couple of days.',
  },
};

export const defaultContact: ContactContent = {
  header: {
    title: 'Contact',
    lead: 'Questions, collaborations, or just want to say hello? Send me a message or find me on Instagram.',
  },
  topics: ['General question', 'Upcoming events', 'Private party', 'Corporate & teams', 'Venue collaboration', 'Little Paints'],
};
