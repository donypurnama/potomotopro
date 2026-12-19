import { eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { getDb } from '@/db';
import {
  auditLogs,
  galleryCategories,
  galleryImages,
  media,
  pages,
  services,
  settings,
} from '@/db/schema';
import { DEFAULT_ABOUT, DEFAULT_HOME, DEFAULT_SETTINGS } from '@/lib/defaults';
import { UserError } from '@/lib/errors';
import {
  serviceSchema,
  clientSchema,
  categorySchema,
  coreValueSchema,
  statSchema,
} from '@/lib/validation/entities';
import { homeContentSchema } from '@/lib/validation/content';
import {
  createCategory,
  deleteCategory,
  listCategories,
  toggleCategoryActive,
  moveCategory,
} from '@/services/category.service';
import {
  createClient,
  deleteClient,
  listClients,
  toggleClientActive,
} from '@/services/client.service';
import {
  createCoreValue,
  createStat,
  getAboutContent,
  getHomeContent,
  listCoreValues,
  listStats,
  moveCoreValue,
  savePage,
} from '@/services/content.service';
import { getDashboardCounts } from '@/services/dashboard.service';
import { createMediaFromUpload } from '@/services/media.service';
import {
  createService,
  deleteService,
  getService,
  listServices,
  moveService,
  toggleServiceStatus,
  updateService,
} from '@/services/service.service';
import { getAllSettings, saveAllSettings } from '@/services/settings.service';
import { makeImage, upload, wipeAll, wipeUploads } from '../helpers';

const svc = (over: Record<string, unknown> = {}) =>
  serviceSchema.parse({
    name: 'Photography',
    slug: '',
    shortDescription: '',
    description: '',
    coverMediaId: '',
    icon: '',
    ctaLabel: '',
    ctaUrl: '',
    status: 'published',
    sortOrder: '',
    ...over,
  });
const cat = (over: Record<string, unknown> = {}) =>
  categorySchema.parse({
    name: 'Wedding',
    slug: '',
    description: '',
    coverMediaId: '',
    sortOrder: '',
    isActive: 'on',
    ...over,
  });
const img = async () =>
  createMediaFromUpload(upload('a.jpg', 'image/jpeg', await makeImage(200, 200)));
const rejects = async (p: Promise<unknown>, msg: RegExp) => {
  const err = await p.then(
    () => null,
    (e) => e,
  );
  expect(err).toBeInstanceOf(UserError);
  expect((err as Error).message).toMatch(msg);
  return err as UserError;
};

beforeEach(async () => {
  await wipeAll();
  await wipeUploads();
});
afterAll(wipeUploads);

describe('validasi form', () => {
  it('menormalkan checkbox, angka, dan media id dari FormData', () => {
    const c = clientSchema.parse({
      name: ' PT A ',
      logoMediaId: '',
      websiteUrl: '',
      altText: '',
      sortOrder: '30',
    });
    expect(c).toMatchObject({ name: 'PT A', logoMediaId: null, isActive: false, sortOrder: 30 });
    expect(
      clientSchema.parse({
        name: 'x',
        logoMediaId: '5',
        websiteUrl: '',
        altText: '',
        sortOrder: '',
        isActive: 'on',
      }),
    ).toMatchObject({ logoMediaId: 5, isActive: true, sortOrder: 0 });
  });
  it('menolak URL berbahaya, slug/ikon tidak valid, dan field wajib kosong', () => {
    expect(clientSchema.safeParse({ name: 'x', websiteUrl: 'javascript:alert(1)' }).success).toBe(
      false,
    );
    expect(serviceSchema.safeParse({ ...svc(), ctaUrl: '//evil.com' }).success).toBe(false);
    expect(serviceSchema.safeParse({ ...svc(), ctaUrl: 'data:text/html,x' }).success).toBe(false);
    expect(serviceSchema.safeParse({ ...svc(), ctaUrl: '/#contact' }).success).toBe(true);
    expect(serviceSchema.safeParse({ ...svc(), ctaUrl: 'https://wa.me/62' }).success).toBe(true);
    expect(serviceSchema.safeParse({ ...svc(), slug: 'Bad Slug!' }).success).toBe(false);
    expect(serviceSchema.safeParse({ ...svc(), icon: 'Hacker' }).success).toBe(false);
    expect(serviceSchema.safeParse({ ...svc(), name: '   ' }).success).toBe(false);
    expect(coreValueSchema.safeParse({ title: '' }).success).toBe(false);
    expect(statSchema.safeParse({ value: '1', label: '' }).success).toBe(false);
  });
  it('baris headline kosong dibuang dan accent berasal dari checkbox', () => {
    const parsed = homeContentSchema.parse({
      ...DEFAULT_HOME,
      headline: [{ text: 'A', accent: 'on' }, { text: '  ' }, { text: 'B' }],
    });
    expect(parsed.headline).toEqual([
      { text: 'A', accent: true },
      { text: 'B', accent: false },
    ]);
    expect(homeContentSchema.safeParse({ ...DEFAULT_HOME, headline: [{ text: '' }] }).success).toBe(
      false,
    );
  });
});

describe('services', () => {
  it('slug otomatis unik, slug manual bentrok ditolak, edit mempertahankan slug', async () => {
    const a = await createService(svc());
    const b = await createService(svc());
    expect((await getService(a))!.slug).toBe('photography');
    expect((await getService(b))!.slug).toBe('photography-2');
    const err = await rejects(createService(svc({ slug: 'photography' })), /Slug sudah dipakai/);
    expect(err.field).toBe('slug');
    await updateService(a, svc({ name: 'Foto Baru' }));
    expect((await getService(a))!.slug).toBe('photography'); // tidak berubah
    await updateService(a, svc({ slug: 'photography' })); // slug milik sendiri boleh
    await rejects(updateService(a, svc({ slug: 'photography-2' })), /Slug sudah dipakai/);
  });

  it('item baru ditaruh di akhir, naik/turun menukar posisi, toggle status', async () => {
    const a = await createService(svc({ name: 'A' }));
    const b = await createService(svc({ name: 'B' }));
    const c = await createService(svc({ name: 'C' }));
    expect((await listServices()).map((s) => s.name)).toEqual(['A', 'B', 'C']);
    await moveService(c, 'up');
    expect((await listServices()).map((s) => s.name)).toEqual(['A', 'C', 'B']);
    await moveService(a, 'up'); // sudah paling atas: tidak berubah
    await moveService(b, 'down'); // sudah paling bawah: tidak berubah
    expect((await listServices()).map((s) => s.name)).toEqual(['A', 'C', 'B']);
    await toggleServiceStatus(a);
    expect((await getService(a))!.status).toBe('draft');
    await toggleServiceStatus(a);
    expect((await getService(a))!.status).toBe('published');
  });

  it('urutan duplikat tetap bisa digeser (dinormalkan)', async () => {
    await getDb()
      .insert(services)
      .values([
        { name: 'X', slug: 'x', sortOrder: 5 },
        { name: 'Y', slug: 'y', sortOrder: 5 },
        { name: 'Z', slug: 'z', sortOrder: 5 },
      ]);
    const [x, y] = await listServices();
    await moveService(y!.id, 'up');
    expect((await listServices())[0]!.id).toBe(y!.id);
    expect(x).toBeDefined();
  });

  it('mengganti/menghapus cover membersihkan media lama; media tak ada ditolak', async () => {
    const m1 = await img();
    const m2 = await img();
    const id = await createService(svc({ coverMediaId: String(m1.id) }));
    await updateService(id, svc({ coverMediaId: String(m2.id) }));
    expect((await getDb().select().from(media)).map((m) => m.id)).toEqual([m2.id]); // m1 terhapus
    await deleteService(id);
    expect(await getDb().select().from(media)).toHaveLength(0);
    await rejects(createService(svc({ coverMediaId: '99999' })), /tidak ditemukan/);
  });

  it('delete dicatat di audit log dengan pelakunya', async () => {
    const id = await createService(svc());
    await deleteService(id, undefined);
    const logs = await getDb()
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.action, 'service_delete'));
    expect(logs).toHaveLength(1);
    expect(logs[0]!.meta).toMatchObject({ name: 'Photography' });
  });
});

