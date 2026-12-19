import { access } from 'node:fs/promises';
import path from 'node:path';
import { eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { getDb } from '@/db';
import { galleryCategories, galleryImages, media } from '@/db/schema';
import { UserError } from '@/lib/errors';
import { galleryImageSchema } from '@/lib/validation/entities';
import {
  createGalleryFromMedia,
  deleteGalleryImage,
  getGalleryImage,
  listGalleryAdmin,
  moveGalleryRelative,
  setGalleryStatus,
  toggleGalleryFeatured,
  toggleGalleryStatus,
  updateGalleryImage,
  uploadGalleryPhoto,
} from '@/services/gallery.service';
import { createMediaFromUpload } from '@/services/media.service';
import { loadGalleryCategories, loadGalleryPage } from '@/services/public-gallery.service';
import { makeImage, upload, wipeAll, wipeUploads } from '../helpers';

vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }));

const root = () => path.resolve(process.env.UPLOAD_DIR!);
const exists = (rel: string) =>
  access(path.join(root(), rel)).then(
    () => true,
    () => false,
  );
let n = 0;
async function photo(
  over: { title?: string; categoryId?: number | null; status?: 'draft' | 'published' } = {},
) {
  const ref = await createMediaFromUpload(
    upload(`f${++n}.jpg`, 'image/jpeg', await makeImage(300 + n, 200)),
  );
  return createGalleryFromMedia({
    mediaId: ref.id,
    title: over.title ?? `Foto ${n}`,
    categoryId: over.categoryId ?? null,
    status: over.status ?? 'draft',
  });
}
const cat = async (name: string, isActive = true) => {
  const [r] = await getDb()
    .insert(galleryCategories)
    .values({ name, slug: name.toLowerCase(), isActive, sortOrder: ++n });
  return r.insertId;
};
const form = (o: Record<string, string> = {}) =>
  galleryImageSchema.parse({
    title: 'T',
    caption: '',
    altText: '',
    categoryId: '',
    projectDate: '',
    status: 'draft',
    mediaId: '',
    ...o,
  });
const titles = async (f = {}) => (await listGalleryAdmin(f)).items.map((i) => i.title);

beforeEach(async () => {
  await wipeAll();
  await wipeUploads();
});
afterAll(wipeUploads);

