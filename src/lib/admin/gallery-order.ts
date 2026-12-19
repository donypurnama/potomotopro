/**
 * Pindahkan `id` ke sebelum/sesudah `targetId` dalam daftar urutan. Mengembalikan urutan baru,
 * atau null bila tidak ada perubahan / id tidak ditemukan. Murni (tanpa DB) agar mudah diuji.
 */
export function computeMove(
  ids: number[],
  id: number,
  targetId: number,
  position: 'before' | 'after',
): number[] | null {
  if (id === targetId) return null;
  const from = ids.indexOf(id);
  if (from < 0 || !ids.includes(targetId)) return null;
  const without = ids.filter((x) => x !== id);
  const at = without.indexOf(targetId) + (position === 'after' ? 1 : 0);
  const next = [...without.slice(0, at), id, ...without.slice(at)];
  return next.every((v, i) => v === ids[i]) ? null : next;
}

/** "IMG_2041-final_edit.JPG" -> "IMG 2041 final edit" (judul awal; admin bisa mengubahnya). */
export function titleFromFilename(name: string): string {
  const base = name
    .replace(/\.[A-Za-z0-9]{1,5}$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return (base || 'Foto').slice(0, 200);
}
