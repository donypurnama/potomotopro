import { and, asc, count, eq, ne, not } from 'drizzle-orm';
import { getDb } from '@/db';
import { galleryCategories, galleryImages } from '@/db/schema';
import { moveItem, nextSortOrder } from '@/lib/admin/reorder';
import { resolveSlug } from '@/lib/admin/slug';
import { UserError } from '@/lib/errors';
import type { CategoryInput } from '@/lib/validation/entities';
import { logAudit } from './audit.service';
import { assertMediaExist, deleteMediaIfUnused } from './media.service';

const sortable = {
  table: galleryCategories,
  id: galleryCategories.id,
  sort: galleryCategories.sortOrder,
};
const nn = (v: string) => (v.trim() === '' ? null : v.trim());

/** Daftar kategori + jumlah foto per kategori. */
export async function listCategories() {
  const db = getDb();
  const [cats, counts] = await Promise.all([
    db
      .select()
      .from(galleryCategories)
      .orderBy(asc(galleryCategories.sortOrder), asc(galleryCategories.id)),
    db
      .select({ categoryId: galleryImages.categoryId, n: count() })
      .from(galleryImages)
      .groupBy(galleryImages.categoryId),
  ]);
  const byId = new Map(counts.map((c) => [c.categoryId, c.n]));
  return cats.map((c) => ({ ...c, imageCount: byId.get(c.id) ?? 0 }));
}

export async function getCategory(id: number) {
  const [row] = await getDb().select().from(galleryCategories).where(eq(galleryCategories.id, id));
  return row ?? null;
}

const slugExists = (excludeId?: number) => async (slug: string) => {
  const cond = excludeId
    ? and(eq(galleryCategories.slug, slug), ne(galleryCategories.id, excludeId))
    : eq(galleryCategories.slug, slug);
  return (
    (
      await getDb()
        .select({ id: galleryCategories.id })
        .from(galleryCategories)
        .where(cond)
        .limit(1)
    ).length > 0
  );
};

export async function createCategory(input: CategoryInput, userId?: number): Promise<number> {
  await assertMediaExist([input.coverMediaId], 'coverMediaId');
  const slug = await resolveSlug({ provided: input.slug, name: input.name, exists: slugExists() });
  const [res] = await getDb()
    .insert(galleryCategories)
    .values({
      name: input.name,
      slug,
      description: nn(input.description),
      coverMediaId: input.coverMediaId,
      isActive: input.isActive,
      sortOrder: input.sortOrder || (await nextSortOrder(sortable)),
    });
  await logAudit({ action: 'category_create', userId, entity: 'category', entityId: res.insertId });
  return res.insertId;
}

export async function updateCategory(
  id: number,
  input: CategoryInput,
  userId?: number,
): Promise<void> {
  const existing = await getCategory(id);
  if (!existing) throw new UserError('Kategori tidak ditemukan.', undefined, 'not-found');
  await assertMediaExist([input.coverMediaId], 'coverMediaId');
  const slug = input.slug
    ? await resolveSlug({ provided: input.slug, name: input.name, exists: slugExists(id) })
    : existing.slug;
  await getDb()
    .update(galleryCategories)
    .set({
      name: input.name,
      slug,
      description: nn(input.description),
      coverMediaId: input.coverMediaId,
      isActive: input.isActive,
      sortOrder: input.sortOrder || existing.sortOrder,
    })
    .where(eq(galleryCategories.id, id));
  await logAudit({ action: 'category_update', userId, entity: 'category', entityId: id });
  if (existing.coverMediaId !== input.coverMediaId)
    await deleteMediaIfUnused(existing.coverMediaId, userId);
}

/**
 * Hapus kategori. Foto TIDAK pernah dihapus otomatis: bila kategori masih berisi foto,
 * admin wajib memilih kategori tujuan (angka) atau 'none' (tanpa kategori).
 */
export async function deleteCategory(
  id: number,
  moveTo: number | 'none' | null,
  userId?: number,
): Promise<void> {
  const existing = await getCategory(id);
  if (!existing) return;
  const [{ n }] = await getDb()
    .select({ n: count() })
    .from(galleryImages)
    .where(eq(galleryImages.categoryId, id));

  if (n > 0 && moveTo === null) {
    throw new UserError(
      `Kategori berisi ${n} foto. Pilih kategori tujuan untuk foto tersebut.`,
      undefined,
      'category-needs-target',
    );
  }
  if (typeof moveTo === 'number') {
    if (moveTo === id)
      throw new UserError('Kategori tujuan tidak boleh sama.', undefined, 'category-needs-target');
    if (!(await getCategory(moveTo)))
      throw new UserError('Kategori tujuan tidak ditemukan.', undefined, 'not-found');
  }

  await getDb().transaction(async (tx) => {
    if (n > 0) {
      await tx
        .update(galleryImages)
        .set({ categoryId: typeof moveTo === 'number' ? moveTo : null })
        .where(eq(galleryImages.categoryId, id));
    }
    await tx.delete(galleryCategories).where(eq(galleryCategories.id, id));
  });
  await logAudit({
    action: 'category_delete',
    userId,
    entity: 'category',
    entityId: id,
    meta: { name: existing.name, movedImages: n, moveTo },
  });
  await deleteMediaIfUnused(existing.coverMediaId, userId);
}

export async function toggleCategoryActive(id: number, userId?: number): Promise<void> {
  await getDb()
    .update(galleryCategories)
    .set({ isActive: not(galleryCategories.isActive) })
    .where(eq(galleryCategories.id, id));
  await logAudit({ action: 'category_toggle', userId, entity: 'category', entityId: id });
}

export const moveCategory = (id: number, dir: 'up' | 'down') => moveItem(sortable, id, dir);
