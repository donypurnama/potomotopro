import { z } from 'zod';
import { ICON_NAMES, type IconName } from '@/lib/icons';

/** Field opsional yang tidak terkirim (mis. request non-browser) dianggap kosong. */
const blank = <T extends z.ZodType>(schema: T) => z.preprocess((v) => (v == null ? '' : v), schema);

/** Hanya http(s) — menolak javascript:, data:, ftp:, dll. */
export const httpUrl = z.url({
  protocol: /^https?$/,
  error: 'URL harus diawali http:// atau https://',
});

export const optionalHttpUrl = blank(
  z.union([z.literal(''), httpUrl], { error: 'URL harus diawali http:// atau https://' }),
);

/** Tautan: kosong, http(s), path internal ("/x") atau anchor ("#x"); menolak "//host" (protocol-relative). */
export const linkUrl = blank(
  z.union([z.literal(''), httpUrl, z.string().regex(/^(\/(?!\/)|#)[^\s]*$/)], {
    error: 'Gunakan URL http(s), path internal (/halaman), atau anchor (#bagian)',
  }),
);

export const optionalEmail = blank(
  z.union([z.literal(''), z.email('Format email tidak valid')], {
    error: 'Format email tidak valid',
  }),
);

/** Checkbox HTML: 'on' bila dicentang, tidak terkirim bila tidak. Juga menerima boolean asli (data DB). */
export const checkbox = z.preprocess((v) => v === 'on' || v === 'true' || v === true, z.boolean());

/** '' / null -> null; selain itu angka positif. */
export const mediaIdField = z.preprocess(
  (v) => (v === '' || v == null ? null : Number(v)),
  z.number({ error: 'Gambar tidak valid' }).int().positive().nullable(),
);

export const sortOrderField = z.preprocess(
  (v) => (v === '' || v == null ? 0 : Number(v)),
  z.number({ error: 'Urutan harus berupa angka' }).int().min(0).max(100000),
);

export const requiredText = (label: string, max: number) =>
  z.string().trim().min(1, `${label} wajib diisi`).max(max, `${label} maksimal ${max} karakter`);

export const optionalText = (label: string, max: number) =>
  blank(z.string().trim().max(max, `${label} maksimal ${max} karakter`));

export const slugField = blank(
  z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^$|^[a-z0-9]+(-[a-z0-9]+)*$/, 'Slug hanya boleh huruf kecil, angka, dan tanda hubung')
    .max(140),
);

export const iconField = blank(
  z.union([z.literal(''), z.enum(ICON_NAMES as [IconName, ...IconName[]])], {
    error: 'Ikon tidak dikenal',
  }),
);

export const statusField = z.enum(['draft', 'published'], { error: 'Status tidak valid' });
