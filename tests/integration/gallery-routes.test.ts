import { mkdir, utimes, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { getDb } from '@/db';
import { auditLogs, galleryCategories, galleryImages, media, users } from '@/db/schema';
import { MAX_UPLOADS_PER_WINDOW } from '@/lib/auth/upload-limit';
import { createSessionRecord } from '@/lib/auth/session-store';
import { reconcileUploads, deleteOrphanFiles } from '@/lib/storage/reconcile';
import { ensureAdmin } from '@/services/auth.service';
import { createMediaFromUpload } from '@/services/media.service';
import { makeImage, upload, wipeAll, wipeUploads } from '../helpers';

const cookieJar = { token: undefined as string | undefined };
const revalidateTag = vi.fn();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (n: string) =>
      n === 'ptp_session' && cookieJar.token ? { value: cookieJar.token } : undefined,
  }),
  headers: async () => new Headers(),
}));
vi.mock('next/cache', () => ({
  revalidateTag: (...a: unknown[]) => revalidateTag(...a),
  unstable_cache: (fn: unknown) => fn,
  updateTag: vi.fn(),
}));

import { POST as galleryUpload } from '@/app/api/admin/gallery/upload/route';
import { POST as mediaUpload } from '@/app/api/admin/upload/route';
import { GET as publicGallery } from '@/app/api/gallery/route';

const ORIGIN = 'http://localhost:3000';
async function post(
  handler: (r: Request) => Promise<Response>,
  files: Record<string, string> | null,
  opts: { origin?: string | null; file?: { name: string; type: string; data: Buffer } } = {},
) {
  const fd = new FormData();
  if (opts.file)
    fd.set(
      'file',
      new File([new Uint8Array(opts.file.data)], opts.file.name, { type: opts.file.type }),
    );
  for (const [k, v] of Object.entries(files ?? {})) fd.set(k, v);
  const headers: Record<string, string> = {};
  if (opts.origin !== null) headers.origin = opts.origin ?? ORIGIN;
  return handler(new Request(`${ORIGIN}/api`, { method: 'POST', body: fd, headers }));
}
const jpeg = async (w = 400, h = 300) => ({
  name: 'Foto Uji.jpg',
  type: 'image/jpeg',
  data: await makeImage(w, h),
});

async function login() {
  await ensureAdmin({ email: 'a@b.co', name: 'A', password: 'long-enough-pass-1' });
  const [u] = await getDb().select().from(users);
  cookieJar.token = (await createSessionRecord(u!.id)).token;
  return u!.id;
}

beforeEach(async () => {
  await wipeAll();
  await wipeUploads();
  revalidateTag.mockClear();
  cookieJar.token = undefined;
});
afterAll(wipeUploads);

describe.each([
  ['POST /api/admin/gallery/upload', galleryUpload],
  ['POST /api/admin/upload', mediaUpload],
])('%s: penjagaan', (_name, handler) => {
  it('401 tanpa sesi, 403 Origin asing/hilang, tidak membuat apa pun', async () => {
    const file = await jpeg();
    expect((await post(handler, {}, { file })).status).toBe(401);
    await login();
    expect((await post(handler, {}, { file, origin: 'https://evil.example' })).status).toBe(403);
    expect((await post(handler, {}, { file, origin: null })).status).toBe(403);
    expect(await getDb().select().from(media)).toHaveLength(0);
  });
  it('429 bila melewati batas upload; 400 tanpa file; 422 untuk file palsu', async () => {
    const uid = await login();
    expect((await post(handler, {}, {})).status).toBe(400);
    const fake = await post(
      handler,
      {},
      { file: { name: 'x.jpg', type: 'image/jpeg', data: Buffer.from('<?php ?>') } },
    );
    expect(fake.status).toBe(422);
    expect((await fake.json()).error).toMatch(/bukan gambar/);
    await getDb()
      .insert(auditLogs)
      .values(
        Array.from({ length: MAX_UPLOADS_PER_WINDOW }, () => ({
          action: 'media_upload',
          userId: uid,
        })),
      );
    expect((await post(handler, {}, { file: await jpeg() })).status).toBe(429);
  });
});

