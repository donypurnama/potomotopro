import { asc, eq, not } from 'drizzle-orm';
import { getDb } from '@/db';
import { clients } from '@/db/schema';
import { moveItem, nextSortOrder } from '@/lib/admin/reorder';
import { UserError } from '@/lib/errors';
import type { ClientInput } from '@/lib/validation/entities';
import { logAudit } from './audit.service';
import { assertMediaExist, deleteMediaIfUnused } from './media.service';

const sortable = { table: clients, id: clients.id, sort: clients.sortOrder };
const nn = (v: string) => (v.trim() === '' ? null : v.trim());

export const listClients = () =>
  getDb().select().from(clients).orderBy(asc(clients.sortOrder), asc(clients.id));

export async function getClient(id: number) {
  const [row] = await getDb().select().from(clients).where(eq(clients.id, id));
  return row ?? null;
}

export async function createClient(input: ClientInput, userId?: number): Promise<number> {
  await assertMediaExist([input.logoMediaId], 'logoMediaId');
  const [res] = await getDb()
    .insert(clients)
    .values({
      name: input.name,
      logoMediaId: input.logoMediaId,
      websiteUrl: nn(input.websiteUrl),
      altText: input.altText || `${input.name} logo`,
      isActive: input.isActive,
      sortOrder: input.sortOrder || (await nextSortOrder(sortable)),
    });
  await logAudit({ action: 'client_create', userId, entity: 'client', entityId: res.insertId });
  return res.insertId;
}

export async function updateClient(id: number, input: ClientInput, userId?: number): Promise<void> {
  const existing = await getClient(id);
  if (!existing) throw new UserError('Klien tidak ditemukan.', undefined, 'not-found');
  await assertMediaExist([input.logoMediaId], 'logoMediaId');
  await getDb()
    .update(clients)
    .set({
      name: input.name,
      logoMediaId: input.logoMediaId,
      websiteUrl: nn(input.websiteUrl),
      altText: input.altText || `${input.name} logo`,
      isActive: input.isActive,
      sortOrder: input.sortOrder || existing.sortOrder,
    })
    .where(eq(clients.id, id));
  await logAudit({ action: 'client_update', userId, entity: 'client', entityId: id });
  if (existing.logoMediaId !== input.logoMediaId)
    await deleteMediaIfUnused(existing.logoMediaId, userId);
}

export async function deleteClient(id: number, userId?: number): Promise<void> {
  const existing = await getClient(id);
  if (!existing) return;
  await getDb().delete(clients).where(eq(clients.id, id));
  await logAudit({
    action: 'client_delete',
    userId,
    entity: 'client',
    entityId: id,
    meta: { name: existing.name },
  });
  await deleteMediaIfUnused(existing.logoMediaId, userId);
}

export async function toggleClientActive(id: number, userId?: number): Promise<void> {
  await getDb()
    .update(clients)
    .set({ isActive: not(clients.isActive) })
    .where(eq(clients.id, id));
  await logAudit({ action: 'client_toggle', userId, entity: 'client', entityId: id });
}

export const moveClient = (id: number, dir: 'up' | 'down') => moveItem(sortable, id, dir);
