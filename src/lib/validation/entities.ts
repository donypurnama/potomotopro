import { z } from 'zod';
import {
  checkbox,
  iconField,
  linkUrl,
  mediaIdField,
  optionalHttpUrl,
  optionalText,
  requiredText,
  slugField,
  sortOrderField,
  statusField,
} from './common';

export const serviceSchema = z.object({
  name: requiredText('Nama layanan', 120),
  slug: slugField,
  shortDescription: optionalText('Deskripsi singkat', 255),
  description: optionalText('Deskripsi detail', 5000),
  coverMediaId: mediaIdField,
  icon: iconField,
  ctaLabel: optionalText('Label tombol', 80),
  ctaUrl: linkUrl,
  status: statusField,
  sortOrder: sortOrderField,
});

export const clientSchema = z.object({
  name: requiredText('Nama perusahaan', 160),
  logoMediaId: mediaIdField,
  websiteUrl: optionalHttpUrl,
  altText: optionalText('Alt text', 255),
  sortOrder: sortOrderField,
  isActive: checkbox,
});

export const coreValueSchema = z.object({
  title: requiredText('Judul', 120),
  description: optionalText('Deskripsi', 255),
  icon: iconField,
  sortOrder: sortOrderField,
  isActive: checkbox,
});

export const statSchema = z.object({
  value: requiredText('Nilai', 80),
  label: requiredText('Label', 160),
  description: optionalText('Deskripsi', 255),
  icon: iconField,
  sortOrder: sortOrderField,
  isActive: checkbox,
});

export const categorySchema = z.object({
  name: requiredText('Nama kategori', 120),
  slug: slugField,
  description: optionalText('Deskripsi', 1000),
  coverMediaId: mediaIdField,
  sortOrder: sortOrderField,
  isActive: checkbox,
});

const isRealDate = (v: string) => {
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};

const categoryRef = z.preprocess(
  (v) => (v === '' || v == null || v === 'none' ? null : Number(v)),
  z.number({ error: 'Kategori tidak valid' }).int().positive().nullable(),
);

export const galleryImageSchema = z.object({
  title: requiredText('Judul', 200),
  caption: optionalText('Caption', 1000),
  altText: optionalText('Alt text', 255),
  categoryId: categoryRef,
  projectDate: z
    .preprocess((v) => (v == null ? '' : v), z.string().trim())
    .refine(
      (v) => v === '' || (/^\d{4}-\d{2}-\d{2}$/.test(v) && isRealDate(v)),
      'Tanggal tidak valid (gunakan YYYY-MM-DD)',
    ),
  isFeatured: checkbox,
  status: statusField,
  /** Id media baru bila foto diganti; null = pertahankan yang lama. */
  mediaId: mediaIdField,
});

export const uploadOptionsSchema = z.object({
  categoryId: categoryRef,
  status: statusField.catch('draft'),
});

export type ServiceInput = z.output<typeof serviceSchema>;
export type ClientInput = z.output<typeof clientSchema>;
export type CoreValueInput = z.output<typeof coreValueSchema>;
export type StatInput = z.output<typeof statSchema>;
export type CategoryInput = z.output<typeof categorySchema>;
export type GalleryImageInput = z.output<typeof galleryImageSchema>;
