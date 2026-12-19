import { asc, eq, ne, and, sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { services } from '@/db/schema';
import { moveItem, nextSortOrder } from '@/lib/admin/reorder';
import { resolveSlug } from '@/lib/admin/slug';
import { UserError } from '@/lib/errors';
import type { ServiceInput } from '@/lib/validation/entities';
import { logAudit } from './audit.service';
import { assertMediaExist, deleteMediaIfUnused } from './media.service';

const sortable = { table: services, id: services.id, sort: services.sortOrder };
const nn = (v: string) => (v.trim() === '' ? null : v.trim());

export const listServices = () =>
  getDb().select().from(services).orderBy(asc(services.sortOrder), asc(services.id));

export async function getService(id: number) {
  const [row] = await getDb().select().from(services).where(eq(services.id, id));
  return row ?? null;
}

const slugExists = (excludeId?: number) => async (slug: string) => {
  const cond = excludeId
    ? and(eq(services.slug, slug), ne(services.id, excludeId))
    : eq(services.slug, slug);
  return (await getDb().select({ id: services.id }).from(services).where(cond).limit(1)).length > 0;
};

export async function createService(input: ServiceInput, userId?: number): Promise<number> {
  await assertMediaExist([input.coverMediaId], 'coverMediaId');
  const slug = await resolveSlug({ provided: input.slug, name: input.name, exists: slugExists() });
  const [res] = await getDb()
    .insert(services)
    .values({
      name: input.name,
      slug,
      shortDescription: input.shortDescription,
      description: nn(input.description),
      coverMediaId: input.coverMediaId,
      icon: nn(input.icon),
      ctaLabel: nn(input.ctaLabel),
      ctaUrl: nn(input.ctaUrl),
      status: input.status,
      sortOrder: input.sortOrder || (await nextSortOrder(sortable)),
    });
  await logAudit({ action: 'service_create', userId, entity: 'service', entityId: res.insertId });
  return res.insertId;
}

export async function updateService(
  id: number,
  input: ServiceInput,
  userId?: number,
): Promise<void> {
  const existing = await getService(id);
  if (!existing) throw new UserError('Layanan tidak ditemukan.', undefined, 'not-found');
  await assertMediaExist([input.coverMediaId], 'coverMediaId');
  const slug = input.slug
    ? await resolveSlug({ provided: input.slug, name: input.name, exists: slugExists(id) })
    : existing.slug;
  await getDb()
    .update(services)
    .set({
      name: input.name,
      slug,
      shortDescription: input.shortDescription,
      description: nn(input.description),
      coverMediaId: input.coverMediaId,
      icon: nn(input.icon),
      ctaLabel: nn(input.ctaLabel),
      ctaUrl: nn(input.ctaUrl),
      status: input.status,
      sortOrder: input.sortOrder || existing.sortOrder,
    })
    .where(eq(services.id, id));
  await logAudit({ action: 'service_update', userId, entity: 'service', entityId: id });
  if (existing.coverMediaId !== input.coverMediaId)
    await deleteMediaIfUnused(existing.coverMediaId, userId);
}

export async function deleteService(id: number, userId?: number): Promise<void> {
  const existing = await getService(id);
  if (!existing) return;
  await getDb().delete(services).where(eq(services.id, id));
  await logAudit({
    action: 'service_delete',
    userId,
    entity: 'service',
    entityId: id,
    meta: { name: existing.name },
  });
  await deleteMediaIfUnused(existing.coverMediaId, userId);
}

export async function toggleServiceStatus(id: number, userId?: number): Promise<void> {
  await getDb()
    .update(services)
    .set({ status: sql`IF(${services.status} = 'published', 'draft', 'published')` })
    .where(eq(services.id, id));
  await logAudit({ action: 'service_toggle', userId, entity: 'service', entityId: id });
}

export const moveService = (id: number, dir: 'up' | 'down') => moveItem(sortable, id, dir);