describe('gallery upload', () => {
  it('201: membuat media + entri gallery draft, judul dari nama file, invalidasi cache', async () => {
    await login();
    const res = await post(
      galleryUpload,
      { status: 'draft', categoryId: '' },
      { file: await jpeg() },
    );
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body).toMatchObject({ title: 'Foto Uji', width: 400 });
    expect(body.thumbUrl).toMatch(/-thumb\.webp$/);
    const [g] = await getDb().select().from(galleryImages);
    expect(g).toMatchObject({ title: 'Foto Uji', status: 'draft', categoryId: null });
    expect(revalidateTag).toHaveBeenCalledWith('gallery', { expire: 0 });
  });
  it('status published + kategori valid; kategori tak ada -> 422 dan tidak ada media yatim', async () => {
    await login();
    const [c] = await getDb().insert(galleryCategories).values({ name: 'K', slug: 'k' });
    const ok = await post(
      galleryUpload,
      { status: 'published', categoryId: String(c.insertId) },
      { file: await jpeg() },
    );
    expect(ok.status).toBe(201);
    expect((await getDb().select().from(galleryImages))[0]).toMatchObject({
      status: 'published',
      categoryId: c.insertId,
    });

    const bad = await post(
      galleryUpload,
      { status: 'draft', categoryId: '99999' },
      { file: await jpeg(500, 500) },
    );
    expect(bad.status).toBe(422);
    expect(await getDb().select().from(media)).toHaveLength(1);
    expect(await getDb().select().from(galleryImages)).toHaveLength(1);
    expect(
      (await post(galleryUpload, { status: 'draft', categoryId: 'abc' }, { file: await jpeg() }))
        .status,
    ).toBe(422);
  });
});

describe('GET /api/gallery', () => {
  const get = (qs: string) => publicGallery(new Request(`${ORIGIN}/api/gallery${qs}`));
  it('publik tanpa login; hanya published; validasi parameter', async () => {
    await login();
    await post(galleryUpload, { status: 'published', categoryId: '' }, { file: await jpeg() });
    await post(galleryUpload, { status: 'draft', categoryId: '' }, { file: await jpeg(500, 400) });
    cookieJar.token = undefined; // pengunjung
    const res = await get('');
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.total).toBe(1);
    expect(json.items).toHaveLength(1);
    expect(JSON.stringify(json)).not.toMatch(/_private|original|file_size|fileSize/);
    for (const bad of [
      '?offset=-1',
      '?offset=abc',
      '?offset=999999999',
      '?category=BAD%20SLUG',
      "?category=a'b",
    ]) {
      expect((await get(bad)).status, bad).toBe(400);
    }
    expect((await get('?offset=0&category=tidak-ada')).status).toBe(200);
  });
});

describe('reconcileUploads', () => {
  it('melaporkan file yatim, file hilang, dan media tak terpakai; --prune hanya menghapus yang tua', async () => {
    const root = path.resolve(process.env.UPLOAD_DIR!);
    const ref = await createMediaFromUpload(
      upload('a.jpg', 'image/jpeg', await makeImage(100, 100)),
    );
    const [m] = await getDb().select().from(media);

    await mkdir(path.join(root, '2020/01'), { recursive: true });
    await writeFile(path.join(root, '2020/01/yatim-lama.webp'), 'x');
    await writeFile(path.join(root, '2020/01/yatim-baru.webp'), 'x');
    const old = new Date(Date.now() - 3 * 24 * 3600 * 1000);
    await utimes(path.join(root, '2020/01/yatim-lama.webp'), old, old);
    await (await import('node:fs/promises')).rm(path.join(root, m!.thumbnailPath));

    const r = await reconcileUploads(root, 24 * 3600 * 1000);
    expect(r.orphanFiles).toEqual(['2020/01/yatim-lama.webp']); // yang baru dilindungi (mungkin sedang diunggah)
    expect(r.missingFiles).toEqual([{ mediaId: ref.id, path: m!.thumbnailPath }]);
    expect(r.unreferencedMedia).toEqual([]); // media masih baru

    const all = await reconcileUploads(root, 0);
    expect(all.unreferencedMedia).toEqual([ref.id]);

    await deleteOrphanFiles(root, r.orphanFiles);
    expect((await reconcileUploads(root, 24 * 3600 * 1000)).orphanFiles).toEqual([]);
  });
});
