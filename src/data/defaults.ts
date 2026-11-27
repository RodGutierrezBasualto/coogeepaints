// Default wording for every page (Australian English). Saved edits in content/<page>.json override these, field by
// field, so the admin only stores what Tonya changes. Facts come from Tonya's Eventbrite and Instagram pages.
// Anything marked "TO CONFIRM" is a placeholder she should check in the admin.
import type {
  AboutContent, CheersContent, ContactContent, HomeContent, LittlePaintsContent, PrivateEventsContent, Settings,
  TuesdaysContent,
} from './types';

export const defaultSettings: Settings = {
  email: 'coogeepaints@gmail.com',
  instagram: 'https://www.instagram.com/coogeepaints/',
  instagramHandle: '@coogeepaints',
  eventbrite: 'https://www.eventbrite.com.au/o/tonya-pou-121533747475',
  venue: {
    name: 'Cafe Rafaele',
    address: '19 Havelock Avenue, Coogee NSW 2034',
    mapUrl: 'https://maps.google.com/?q=Cafe+Rafaele,+19+Havelock+Avenue,+Coogee+NSW+2034',
  },
  footerNote: 'Paint, sip and connect in the heart of Coogee.',
  seoDescription:
    'Coogee Paints: guided paint and sip classes every Tuesday in Coogee, plus private painting parties for birthdays, hens, team building and Christmas. No experience needed.',
};

export const defaultHome: HomeContent = {
  hero: {
    kicker: 'Paint · Sip · Connect',
    title: 'Paint and sip in the heart of Coogee',
    text: 'Guided step-by-step painting classes for everyone, no experience needed. Grab a drink, meet new people and take home something you made.',
  },
  next: { heading: 'This Tuesday', empty: 'New dates are coming soon. Follow @coogeepaints to hear first.' },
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
      'Each event is a guided paint and sip experience where you’ll create your own artwork step by step while enjoying delicious food, drinks, and great company. I host weekly themed sessions, seasonal events, and private bookings for birthdays, hens parties, team building, and special celebrations.',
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

export const defaultTuesdays: TuesdaysContent = {
  header: {
    title: 'Every Tuesday’s Theme',
    lead: 'A new painting every week, guided step by step at Cafe Rafaele in Coogee. Pick a date, book on Eventbrite and just bring yourself.',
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
  times: { doors: '6:00 pm', painting: '6:30 – 9:00 pm', note: 'Venue open 6:00 – 9:00 pm' },
  pastThemes: {
    heading: 'Past themes',
    text: 'A new painting every week, so you can come back again and again. Here’s what we’ve painted so far.',
  },
  faq: {
    items: [
      { q: 'Do I need painting experience?', a: 'Not at all! Sessions are designed for all skill levels, from complete beginners to experienced painters.' },
      { q: 'What’s included?', a: 'All art materials are provided, and you take your finished artwork home at the end of the session.' },
      { q: 'Can I come on my own?', a: 'Absolutely! Many people come solo. Coogee Paints is a welcoming space to meet new people and enjoy a creative evening.' },
      { q: 'What food and drinks are available?', a: 'Choose the Paint or the Sip & Paint package, or upgrade with a Spanish-inspired grazing board inspired by my Spanish roots: cheeses, cured meats, fresh fruit, crackers, dips and olives. Vegetarian and dietary options are available with advance notice.' },
      { q: 'Can I bring my own food or drinks?', a: 'No BYO, sorry. Drinks are available to buy from the venue, and food can be added when you book.' },
      { q: 'Can I book for a group?', a: 'Yes! Birthdays, team events, hens parties and private group bookings are all welcome. Have a look at Private Events or send me a message.' },
      { q: 'Is the venue accessible?', a: 'Yes, the venue is wheelchair accessible. If you have any accessibility needs, let me know before the event and I’ll do my best to help.' },
      { q: 'What should I bring?', a: 'Just yourself! Everything you need to paint is provided.' },
      { q: 'Can I cancel my booking?', a: 'If you can’t make it, contact me as soon as possible and I’ll do my best to move your booking to another session. (TO CONFIRM: Eventbrite says refunds up to 7 days before; the FAQ says bookings are non-refundable.)' },
      { q: 'Is there an age limit?', a: 'Tuesday sessions are 18+.' },
    ],
  },
};

export const defaultCheers: CheersContent = {
  header: {
    title: 'Cheers!',
    lead: 'Moments from our classes, private parties and collaborations around Coogee. Tag @coogeepaints so we can share yours.',
  },
  collabs: {
    heading: 'Where you’ll find us',
    items: [
      { name: 'Cafe Rafaele', text: 'Our Tuesday home, in the heart of Coogee.', url: 'https://maps.google.com/?q=Cafe+Rafaele,+19+Havelock+Avenue,+Coogee+NSW+2034', image: 'class-6.webp' },
      { name: 'The Pier', text: 'Painting with a view. TO CONFIRM: a line about this collaboration.', url: '', image: 'class-3.webp' },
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
    lead: 'Your own paint and sip party: birthdays, hens, friends’ catch-ups, team building, Christmas parties and more. I bring the paint, the guidance and the good vibes.',
  },
  occasions: {
    items: ['Birthdays', 'Hens parties', 'Friends’ catch-ups', 'Team building', 'Corporate events', 'Christmas parties', 'Celebrations'],
  },
  packages: {
    items: [
      { name: 'Paint Party', price: 'Price on enquiry', guests: 'TO CONFIRM: group size', includes: ['Guided step-by-step painting class', 'All art materials', 'Everyone takes their painting home'] },
      { name: 'Sip & Paint Party', price: 'Price on enquiry', guests: 'TO CONFIRM: group size', includes: ['Everything in the Paint Party', 'A drink for every guest', 'Optional Spanish-inspired grazing boards'] },
      { name: 'Team Building', price: 'Price on enquiry', guests: 'TO CONFIRM: group size', includes: ['A relaxed, creative session for your team', 'A painting theme chosen with you', 'At a venue to suit you (TO CONFIRM)'] },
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

export const defaultContact: ContactContent = {
  header: {
    title: 'Contact',
    lead: 'Questions, collaborations, or just want to say hello? Send me a message or find me on Instagram.',
  },
  topics: ['General question', 'Tuesday classes', 'Private event', 'Collaboration', 'Little Paints'],
};
