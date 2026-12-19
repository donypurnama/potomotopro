import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getDb } from '@/db';
import {
  clients,
  companyStatistics,
  coreValues,
  media,
  pages,
  services,
  settings,
} from '@/db/schema';
import { DEFAULT_ABOUT, DEFAULT_HOME, DEFAULT_SETTINGS } from '@/lib/defaults';
import { loadHomeData, loadSiteSettings } from '@/services/public.service';

// unstable_cache butuh konteks request Next; yang diuji di sini adalah loader (fungsi yang dibungkus cache).
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }));

async function wipe() {
  const db = getDb();
  await db.delete(services);
  await db.delete(clients);
  await db.delete(coreValues);
  await db.delete(companyStatistics);
  await db.delete(pages);
  await db.delete(settings);
  await db.delete(media);
}

beforeEach(wipe);

describe('loadHomeData', () => {
  it('hanya mengembalikan services published dan item aktif, terurut sort_order', async () => {
    const db = getDb();
    await db.insert(services).values([
      { name: 'B', slug: 'b', status: 'published', sortOrder: 20 },
      { name: 'A', slug: 'a', status: 'published', sortOrder: 10 },
      { name: 'Draft', slug: 'draft', status: 'draft', sortOrder: 1 },
    ]);
    await db.insert(coreValues).values([
      { title: 'On', isActive: true, sortOrder: 2 },
      { title: 'Off', isActive: false, sortOrder: 1 },
    ]);
    await db.insert(companyStatistics).values([
      { value: '1', label: 'x', isActive: false },
      { value: '2', label: 'y', isActive: true },
    ]);
    await db.insert(clients).values([
      { name: 'Aktif', isActive: true },
      { name: 'Nonaktif', isActive: false },
    ]);

    const data = await loadHomeData();
    expect(data.services.map((s) => s.slug)).toEqual(['a', 'b']);
    expect(data.values.map((v) => v.title)).toEqual(['On']);
    expect(data.stats.map((s) => s.value)).toEqual(['2']);
    expect(data.clients.map((c) => c.name)).toEqual(['Aktif']);
  });

  it('memakai default saat tabel pages/settings kosong atau JSON tidak valid', async () => {
    const quiet = vi.spyOn(console, 'log').mockImplementation(() => {}); // logger.warn -> stdout (JSON)
    let data = await loadHomeData();
    expect(data.home.headline).toEqual(DEFAULT_HOME.headline);
    expect(data.about.title).toBe(DEFAULT_ABOUT.title);
    expect(data.site.whatsapp.number).toBe(DEFAULT_SETTINGS.whatsapp.number);

    await getDb()
      .insert(pages)
      .values({ pageKey: 'home', content: { rusak: true } });
    await getDb()
      .insert(settings)
      .values({ settingKey: 'whatsapp', value: { number: 'abc' } });
    data = await loadHomeData();
    expect(data.home.headline).toEqual(DEFAULT_HOME.headline);
    expect(data.site.whatsapp.number).toBe(DEFAULT_SETTINGS.whatsapp.number);
    const lines = quiet.mock.calls.map((c) => String(c[0]));
    expect(
      lines.some((l) => l.includes('content_invalid_using_default') && l.includes('pages.home')),
    ).toBe(true);
    expect(lines.some((l) => l.includes('settings.whatsapp'))).toBe(true);
    quiet.mockRestore();
  });

  it('membaca konten dari DB (bukan hardcode) dan menerjemahkan media id ke URL', async () => {
    const db = getDb();
    const [res] = await db.insert(media).values({
      thumbnailPath: '2026/12/x-thumb.webp',
      optimizedPath: '2026/12/x-opt.webp',
      mimeType: 'image/jpeg',
      fileSize: 1000,
      width: 1920,
      height: 1080,
    });
    const mediaId = res.insertId;
    await db.insert(pages).values({
      pageKey: 'home',
      content: { ...DEFAULT_HOME, eyebrow: 'Dari Database', heroMediaId: mediaId },
    });
    await db.insert(settings).values({
      settingKey: 'contact',
      value: { ...DEFAULT_SETTINGS.contact, email: 'baru@contoh.id' },
    });

    const data = await loadHomeData();
    expect(data.home.eyebrow).toBe('Dari Database');
    expect(data.site.contact.email).toBe('baru@contoh.id');
    expect(data.media[mediaId]).toMatchObject({
      thumbUrl: '/uploads/2026/12/x-thumb.webp',
      optimizedUrl: '/uploads/2026/12/x-opt.webp',
      width: 1920,
    });
  });
});

describe('loadSiteSettings', () => {
  it('mengabaikan media id yang tidak ada', async () => {
    await getDb()
      .insert(settings)
      .values({
        settingKey: 'site',
        value: { ...DEFAULT_SETTINGS.site, logoMediaId: 999999 },
      });
    const s = await loadSiteSettings();
    expect(s.site.logoMediaId).toBe(999999);
    expect(s.media[999999]).toBeUndefined();
  });
});
