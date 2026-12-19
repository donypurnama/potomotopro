import { asc, eq, not, sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { companyStatistics, coreValues, pages } from '@/db/schema';
import { moveItem, nextSortOrder } from '@/lib/admin/reorder';
import { DEFAULT_ABOUT, DEFAULT_HOME } from '@/lib/defaults';
import { UserError } from '@/lib/errors';
import type { CoreValueInput, StatInput } from '@/lib/validation/entities';
import {
  aboutContentSchema,
  homeContentSchema,
  type AboutContent,
  type HomeContent,
} from '@/lib/validation/content';
import { parseOrDefault } from '@/lib/validation/parse';
import { logAudit } from './audit.service';
import { assertMediaExist, deleteMediaIfUnused } from './media.service';

const nn = (v: string) => (v.trim() === '' ? null : v.trim());

// ---------- Core values ----------
const valueSort = { table: coreValues, id: coreValues.id, sort: coreValues.sortOrder };
export const listCoreValues = () =>
  getDb().select().from(coreValues).orderBy(asc(coreValues.sortOrder), asc(coreValues.id));
export async function getCoreValue(id: number) {
  const [row] = await getDb().select().from(coreValues).where(eq(coreValues.id, id));
  return row ?? null;
}
export async function createCoreValue(input: CoreValueInput, userId?: number) {
  const [res] = await getDb()
    .insert(coreValues)
    .values({
      title: input.title,
      description: input.description,
      icon: nn(input.icon),
      isActive: input.isActive,
      sortOrder: input.sortOrder || (await nextSortOrder(valueSort)),
    });
  await logAudit({
    action: 'core_value_create',
    userId,
    entity: 'core_value',
    entityId: res.insertId,
  });
}
export async function updateCoreValue(id: number, input: CoreValueInput, userId?: number) {
  const existing = await getCoreValue(id);
  if (!existing) throw new UserError('Data tidak ditemukan.', undefined, 'not-found');
  await getDb()
    .update(coreValues)
    .set({
      title: input.title,
      description: input.description,
      icon: nn(input.icon),
      isActive: input.isActive,
      sortOrder: input.sortOrder || existing.sortOrder,
    })
    .where(eq(coreValues.id, id));
  await logAudit({ action: 'core_value_update', userId, entity: 'core_value', entityId: id });
}
export async function deleteCoreValue(id: number, userId?: number) {
  const existing = await getCoreValue(id);
  if (!existing) return;
  await getDb().delete(coreValues).where(eq(coreValues.id, id));
  await logAudit({
    action: 'core_value_delete',
    userId,
    entity: 'core_value',
    entityId: id,
    meta: { title: existing.title },
  });
}
export async function toggleCoreValueActive(id: number, userId?: number) {
  await getDb()
    .update(coreValues)
    .set({ isActive: not(coreValues.isActive) })
    .where(eq(coreValues.id, id));
  await logAudit({ action: 'core_value_toggle', userId, entity: 'core_value', entityId: id });
}
export const moveCoreValue = (id: number, dir: 'up' | 'down') => moveItem(valueSort, id, dir);

// ---------- Statistics ----------
const statSort = {
  table: companyStatistics,
  id: companyStatistics.id,
  sort: companyStatistics.sortOrder,
};
export const listStats = () =>
  getDb()
    .select()
    .from(companyStatistics)
    .orderBy(asc(companyStatistics.sortOrder), asc(companyStatistics.id));
export async function getStat(id: number) {
  const [row] = await getDb().select().from(companyStatistics).where(eq(companyStatistics.id, id));
  return row ?? null;
}
export async function createStat(input: StatInput, userId?: number) {
  const [res] = await getDb()
    .insert(companyStatistics)
    .values({
      value: input.value,
      label: input.label,
      description: nn(input.description),
      icon: nn(input.icon),
      isActive: input.isActive,
      sortOrder: input.sortOrder || (await nextSortOrder(statSort)),
    });
  await logAudit({ action: 'stat_create', userId, entity: 'stat', entityId: res.insertId });
}
export async function updateStat(id: number, input: StatInput, userId?: number) {
  const existing = await getStat(id);
  if (!existing) throw new UserError('Data tidak ditemukan.', undefined, 'not-found');
  await getDb()
    .update(companyStatistics)
    .set({
      value: input.value,
      label: input.label,
      description: nn(input.description),
      icon: nn(input.icon),
      isActive: input.isActive,
      sortOrder: input.sortOrder || existing.sortOrder,
    })
    .where(eq(companyStatistics.id, id));
  await logAudit({ action: 'stat_update', userId, entity: 'stat', entityId: id });
}
export async function deleteStat(id: number, userId?: number) {
  const existing = await getStat(id);
  if (!existing) return;
  await getDb().delete(companyStatistics).where(eq(companyStatistics.id, id));
  await logAudit({
    action: 'stat_delete',
    userId,
    entity: 'stat',
    entityId: id,
    meta: { label: existing.label },
  });
}
export async function toggleStatActive(id: number, userId?: number) {
  await getDb()
    .update(companyStatistics)
    .set({ isActive: not(companyStatistics.isActive) })
    .where(eq(companyStatistics.id, id));
  await logAudit({ action: 'stat_toggle', userId, entity: 'stat', entityId: id });
}
export const moveStat = (id: number, dir: 'up' | 'down') => moveItem(statSort, id, dir);

// ---------- Pages (home, about) ----------
const PAGES = {
  home: { schema: homeContentSchema, fallback: DEFAULT_HOME, mediaKeys: ['heroMediaId'] },
  about: { schema: aboutContentSchema, fallback: DEFAULT_ABOUT, mediaKeys: ['photoMediaId'] },
} as const;

export type PageKey = keyof typeof PAGES;

async function readPage(key: PageKey): Promise<unknown> {
  const [row] = await getDb().select().from(pages).where(eq(pages.pageKey, key));
  return row?.content;
}

export async function getHomeContent(): Promise<HomeContent> {
  return parseOrDefault(homeContentSchema, await readPage('home'), DEFAULT_HOME, 'pages.home');
}
export async function getAboutContent(): Promise<AboutContent> {
  return parseOrDefault(aboutContentSchema, await readPage('about'), DEFAULT_ABOUT, 'pages.about');
}

export async function savePage(
  key: PageKey,
  content: HomeContent | AboutContent,
  userId?: number,
): Promise<void> {
  const cfg = PAGES[key];
  const record = content as Record<string, unknown>;
  const previous = ((await readPage(key)) ?? {}) as Record<string, unknown>;
  const mediaIds = cfg.mediaKeys.map((k) => record[k] as number | null);
  await assertMediaExist(mediaIds, cfg.mediaKeys[0]);

  await getDb()
    .insert(pages)
    .values({ pageKey: key, content })
    .onDuplicateKeyUpdate({ set: { content: sql`VALUES(content)` } });
  await logAudit({ action: 'page_update', userId, entity: 'page', entityId: key });

  for (const k of cfg.mediaKeys) {
    const before = previous[k] as number | null | undefined;
    if (before && before !== record[k]) await deleteMediaIfUnused(before, userId);
  }
}