describe('clients, values, stats', () => {
  it('klien: alt text otomatis, toggle aktif, hapus', async () => {
    const id = await createClient(clientSchema.parse({ name: 'PT Maju', isActive: 'on' }));
    expect((await listClients())[0]).toMatchObject({ altText: 'PT Maju logo', isActive: true });
    await toggleClientActive(id);
    expect((await listClients())[0]!.isActive).toBe(false);
    await deleteClient(id);
    expect(await listClients()).toHaveLength(0);
  });
  it('core value & statistik: create dan urutan', async () => {
    await createCoreValue(coreValueSchema.parse({ title: 'A', isActive: 'on' }));
    await createCoreValue(coreValueSchema.parse({ title: 'B', isActive: 'on' }));
    const [a] = await listCoreValues();
    await moveCoreValue(a!.id, 'down');
    expect((await listCoreValues()).map((v) => v.title)).toEqual(['B', 'A']);
    await createStat(
      statSchema.parse({ value: '25 Years', label: 'of Experience', isActive: 'on' }),
    );
    expect((await listStats())[0]).toMatchObject({ value: '25 Years', description: null });
  });
});

describe('kategori', () => {
  it('daftar menyertakan jumlah foto; slug unik', async () => {
    const a = await createCategory(cat());
    await createCategory(cat());
    const m = await img();
    await getDb().insert(galleryImages).values({ mediaId: m.id, categoryId: a, title: 'F' });
    const list = await listCategories();
    expect(list.map((c) => [c.slug, c.imageCount])).toEqual([
      ['wedding', 1],
      ['wedding-2', 0],
    ]);
  });

  it('hapus kategori berisi foto: wajib pilih tujuan, foto TIDAK ikut terhapus', async () => {
    const a = await createCategory(cat({ name: 'A' }));
    const b = await createCategory(cat({ name: 'B' }));
    const m = await img();
    await getDb().insert(galleryImages).values({ mediaId: m.id, categoryId: a, title: 'F' });

    const err = await rejects(deleteCategory(a, null), /berisi 1 foto/);
    expect(err.code).toBe('category-needs-target');
    await rejects(deleteCategory(a, a), /tidak boleh sama/);
    await rejects(deleteCategory(a, 99999), /tidak ditemukan/);
    expect(await listCategories()).toHaveLength(2);

    await deleteCategory(a, b);
    const [photo] = await getDb().select().from(galleryImages);
    expect(photo!.categoryId).toBe(b);
    expect((await listCategories()).map((c) => c.id)).toEqual([b]);
  });

  it("hapus dengan tujuan 'none' membuat foto tanpa kategori; kategori kosong langsung terhapus", async () => {
    const a = await createCategory(cat({ name: 'A' }));
    const empty = await createCategory(cat({ name: 'Kosong' }));
    const m = await img();
    await getDb().insert(galleryImages).values({ mediaId: m.id, categoryId: a, title: 'F' });
    await deleteCategory(empty, null);
    await deleteCategory(a, 'none');
    expect((await getDb().select().from(galleryImages))[0]!.categoryId).toBeNull();
    expect(await getDb().select().from(galleryCategories)).toHaveLength(0);
  });

  it('toggle aktif dan urutan', async () => {
    const a = await createCategory(cat({ name: 'A' }));
    const b = await createCategory(cat({ name: 'B' }));
    await toggleCategoryActive(a);
    await moveCategory(b, 'up');
    const list = await listCategories();
    expect(list.map((c) => c.name)).toEqual(['B', 'A']);
    expect(list[1]!.isActive).toBe(false);
  });
});

