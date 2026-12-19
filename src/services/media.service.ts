import { randomUUID } from 'node:crypto';
import { desc, eq, inArray } from 'drizzle-orm';
import { getDb } from '@/db';
import {
  clients,
  galleryCategories,
  galleryImages,
  media,
  pages,
  services,
  settings,
} from '@/db/schema';
import { getEnv } from '@/lib/env';
import { UserError } from '@/lib/errors';
import { processImage } from '@/lib/image/process';
import { validateImageUpload, type UploadInput } from '@/lib/image/validate';
import { mediaUrl } from '@/lib/media-url';
import { logger } from '@/lib/logger';
import { getStorage } from '@/lib/storage';
import { logAudit } from './audit.service';

export type MediaRef = {
  id: number;
  thumbUrl: string;
  optimizedUrl: string;
  width: number;
  height: number;
};

/** Plain object (bukan Map) agar aman untuk di-cache/serialisasi. */
export type MediaMap = Record<number, MediaRef>;

function toRef(m: typeof media.$inferSelect): MediaRef {
  return {
    id: m.id,
    thumbUrl: mediaUrl(m.thumbnailPath),
    optimizedUrl: mediaUrl(m.optimizedPath),
    width: m.width,
    height: m.height,
  };
}

export async function getMediaMap(ids: Array<number | null | undefined>): Promise<MediaMap> {
  const unique = [...new Set(ids.filter((id): id is number => typeof id === 'number'))];
  if (unique.length === 0) return {};
  const rows = await getDb().select().from(media).where(inArray(media.id, unique));
  return Object.fromEntries(rows.map((m) => [m.id, toRef(m)]));
}

/** Pastikan semua id media ada (cegah rujukan ke media yang tidak ada). */
export async function assertMediaExist(
  ids: Array<number | null | undefined>,
  field = 'media',
): Promise<void> {
  const wanted = [...new Set(ids.filter((id): id is number => typeof id === 'number'))];
  if (wanted.length === 0) return;
  const found = await getMediaMap(wanted);
  if (wanted.some((id) => !found[id]))
    throw new UserError('Gambar tidak ditemukan. Unggah ulang gambarnya.', field);
}

/** Folder: yyyy/mm. Varian publik di root UPLOAD_DIR; file asli di _private/ (tidak pernah disajikan). */
export async function createMediaFromUpload(file: UploadInput, userId?: number): Promise<MediaRef> {
  const env = getEnv();
  const sniffed = validateImageUpload(file, env.MAX_UPLOAD_SIZE_MB * 1024 * 1024);
  const processed = await processImage(file.buffer);

  const now = new Date();
  const dir = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const id = randomUUID();
  const thumbPath = `${dir}/${id}-thumb.webp`;
  const optimizedPath = `${dir}/${id}-opt.webp`;
  const originalPath = env.KEEP_ORIGINALS ? `_private/${dir}/${id}.${sniffed.ext}` : null;

  const storage = getStorage();
  const written: string[] = [];
  try {
    await storage.put(thumbPath, processed.thumb);
    written.push(thumbPath);
    await storage.put(optimizedPath, processed.optimized);
    written.push(optimizedPath);
    if (originalPath) {
      await storage.put(originalPath, file.buffer);
      written.push(originalPath);
    }
    const [res] = await getDb()
      .insert(media)
      .values({
        originalPath,
        thumbnailPath: thumbPath,
        optimizedPath,
        mimeType: sniffed.mime,
        fileSize: file.buffer.length,
        width: processed.width,
        height: processed.height,
        originalName: file.name.slice(0, 255),
      });
    if (userId)
      await logAudit({ action: 'media_upload', userId, entity: 'media', entityId: res.insertId });
    const [row] = await getDb().select().from(media).where(eq(media.id, res.insertId));
    return toRef(row!);
  } catch (err) {
    // Jangan tinggalkan file yatim bila langkah mana pun gagal.
    await Promise.all(written.map((p) => storage.remove(p).catch(() => undefined)));
    throw err;
  }
}

