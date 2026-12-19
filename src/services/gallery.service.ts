import { and, asc, count, eq, inArray, like, sql, type SQL } from 'drizzle-orm';
import { getDb } from '@/db';
import { galleryCategories, galleryImages, media } from '@/db/schema';
import { computeMove, titleFromFilename } from '@/lib/admin/gallery-order';
import { nextSortOrder } from '@/lib/admin/reorder';
import { UserError } from '@/lib/errors';
import { mediaUrl } from '@/lib/media-url';
import type { GalleryImageInput } from '@/lib/validation/entities';
import { logAudit } from './audit.service';
import {
  assertMediaExist,
  createMediaFromUpload,
  deleteMedia,
  deleteMediaIfUnused,
} from './media.service';
import type { UploadInput } from '@/lib/image/validate';

const sortable = { table: galleryImages, id: galleryImages.id, sort: galleryImages.sortOrder };
const nn = (v: string) => (v.trim() === '' ? null : v.trim());

export type AdminGalleryFilters = {
  q?: string;
  /** id kategori, atau 'none' = tanpa kategori */
  category?: number | 'none';
  status?: 'draft' | 'published';
  page?: number;
  pageSize?: number;
};

export type AdminGalleryItem = {
  id: number;
  title: string;
  status: 'draft' | 'published';
  isFeatured: boolean;
  categoryId: number | null;
  categoryName: string | null;
  thumbUrl: string;
  width: number;
  height: number;
  fileSize: number;
  originalName: string | null;
};

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

function adminWhere(f: AdminGalleryFilters): SQL | undefined {
  const conds: SQL[] = [];
  if (f.q?.trim()) conds.push(like(galleryImages.title, `%${escapeLike(f.q.trim())}%`));
  if (f.category === 'none') conds.push(sql`${galleryImages.categoryId} IS NULL`);
  else if (typeof f.category === 'number') conds.push(eq(galleryImages.categoryId, f.category));
  if (f.status) conds.push(eq(galleryImages.status, f.status));
  return conds.length ? and(...conds) : undefined;
}

export async function listGalleryAdmin(f: AdminGalleryFilters = {}) {
  const db = getDb();
  const pageSize = Math.min(Math.max(f.pageSize ?? 24, 1), 100);
  const where = adminWhere(f);
  const [{ n: total }] = await db.select({ n: count() }).from(galleryImages).where(where);
  const pages = Math.max(Math.ceil(total / pageSize), 1);
  const page = Math.min(Math.max(f.page ?? 1, 1), pages);

  const rows = await db
    .select({
      id: galleryImages.id,
      title: galleryImages.title,
      status: galleryImages.status,
      isFeatured: galleryImages.isFeatured,
      categoryId: galleryImages.categoryId,
      categoryName: galleryCategories.name,
      thumbnailPath: media.thumbnailPath,
      width: media.width,
      height: media.height,
      fileSize: media.fileSize,
      originalName: media.originalName,
    })
    .from(galleryImages)
    .innerJoin(media, eq(media.id, galleryImages.mediaId))
    .leftJoin(galleryCategories, eq(galleryCategories.id, galleryImages.categoryId))
    .where(where)
    .orderBy(asc(galleryImages.sortOrder), asc(galleryImages.id))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const items: AdminGalleryItem[] = rows.map(({ thumbnailPath, ...r }) => ({
    ...r,
    thumbUrl: mediaUrl(thumbnailPath),
  }));
  return { items, total, page, pages, pageSize };
}

export async function getGalleryImage(id: number) {
  const [row] = await getDb()
    .select({
      image: galleryImages,
      mediaRow: media,
    })
    .from(galleryImages)
    .innerJoin(media, eq(media.id, galleryImages.mediaId))
    .where(eq(galleryImages.id, id));
  return row ?? null;
}

/** Buat entri gallery dari media yang sudah diproses. Foto baru ditaruh di urutan paling akhir. */
export async function createGalleryFromMedia(
  input: {
    mediaId: number;
    title: string;
    categoryId: number | null;
    status: 'draft' | 'published';
  },
  userId?: number,
): Promise<number> {
  if (input.categoryId !== null) {
    const [cat] = await getDb()
      .select({ id: galleryCategories.id })
      .from(galleryCategories)
      .where(eq(galleryCategories.id, input.categoryId));
    if (!cat) throw new UserError('Kategori tidak ditemukan.', 'categoryId');
  }
  const [res] = await getDb()
    .insert(galleryImages)
    .values({
      mediaId: input.mediaId,
      title: input.title,
      altText: '',
      categoryId: input.categoryId,
      status: input.status,
      publishedAt: input.status === 'published' ? new Date() : null,
      sortOrder: await nextSortOrder(sortable),
    });
  await logAudit({
    action: 'gallery_create',
    userId,
    entity: 'gallery_image',
    entityId: res.insertId,
  });
  return res.insertId;
}

/** Upload satu foto + buat entri gallery; bila langkah kedua gagal, media dibersihkan (tanpa file yatim). */
export async function uploadGalleryPhoto(
  file: UploadInput,
  opts: { categoryId: number | null; status: 'draft' | 'published' },
  userId?: number,
) {
  const ref = await createMediaFromUpload(file, userId);
  try {
    const id = await createGalleryFromMedia(
      {
        mediaId: ref.id,
        title: titleFromFilename(file.name),
        categoryId: opts.categoryId,
        status: opts.status,
      },
      userId,
    );
    return {
      id,
      title: titleFromFilename(file.name),
      thumbUrl: ref.thumbUrl,
      width: ref.width,
      height: ref.height,
    };
  } catch (err) {
    await deleteMedia(ref.id, userId).catch(() => undefined);
    throw err;
  }
}