describe('konten halaman & settings', () => {
  it('savePage menyimpan, membaca kembali, dan membersihkan media hero lama', async () => {
    const m1 = await img();
    const m2 = await img();
    await savePage(
      'home',
      homeContentSchema.parse({ ...DEFAULT_HOME, eyebrow: 'Baru', heroMediaId: m1.id }),
    );
    expect((await getHomeContent()).eyebrow).toBe('Baru');
    await savePage('home', homeContentSchema.parse({ ...DEFAULT_HOME, heroMediaId: m2.id }));
    expect((await getDb().select().from(media)).map((m) => m.id)).toEqual([m2.id]);
    await rejects(
      savePage('home', homeContentSchema.parse({ ...DEFAULT_HOME, heroMediaId: 12345 })),
      /tidak ditemukan/,
    );
    expect((await getHomeContent()).heroMediaId).toBe(m2.id); // gagal = tidak berubah
    expect(await getAboutContent()).toEqual(DEFAULT_ABOUT);
    expect(await getDb().select().from(pages)).toHaveLength(1);
  });

  it('media yang dipakai halaman lain tidak ikut terhapus saat diganti di satu tempat', async () => {
    const m = await img();
    await savePage('home', homeContentSchema.parse({ ...DEFAULT_HOME, heroMediaId: m.id }));
    await savePage('about', { ...DEFAULT_ABOUT, photoMediaId: m.id });
    await savePage('home', homeContentSchema.parse({ ...DEFAULT_HOME, heroMediaId: null }));
    expect(await getDb().select().from(media)).toHaveLength(1); // masih dipakai About
  });

  it('saveAllSettings menyimpan 5 kelompok dan mencatat audit', async () => {
    const current = await getAllSettings();
    expect(current.whatsapp.number).toBe(DEFAULT_SETTINGS.whatsapp.number);
    await saveAllSettings(
      { ...current, contact: { ...current.contact, email: 'x@y.id' } },
      undefined,
    );
    expect((await getAllSettings()).contact.email).toBe('x@y.id');
    expect(await getDb().select().from(settings)).toHaveLength(5);
    const logs = await getDb()
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.action, 'settings_update'));
    expect(logs).toHaveLength(1);
  });
});

describe('dashboard', () => {
  it('menghitung foto published/draft, kategori, layanan, klien', async () => {
    const a = await createCategory(cat());
    await createService(svc());
    await createClient(clientSchema.parse({ name: 'K' }));
    const [m1, m2, m3] = [await img(), await img(), await img()];
    await getDb()
      .insert(galleryImages)
      .values([
        { mediaId: m1.id, categoryId: a, title: '1', status: 'published' },
        { mediaId: m2.id, categoryId: a, title: '2', status: 'published' },
        { mediaId: m3.id, categoryId: null, title: '3', status: 'draft' },
      ]);
    expect(await getDashboardCounts()).toEqual({
      photosTotal: 3,
      photosPublished: 2,
      photosDraft: 1,
      categories: 1,
      services: 1,
      clients: 1,
    });
  });
});
