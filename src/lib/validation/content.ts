import { z } from 'zod';
import {
  checkbox,
  linkUrl,
  mediaIdField,
  optionalEmail,
  optionalHttpUrl,
  optionalText,
  requiredText,
} from './common';

const headlineLine = z.object({ text: requiredText('Teks', 120), accent: checkbox });

// Baris kosong dibuang (form menyediakan beberapa baris tetap).
const lines = (max: number) =>
  z.preprocess(
    (v) =>
      Array.isArray(v) ? v.filter((l) => typeof l?.text === 'string' && l.text.trim() !== '') : v,
    z.array(headlineLine).min(1, 'Isi minimal satu baris').max(max),
  );

export const DEFAULT_CTA = {
  heading: [
    { text: 'Let’s Create', accent: false },
    { text: 'Something', accent: false },
    { text: 'Amazing.', accent: true },
  ],
  description:
    'Have a project in mind? Let’s discuss your photography and videography needs with our professional team.',
  buttonLabel: 'Contact Us Now',
};

export const DEFAULT_SERVICES_SUBTITLE =
  'Comprehensive visual production services to meet your needs.';

const cta = z.object({ label: optionalText('Label', 60), url: linkUrl });

export const homeContentSchema = z.object({
  isVisible: checkbox,
  eyebrow: optionalText('Eyebrow', 160),
  headline: lines(5),
  description: optionalText('Deskripsi', 400),
  primaryCta: cta,
  secondaryCta: cta,
  heroMediaId: mediaIdField,
  // Field di bawah memakai default agar baris `pages` lama (Phase 1) tetap valid.
  servicesSubtitle: optionalText('Subjudul', 200).default(DEFAULT_SERVICES_SUBTITLE),
  cta: z
    .object({
      heading: lines(4),
      description: optionalText('Deskripsi', 300),
      buttonLabel: requiredText('Label tombol', 60),
    })
    .default(DEFAULT_CTA),
});

export const aboutContentSchema = z.object({
  title: requiredText('Judul', 120),
  body: optionalText('Deskripsi', 2000),
  highlightYears: optionalText('Highlight', 40),
  readMoreLabel: optionalText('Label', 60),
  readMoreUrl: linkUrl,
  photoMediaId: mediaIdField,
  vision: z.object({ title: requiredText('Judul', 60), text: optionalText('Teks', 500) }),
  mission: z.object({ title: requiredText('Judul', 60), text: optionalText('Teks', 500) }),
});

export const settingsSchemas = {
  site: z.object({
    title: requiredText('Judul situs', 160),
    tagline: optionalText('Tagline', 200),
    metaDescription: optionalText('Meta description', 320),
    logoMediaId: mediaIdField,
    faviconMediaId: mediaIdField,
    ogMediaId: mediaIdField,
  }),
  contact: z.object({
    address: optionalText('Alamat', 400),
    phone: optionalText('Telepon', 40),
    email: optionalEmail,
    websiteUrl: optionalHttpUrl,
    city: optionalText('Kota', 120),
    mapsUrl: optionalHttpUrl,
  }),
  whatsapp: z.object({
    number: z
      .string()
      .trim()
      .regex(/^\d{8,15}$/, 'Gunakan format internasional tanpa + atau spasi (mis. 6281181128000)'),
    defaultMessage: optionalText('Pesan', 300),
  }),
  social: z.object({
    instagram: optionalHttpUrl,
    facebook: optionalHttpUrl,
    tiktok: optionalHttpUrl,
    youtube: optionalHttpUrl,
  }),
  footer: z.object({ copyright: optionalText('Copyright', 200) }),
} as const;

export type HomeContent = z.infer<typeof homeContentSchema>;
export type AboutContent = z.infer<typeof aboutContentSchema>;
export type SettingKey = keyof typeof settingsSchemas;