export async function updateGalleryImage(
  id: number,
  input: GalleryImageInput,
  userId?: number,
): Promise<void> {
  const existing = await getGalleryImage(id);
  if (!existing) throw new UserError('Foto tidak ditemukan.', undefined, 'not-found');
  const { image } = existing;

  if (input.categoryId !== null) {
    const [cat] = await getDb()
      .select({ id: galleryCategories.id })
      .from(galleryCategories)
      .where(eq(galleryCategories.id, input.categoryId));
    if (!cat) throw new UserError('Kategori tidak ditemukan.', 'categoryId');
  }
  // mediaId == null atau sama dengan yang lama = tidak diganti
  const newMediaId = input.mediaId && input.mediaId !== image.mediaId ? input.mediaId : null;
  if (newMediaId) {
    await assertMediaExist([newMediaId], 'mediaId');
    const taken = await getDb()
      .select({ id: galleryImages.id })
      .from(galleryImages)
      .where(eq(galleryImages.mediaId, newMediaId))
      .limit(1);
    if (taken.length) throw new UserError('Gambar itu sudah dipakai foto lain.', 'mediaId');
  }

  const becomesPublished = input.status === 'published' && image.status !== 'published';
  await getDb()
    .update(galleryImages)
    .set({
      title: input.title,
      caption: nn(input.caption),
      altText: input.altText,
      categoryId: input.categoryId,
      projectDate: nn(input.projectDate),
      isFeatured: input.isFeatured,
      status: input.status,
      publishedAt: becomesPublished
        ? new Date()
        : input.status === 'draft'
          ? null
          : image.publishedAt,
      ...(newMediaId ? { mediaId: newMediaId } : {}),
    })
    .where(eq(galleryImages.id, id));
  await logAudit({
    action: 'gallery_update',
    userId,
    entity: 'gallery_image',
    entityId: id,
    meta: newMediaId ? { replacedMedia: image.mediaId } : null,
  });
  if (newMediaId) await deleteMediaIfUnused(image.mediaId, userId);
}

export async function deleteGalleryImage(id: number, userId?: number): Promise<void> {
  const existing = await getGalleryImage(id);
  if (!existing) return;
  await getDb().delete(galleryImages).where(eq(galleryImages.id, id));
  await logAudit({
    action: 'gallery_delete',
    userId,
    entity: 'gallery_image',
    entityId: id,
    meta: { title: existing.image.title },
  });
  await deleteMedia(existing.image.mediaId, userId);
}

export async function toggleGalleryStatus(id: number, userId?: number): Promise<void> {
  const [row] = await getDb()
    .select({ status: galleryImages.status })
    .from(galleryImages)
    .where(eq(galleryImages.id, id));
  if (!row) throw new UserError('Foto tidak ditemukan.', undefined, 'not-found');
  await setGalleryStatus([id], row.status === 'published' ? 'draft' : 'published', userId);
}

export async function setGalleryStatus(
  ids: number[],
  status: 'draft' | 'published',
  userId?: number,
): Promise<number> {
  const unique = [...new Set(ids)].slice(0, 200);
  if (unique.length === 0) return 0;
  await getDb()
    .update(galleryImages)
    .set(
      status === 'published'
        ? { status, publishedAt: sql`COALESCE(${galleryImages.publishedAt}, NOW())` }
        : { status, publishedAt: null },
    )
    .where(inArray(galleryImages.id, unique));
  await logAudit({
    action: 'gallery_status',
    userId,
    entity: 'gallery_image',
    meta: { ids: unique, status },
  });
  return unique.length;
}

export async function toggleGalleryFeatured(id: number, userId?: number): Promise<void> {
  await getDb()
    .update(galleryImages)
    .set({ isFeatured: sql`NOT ${galleryImages.isFeatured}` })
    .where(eq(galleryImages.id, id));
  await logAudit({ action: 'gallery_feature', userId, entity: 'gallery_image', entityId: id });
}

/**
 * Pindahkan foto ke sebelum/sesudah foto lain (drag-and-drop & tombol geser).
 * Urutan global dinormalkan ke 10, 20, ...; hanya baris yang berubah yang di-update.
 */
export async function moveGalleryRelative(
  id: number,
  targetId: number,
  position: 'before' | 'after',
): Promise<void> {
  await getDb().transaction(async (tx) => {
    const rows = await tx
      .select({ id: galleryImages.id, sort: galleryImages.sortOrder })
      .from(galleryImages)
      .orderBy(asc(galleryImages.sortOrder), asc(galleryImages.id));
    const next = computeMove(
      rows.map((r) => r.id),
      id,
      targetId,
      position,
    );
    if (!next) return;
    const current = new Map(rows.map((r) => [r.id, r.sort]));
    const changed = next
      .map((rowId, i) => ({ rowId, value: (i + 1) * 10 }))
      .filter((c) => current.get(c.rowId) !== c.value);
    if (changed.length === 0) return;
    const cases = changed.map((c) => sql`WHEN ${c.rowId} THEN ${c.value}`);
    await tx
      .update(galleryImages)
      .set({ sortOrder: sql`CASE ${galleryImages.id} ${sql.join(cases, sql` `)} END` })
      .where(
        inArray(
          galleryImages.id,
          changed.map((c) => c.rowId),
        ),
      );
  });
}