/** Daftar label tempat media dipakai (kosong = tidak dipakai). */
export async function findMediaUsage(id: number): Promise<string[]> {
  const db = getDb();
  const usage: string[] = [];
  const check = async (label: string, rows: Promise<unknown[]>) => {
    if ((await rows).length > 0) usage.push(label);
  };
  await Promise.all([
    check(
      'foto gallery',
      db
        .select({ id: galleryImages.id })
        .from(galleryImages)
        .where(eq(galleryImages.mediaId, id))
        .limit(1),
    ),
    check(
      'cover kategori',
      db
        .select({ id: galleryCategories.id })
        .from(galleryCategories)
        .where(eq(galleryCategories.coverMediaId, id))
        .limit(1),
    ),
    check(
      'cover layanan',
      db.select({ id: services.id }).from(services).where(eq(services.coverMediaId, id)).limit(1),
    ),
    check(
      'logo klien',
      db.select({ id: clients.id }).from(clients).where(eq(clients.logoMediaId, id)).limit(1),
    ),
  ]);

  // Rujukan di dalam JSON (pages/settings): daftar kunci eksplisit, bukan scan seluruh JSON.
  const [pageRows, settingRows] = await Promise.all([
    db.select().from(pages),
    db.select().from(settings),
  ]);
  const pageRefs: Record<string, [string, string]> = {
    home: ['heroMediaId', 'gambar Hero'],
    about: ['photoMediaId', 'foto About'],
  };
  for (const p of pageRows) {
    const ref = pageRefs[p.pageKey];
    if (ref && (p.content as Record<string, unknown>)?.[ref[0]] === id) usage.push(ref[1]);
  }
  const site = settingRows.find((s) => s.settingKey === 'site')?.value as
    Record<string, unknown> | undefined;
  if (site?.logoMediaId === id) usage.push('logo situs');
  if (site?.faviconMediaId === id) usage.push('favicon');
  if (site?.ogMediaId === id) usage.push('gambar Open Graph');
  return usage;
}

async function removeFiles(row: typeof media.$inferSelect, userId?: number) {
  const storage = getStorage();
  const paths = [row.thumbnailPath, row.optimizedPath, row.originalPath].filter(
    (p): p is string => !!p,
  );
  for (const p of paths) {
    try {
      await storage.remove(p);
    } catch (err) {
      // DB sudah konsisten; file yatim dicatat agar bisa direkonsiliasi (scripts/reconcile-uploads).
      logger.error('media_file_delete_failed', err, { path: p, mediaId: row.id });
      await logAudit({
        action: 'media_file_delete_failed',
        userId,
        entity: 'media',
        entityId: row.id,
        meta: { path: p },
      }).catch(() => undefined);
    }
  }
}

/** Hapus media + semua varian. Ditolak bila masih dipakai. */
export async function deleteMedia(id: number, userId?: number): Promise<void> {
  const usage = await findMediaUsage(id);
  if (usage.length > 0) {
    throw new UserError(
      `Gambar masih dipakai sebagai: ${usage.join(', ')}. Ganti terlebih dahulu.`,
      undefined,
      'in-use',
    );
  }
  const [row] = await getDb().select().from(media).where(eq(media.id, id));
  if (!row) return;
  try {
    await getDb().delete(media).where(eq(media.id, id));
  } catch {
    throw new UserError('Gambar masih dipakai dan tidak dapat dihapus.', undefined, 'in-use');
  }
  await removeFiles(row, userId);
  await logAudit({ action: 'media_delete', userId, entity: 'media', entityId: id });
}

/** Bersihkan media lama setelah rujukannya diganti; diam-diam dilewati bila masih dipakai. */
export async function deleteMediaIfUnused(
  id: number | null | undefined,
  userId?: number,
): Promise<void> {
  if (!id) return;
  try {
    if ((await findMediaUsage(id)).length === 0) await deleteMedia(id, userId);
  } catch (err) {
    logger.error('media_cleanup_failed', err, { mediaId: id });
  }
}

/** Media yang tidak dirujuk siapa pun dan lebih tua dari `olderThanMs` (untuk skrip rekonsiliasi). */
export async function listUnreferencedMedia(olderThanMs = 24 * 3600 * 1000): Promise<number[]> {
  const cutoff = new Date(Date.now() - olderThanMs);
  const rows = await getDb()
    .select({ id: media.id, createdAt: media.createdAt })
    .from(media)
    .orderBy(desc(media.id));
  const old = rows.filter((r) => r.createdAt < cutoff);
  const unused: number[] = [];
  for (const r of old) if ((await findMediaUsage(r.id)).length === 0) unused.push(r.id);
  return unused;
}
