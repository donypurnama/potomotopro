import { access, readdir } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { getDb } from '@/db';
import { media, services } from '@/db/schema';
import { UserError } from '@/lib/errors';
import {
  createMediaFromUpload,
  deleteMedia,
  deleteMediaIfUnused,
  findMediaUsage,
  listUnreferencedMedia,
} from '@/services/media.service';
import { getStorage } from '@/lib/storage';
import { makeImage, upload, wipeAll, wipeUploads } from '../helpers';

const root = () => path.resolve(process.env.UPLOAD_DIR!);
const exists = (rel: string) =>
  access(path.join(root(), rel)).then(
    () => true,
    () => false,
  );
const rejects = async (p: Promise<unknown>, msg: RegExp) => {
  const err = await p.then(
    () => null,
    (e) => e,
  );
  expect(err).toBeInstanceOf(UserError);
  expect((err as Error).message).toMatch(msg);
};

beforeEach(async () => {
  await wipeAll();
  await wipeUploads();
});
afterAll(wipeUploads);

describe('createMediaFromUpload', () => {
  it('membuat thumb 480 + optimized 1920 (WebP, rasio terjaga), menyimpan asli di _private', async () => {
    const ref = await createMediaFromUpload(
      upload('Foto Saya.JPG', 'image/jpeg', await makeImage(4000, 3000)),
    );
    expect(ref.width).toBe(1920);
    expect(ref.height).toBe(1440);
    const [row] = await getDb().select().from(media);
    expect(row!.mimeType).toBe('image/jpeg');
    expect(row!.originalPath).toMatch(/^_private\//);
    expect(row!.thumbnailPath).toMatch(/^\d{4}\/\d{2}\/[0-9a-f-]{36}-thumb\.webp$/);
    for (const p of [row!.thumbnailPath, row!.optimizedPath, row!.originalPath!])
      expect(await exists(p)).toBe(true);

    const thumb = await sharp(path.join(root(), row!.thumbnailPath)).metadata();
    expect(thumb.format).toBe('webp');
    expect(Math.max(thumb.width!, thumb.height!)).toBe(480);
    // nama asli tidak dipakai sebagai path
    expect(row!.optimizedPath).not.toMatch(/foto/i);
  });

  it('tidak memperbesar gambar kecil', async () => {
    const ref = await createMediaFromUpload(
      upload('k.png', 'image/png', await makeImage(300, 200, 'png')),
    );
    expect([ref.width, ref.height]).toEqual([300, 200]);
  });

  it('menerapkan orientasi EXIF lalu membuang metadata', async () => {
    const ref = await createMediaFromUpload(
      upload('r.jpg', 'image/jpeg', await makeImage(100, 50, 'jpeg', { orientation: 6 })),
    );
    expect([ref.width, ref.height]).toEqual([50, 100]);
    const [row] = await getDb().select().from(media);
    const meta = await sharp(path.join(root(), row!.optimizedPath)).metadata();
    expect(meta.exif).toBeUndefined();
  });

  it('nama file sama tidak bentrok (path unik)', async () => {
    const img = await makeImage(200, 200);
    const a = await createMediaFromUpload(upload('sama.jpg', 'image/jpeg', img));
    const b = await createMediaFromUpload(upload('sama.jpg', 'image/jpeg', img));
    expect(a.id).not.toBe(b.id);
    expect(a.optimizedUrl).not.toBe(b.optimizedUrl);
  });

  it('menolak: file bukan gambar, ekstensi/isi tidak cocok, format tak didukung, kosong, terlalu besar, rusak', async () => {
    await rejects(
      createMediaFromUpload(upload('x.jpg', 'image/jpeg', Buffer.from('<?php echo 1; ?>'))),
      /bukan gambar/,
    );
    await rejects(
      createMediaFromUpload(upload('x.jpg', 'image/jpeg', await makeImage(50, 50, 'png'))),
      /tidak sesuai/,
    );
    await rejects(
      createMediaFromUpload(upload('x.jpg', 'image/png', await makeImage(50, 50, 'jpeg'))),
      /tidak sesuai/,
    );
    await rejects(
      createMediaFromUpload(upload('x.gif', 'image/gif', Buffer.from('GIF89a......'))),
      /Format tidak didukung/,
    );
    await rejects(
      createMediaFromUpload(upload('x.svg', 'image/svg+xml', Buffer.from('<svg/>'))),
      /Format tidak didukung/,
    );
    await rejects(createMediaFromUpload(upload('x.jpg', 'image/jpeg', Buffer.alloc(0))), /kosong/);
    await rejects(
      createMediaFromUpload(upload('x.jpg', 'image/jpeg', Buffer.alloc(11 * 1024 * 1024, 0xff))),
      /terlalu besar/,
    );
    // header JPEG valid tetapi isi rusak
    const corrupt = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 7)]);
    await rejects(createMediaFromUpload(upload('x.jpg', 'image/jpeg', corrupt)), /rusak/);
    expect(await getDb().select().from(media)).toHaveLength(0);
    expect(await readdir(root()).catch(() => [])).toEqual([]); // tidak ada file yatim
  });
});

describe('hapus media', () => {
  it('menghapus baris DB dan semua varian file', async () => {
    const ref = await createMediaFromUpload(
      upload('a.jpg', 'image/jpeg', await makeImage(800, 600)),
    );
    const [row] = await getDb().select().from(media);
    await deleteMedia(ref.id);
    expect(await getDb().select().from(media)).toHaveLength(0);
    for (const p of [row!.thumbnailPath, row!.optimizedPath, row!.originalPath!])
      expect(await exists(p)).toBe(false);
  });

  it('menolak hapus media yang masih dipakai (FK dan rujukan JSON)', async () => {
    const ref = await createMediaFromUpload(
      upload('a.jpg', 'image/jpeg', await makeImage(800, 600)),
    );
    await getDb().insert(services).values({ name: 'S', slug: 's', coverMediaId: ref.id });
    expect(await findMediaUsage(ref.id)).toEqual(['cover layanan']);
    await rejects(deleteMedia(ref.id), /masih dipakai/);
    await deleteMediaIfUnused(ref.id); // diam-diam dilewati
    expect(await getDb().select().from(media)).toHaveLength(1);
  });

  it('listUnreferencedMedia hanya menampilkan media lama yang tak dirujuk', async () => {
    const a = await createMediaFromUpload(upload('a.jpg', 'image/jpeg', await makeImage(100, 100)));
    expect(await listUnreferencedMedia()).toEqual([]); // masih baru
    expect(await listUnreferencedMedia(0)).toEqual([a.id]);
  });

  it('kegagalan hapus file tidak merusak konsistensi DB (dicatat, tidak melempar)', async () => {
    const ref = await createMediaFromUpload(
      upload('a.jpg', 'image/jpeg', await makeImage(100, 100)),
    );
    const storage = getStorage();
    const orig = storage.remove;
    storage.remove = async () => {
      throw new Error('disk error');
    };
    try {
      await deleteMedia(ref.id);
    } finally {
      storage.remove = orig;
    }
    expect(await getDb().select().from(media)).toHaveLength(0);
  });
});