describe('admin gallery', () => {
  it('foto baru di urutan akhir; filter q/kategori/status/tanpa-kategori; pagination', async () => {
    const a = await cat('A');
    const b = await cat('B');
    await photo({ title: 'Pantai Senja', categoryId: a, status: 'published' });
    await photo({ title: 'Gunung Pagi', categoryId: b });
    await photo({ title: 'Kota 100%_malam', categoryId: null, status: 'published' });
    expect(await titles()).toEqual(['Pantai Senja', 'Gunung Pagi', 'Kota 100%_malam']);
    expect(await titles({ q: 'gunung' })).toEqual(['Gunung Pagi']);
    expect(await titles({ q: '100%_' })).toEqual(['Kota 100%_malam']); // wildcard di-escape
    expect(await titles({ q: '%' })).toEqual(['Kota 100%_malam']);
    expect(await titles({ category: a })).toEqual(['Pantai Senja']);
    expect(await titles({ category: 'none' })).toEqual(['Kota 100%_malam']);
    expect(await titles({ status: 'published' })).toEqual(['Pantai Senja', 'Kota 100%_malam']);
    expect(await titles({ status: 'draft', category: b })).toEqual(['Gunung Pagi']);

    const p2 = await listGalleryAdmin({ pageSize: 2, page: 2 });
    expect([p2.total, p2.pages, p2.page, p2.items.length]).toEqual([3, 2, 2, 1]);
    expect((await listGalleryAdmin({ pageSize: 2, page: 99 })).page).toBe(2); // dijepit
    const item = (await listGalleryAdmin()).items[0]!;
    expect(item.categoryName).toBe('A');
    expect(item.width).toBeGreaterThan(300);
    expect(item.height).toBe(200);
    expect(item.fileSize).toBeGreaterThan(0);
    expect(item.thumbUrl).toMatch(/^\/uploads\/.+-thumb\.webp$/);
  });

  it('upload gagal tidak meninggalkan media/entri; kategori salah ditolak dan media dibersihkan', async () => {
    const ok = await uploadGalleryPhoto(
      upload('Pesta_Ulang-Tahun.png', 'image/png', await makeImage(400, 300, 'png')),
      { categoryId: null, status: 'draft' },
    );
    expect(ok.title).toBe('Pesta Ulang Tahun');
    await expect(
      uploadGalleryPhoto(upload('x.jpg', 'image/jpeg', await makeImage(50, 50)), {
        categoryId: 9999,
        status: 'draft',
      }),
    ).rejects.toBeInstanceOf(UserError);
    expect(await getDb().select().from(media)).toHaveLength(1);
    expect(await getDb().select().from(galleryImages)).toHaveLength(1);
  });

  it('status: publishedAt diisi sekali, dikosongkan saat draft; bulk; toggle & featured', async () => {
    const id = await photo();
    expect((await getGalleryImage(id))!.image.publishedAt).toBeNull();
    await toggleGalleryStatus(id);
    const first = (await getGalleryImage(id))!.image.publishedAt;
    expect(first).toBeInstanceOf(Date);
    await setGalleryStatus([id], 'published'); // sudah published: tanggal pertama dipertahankan
    expect((await getGalleryImage(id))!.image.publishedAt!.getTime()).toBe(first!.getTime());
    await setGalleryStatus([id], 'draft');
    expect((await getGalleryImage(id))!.image.publishedAt).toBeNull();

    const [x, y] = [await photo(), await photo()];
    expect(await setGalleryStatus([x, y, x], 'published')).toBe(2);
    expect(await setGalleryStatus([], 'published')).toBe(0);
    expect((await listGalleryAdmin({ status: 'published' })).total).toBe(2);
    await toggleGalleryFeatured(x);
    expect((await getGalleryImage(x))!.image.isFeatured).toBe(true);
    await toggleGalleryFeatured(x);
    expect((await getGalleryImage(x))!.image.isFeatured).toBe(false);
    await expect(toggleGalleryStatus(99999)).rejects.toBeInstanceOf(UserError);
  });

  it('update metadata; ganti foto menghapus media lama; gambar yang sudah dipakai foto lain ditolak', async () => {
    const c = await cat('C');
    const id = await photo({ title: 'Lama' });
    const other = await photo({ title: 'Lain' });
    const old = (await getGalleryImage(id))!.image.mediaId;
    const oldRow = (await getDb().select().from(media).where(eq(media.id, old)))[0]!;

    await updateGalleryImage(
      id,
      form({
        title: 'Baru',
        caption: 'cap',
        altText: 'alt',
        categoryId: String(c),
        projectDate: '2026-05-01',
        isFeatured: 'on',
        status: 'published',
      }),
    );
    const { image } = (await getGalleryImage(id))!;
    expect(image).toMatchObject({
      title: 'Baru',
      caption: 'cap',
      altText: 'alt',
      categoryId: c,
      projectDate: '2026-05-01',
      isFeatured: true,
      status: 'published',
    });

    const fresh = await createMediaFromUpload(
      upload('n.jpg', 'image/jpeg', await makeImage(640, 480)),
    );
    await updateGalleryImage(id, form({ mediaId: String(fresh.id), status: 'published' }));
    expect((await getGalleryImage(id))!.image.mediaId).toBe(fresh.id);
    expect(await getDb().select().from(media).where(eq(media.id, old))).toHaveLength(0);
    expect(await exists(oldRow.thumbnailPath)).toBe(false);

    const otherMedia = (await getGalleryImage(other))!.image.mediaId;
    await expect(updateGalleryImage(id, form({ mediaId: String(otherMedia) }))).rejects.toThrow(
      /sudah dipakai foto lain/,
    );
    await expect(updateGalleryImage(id, form({ categoryId: '9999' }))).rejects.toThrow(
      /Kategori tidak ditemukan/,
    );
    await expect(updateGalleryImage(99999, form())).rejects.toBeInstanceOf(UserError);
  });

  it('hapus foto menghapus entri, media, dan semua file', async () => {
    const id = await photo();
    const m = (await getDb().select().from(media))[0]!;
    await deleteGalleryImage(id);
    expect(await getDb().select().from(galleryImages)).toHaveLength(0);
    expect(await getDb().select().from(media)).toHaveLength(0);
    for (const p of [m.thumbnailPath, m.optimizedPath, m.originalPath!])
      expect(await exists(p)).toBe(false);
    await deleteGalleryImage(id); // idempotent
  });

  it('moveGalleryRelative: drag maju/mundur tersimpan, urutan dinormalkan, tersaring tetap benar', async () => {
    const ids = [
      await photo({ title: 'A' }),
      await photo({ title: 'B' }),
      await photo({ title: 'C' }),
      await photo({ title: 'D' }),
    ];
    await moveGalleryRelative(ids[3]!, ids[0]!, 'before');
    expect(await titles()).toEqual(['D', 'A', 'B', 'C']);
    await moveGalleryRelative(ids[3]!, ids[2]!, 'after');
    expect(await titles()).toEqual(['A', 'B', 'C', 'D']);
    // urutan tersimpan berkelipatan 10 tanpa duplikat
    const sorts = (await getDb().select({ s: galleryImages.sortOrder }).from(galleryImages))
      .map((r) => r.s)
      .sort((a, b) => a - b);
    expect(sorts).toEqual([10, 20, 30, 40]);
    await moveGalleryRelative(ids[0]!, ids[0]!, 'after'); // no-op aman
    await moveGalleryRelative(99999, ids[0]!, 'after'); // id asing: no-op aman
    expect(await titles()).toEqual(['A', 'B', 'C', 'D']);
  });
});

