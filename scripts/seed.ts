import { count, sql } from 'drizzle-orm';
import type { MySqlTable } from 'drizzle-orm/mysql-core';
import { closeDb, getDb } from '@/db';
import {
  clients,
  companyStatistics,
  coreValues,
  galleryCategories,
  pages,
  services,
  settings,
} from '@/db/schema';
import { DEFAULT_ABOUT, DEFAULT_HOME, DEFAULT_SETTINGS } from '@/lib/defaults';
import { newAdminSchema } from '@/lib/validation/auth';
import { ensureAdmin } from '@/services/auth.service';

/**
 * Seed idempotent: hanya menambah data yang belum ada, TIDAK menimpa konten yang sudah diedit admin.
 * - tabel dengan kunci unik (slug/key): insert-if-missing
 * - tabel tanpa kunci unik: diisi hanya bila masih kosong
 */
const db = getDb();

async function isEmpty(table: MySqlTable) {
  const [row] = await db.select({ n: count() }).from(table);
  return (row?.n ?? 0) === 0;
}

// --- Admin pertama (dari env) ---
const adminInput = newAdminSchema.safeParse({
  email: process.env.SEED_ADMIN_EMAIL,
  name: process.env.SEED_ADMIN_NAME || 'Administrator',
  password: process.env.SEED_ADMIN_PASSWORD,
});
if (adminInput.success) {
  console.log('Admin:', await ensureAdmin(adminInput.data));
} else {
  console.warn(
    'Admin dilewati (SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD belum valid). Gunakan `npm run admin:create`.',
  );
}

// --- Pages & Settings (nilai default dibagi dengan fallback runtime: src/lib/defaults.ts) ---
await db
  .insert(pages)
  .values([
    { pageKey: 'home', content: DEFAULT_HOME },
    { pageKey: 'about', content: DEFAULT_ABOUT },
  ])
  .onDuplicateKeyUpdate({ set: { pageKey: sql`page_key` } });

await db
  .insert(settings)
  .values(Object.entries(DEFAULT_SETTINGS).map(([settingKey, value]) => ({ settingKey, value })))
  .onDuplicateKeyUpdate({ set: { settingKey: sql`setting_key` } });

// --- Services ---
const serviceRows = [
  [
    'Photography',
    'photography',
    'Event, Corporate, Wedding, Maternity, Portrait & Community.',
    'Camera',
  ],
  [
    'Videography',
    'videography',
    'Event, Corporate, Wedding, Maternity, Portrait & Community.',
    'Video',
  ],
  [
    'Live Streaming',
    'live-streaming',
    'Live Event Streaming, Webinar Production, Multi Camera Production.',
    'Radio',
  ],
  ['Aerial', 'aerial', 'Aerial Photography & Videography.', 'Plane'],
] as const;
await db
  .insert(services)
  .values(
    serviceRows.map(([name, slug, shortDescription, icon], i) => ({
      name,
      slug,
      shortDescription,
      icon,
      status: 'published' as const,
      sortOrder: (i + 1) * 10,
    })),
  )
  .onDuplicateKeyUpdate({ set: { slug: sql`slug` } });

// --- Kategori contoh ---
await db
  .insert(galleryCategories)
  .values(
    [
      ['Corporate', 'corporate'],
      ['Wedding', 'wedding'],
      ['Event', 'event'],
    ].map(([name, slug], i) => ({
      name,
      slug,
      sortOrder: (i + 1) * 10,
    })),
  )
  .onDuplicateKeyUpdate({ set: { slug: sql`slug` } });

// --- Core values ---
if (await isEmpty(coreValues)) {
  await db.insert(coreValues).values(
    [
      ['Professional', 'Maintaining the highest professional standards.', 'BadgeCheck'],
      ['Creative', 'Delivering innovative ideas and creative visual works.', 'Lightbulb'],
      ['Reliable', 'Providing dependable services and results.', 'ShieldCheck'],
      ['Collaborative', 'Building strong partnerships with clients.', 'Handshake'],
      ['High Quality', 'Committed to excellence in every project.', 'Gem'],
    ].map(([title, description, icon], i) => ({
      title,
      description,
      icon,
      sortOrder: (i + 1) * 10,
    })),
  );
}

// --- Statistik ---
if (await isEmpty(companyStatistics)) {
  await db.insert(companyStatistics).values(
    [
      ['25 Years', 'of Experience', 'CalendarDays'],
      ['Hundreds', 'of Projects', 'FolderOpen'],
      ['Trusted by', 'Corporate, Government & Private Clients', 'Users'],
    ].map(([value, label, icon], i) => ({ value, label, icon, sortOrder: (i + 1) * 10 })),
  );
}

// --- Klien: placeholder NONAKTIF (belum ada logo/izin resmi) ---
if (await isEmpty(clients)) {
  await db.insert(clients).values(
    [
      'Pertamina',
      'PLN',
      'Telkom Indonesia',
      'Kementerian Kesehatan RI',
      'Bank Indonesia',
      'Mandiri',
    ].map((name, i) => ({
      name,
      altText: `${name} logo`,
      isActive: false,
      sortOrder: (i + 1) * 10,
    })),
  );
}

console.log('Seed selesai.');
await closeDb();
