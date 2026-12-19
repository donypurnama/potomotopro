import { asc, eq, max } from 'drizzle-orm';
import type { AnyMySqlColumn, MySqlTable } from 'drizzle-orm/mysql-core';
import { getDb } from '@/db';

type SortableTable = { table: MySqlTable; id: AnyMySqlColumn; sort: AnyMySqlColumn };

/** sort_order berikutnya (kelipatan 10) untuk item baru yang tidak menentukan urutan. */
export async function nextSortOrder({ table, sort }: SortableTable): Promise<number> {
  const [row] = await getDb()
    .select({ m: max(sort) })
    .from(table);
  return (Number(row?.m) || 0) + 10;
}

/**
 * Geser item satu posisi. Urutan dinormalkan ke 10, 20, 30, ... sehingga nilai
 * duplikat/lompat tidak membuat tombol naik/turun "tidak bergerak".
 * (Semua tabel yang memakai ini punya properti Drizzle `sortOrder`.)
 */
export async function moveItem(
  t: SortableTable,
  itemId: number,
  dir: 'up' | 'down',
): Promise<void> {
  await getDb().transaction(async (tx) => {
    const rows = (await tx
      .select({ id: t.id, sort: t.sort })
      .from(t.table)
      .orderBy(asc(t.sort), asc(t.id))) as Array<{ id: number; sort: number }>;
    const from = rows.findIndex((r) => r.id === itemId);
    const to = dir === 'up' ? from - 1 : from + 1;
    if (from < 0 || to < 0 || to >= rows.length) return;
    [rows[from], rows[to]] = [rows[to]!, rows[from]!];
    for (const [i, r] of rows.entries()) {
      const value = (i + 1) * 10;
      const original = (await tx.select({ s: t.sort }).from(t.table).where(eq(t.id, r.id)))[0]?.s;
      if (Number(original) !== value)
        await tx
          .update(t.table)
          .set({ sortOrder: value } as never)
          .where(eq(t.id, r.id));
    }
  });
}
