import {
  aboutContentSchema,
  homeContentSchema,
  settingsSchemas,
  type SettingKey,
} from '@/lib/validation/content';

/** Satu sumber untuk seed DAN fallback saat data di DB hilang/rusak. */
export const DEFAULT_HOME = homeContentSchema.parse({
  isVisible: true,
  eyebrow: 'Professional Photography & Videography',
  headline: [
    { text: '25 Years of', accent: false },
    { text: 'Capturing Moments,', accent: false },
    { text: 'Creating Stories.', accent: true },
  ],
  description:
    'Your trusted visual production partner for corporate, government, wedding, and creative content.',
  primaryCta: { label: 'Our Services', url: '/#services' },
  secondaryCta: { label: 'Watch Showreel', url: '' },
  heroMediaId: null,
});

export const DEFAULT_ABOUT = aboutContentSchema.parse({
  title: 'POTOMOTOPRO',
  body: 'POTOMOTOPRO is a professional Photography & Videography service provider with 25 years of experience. We specialize in documenting a wide range of events, including corporate events, government functions, weddings, and creative content production.',
  highlightYears: '25 years',
  readMoreLabel: 'Read More',
  readMoreUrl: '/#contact',
  photoMediaId: null,
  vision: {
    title: 'Vision',
    text: 'To become a trusted partner in professional, creative, and high-quality Photography & Videography services.',
  },
  mission: {
    title: 'Mission',
    text: 'To deliver the best visual experiences through creativity, professionalism, advanced technology, and customer satisfaction.',
  },
});

export const DEFAULT_SETTINGS = {
  site: settingsSchemas.site.parse({
    title: 'POTOMOTOPRO | Photography & Videography',
    tagline: 'Photography & Videography',
    metaDescription:
      'POTOMOTOPRO professional photography and videography for corporate, government, wedding, and creative events.',
    logoMediaId: null,
    faviconMediaId: null,
    ogMediaId: null,
  }),
  contact: settingsSchemas.contact.parse({
    address: '',
    phone: '0811 811 28000',
    email: 'hello@potomotopro.co.id',
    websiteUrl: 'https://www.potomotopro.co.id',
    city: 'Jakarta, Indonesia',
    mapsUrl: '',
  }),
  whatsapp: settingsSchemas.whatsapp.parse({
    number: '6281181128000',
    defaultMessage: 'Hello POTOMOTOPRO, I would like to discuss a photography/videography project.',
  }),
  social: settingsSchemas.social.parse({ instagram: '', facebook: '', tiktok: '', youtube: '' }),
  footer: settingsSchemas.footer.parse({ copyright: '© 2026 POTOMOTOPRO. All Rights Reserved.' }),
} satisfies { [K in SettingKey]: unknown };