describe('galeri publik', () => {
  it('hanya foto published; kategori nonaktif menyembunyikan fotonya; tanpa kategori hanya di "semua"', async () => {
    const on = await cat('Aktif');
    const off = await cat('Mati', false);
    await photo({ title: 'Tampil-1', categoryId: on, status: 'published' });
    await photo({ title: 'Draft', categoryId: on, status: 'draft' });
    await photo({ title: 'Kategori-Mati', categoryId: off, status: 'published' });
    await photo({ title: 'Tanpa-Kategori', categoryId: null, status: 'published' });

    const all = await loadGalleryPage({});
    expect(all.items.map((i) => i.title)).toEqual(['Tampil-1', 'Tanpa-Kategori']);
    expect(all.total).toBe(2);
    expect(all.hasMore).toBe(false);
    expect((await loadGalleryPage({ categorySlug: 'aktif' })).items.map((i) => i.title)).toEqual([
      'Tampil-1',
    ]);
    expect((await loadGalleryPage({ categorySlug: 'mati' })).items).toEqual([]);
    expect((await loadGalleryPage({ categorySlug: 'tidak-ada' })).total).toBe(0);
    expect(all.items[0]).toMatchObject({
      alt: 'Tampil-1',
      categorySlug: 'aktif',
      categoryName: 'Aktif',
    });
    expect(all.items[0]!.optimizedUrl).toMatch(/-opt\.webp$/);
  });

  it('pagination (offset/limit/hasMore) dan urutan mengikuti sort_order', async () => {
    for (let i = 1; i <= 5; i++) await photo({ title: `P${i}`, status: 'published' });
    const p1 = await loadGalleryPage({ limit: 2, offset: 0 });
    expect(p1.items.map((i) => i.title)).toEqual(['P1', 'P2']);
    expect([p1.total, p1.hasMore]).toEqual([5, true]);
    const p3 = await loadGalleryPage({ limit: 2, offset: 4 });
    expect(p3.items.map((i) => i.title)).toEqual(['P5']);
    expect(p3.hasMore).toBe(false);
    expect((await loadGalleryPage({ limit: 2, offset: 100 })).items).toEqual([]);
  });

  it('alt text kosong memakai judul; kategori publik hanya yang aktif dan punya foto published', async () => {
    const a = await cat('Isi');
    const empty = await cat('Kosong');
    const draftOnly = await cat('HanyaDraft');
    const idA = await photo({ title: 'Judul A', categoryId: a, status: 'published' });
    await photo({ categoryId: draftOnly, status: 'draft' });
    await updateGalleryImage(
      idA,
      form({
        title: 'Judul A',
        altText: 'Deskripsi alt',
        categoryId: String(a),
        status: 'published',
      }),
    );
    expect((await loadGalleryPage({})).items[0]!.alt).toBe('Deskripsi alt');
    const cats = await loadGalleryCategories();
    expect(cats.map((c) => [c.slug, c.count])).toEqual([['isi', 1]]);
    expect(empty).toBeGreaterThan(0);
  });
});
