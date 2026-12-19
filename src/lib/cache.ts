import { updateTag } from 'next/cache';
import type { CacheTag } from './cache-tags';

/**
 * Kedaluwarsakan cache publik segera (read-your-own-writes).
 * Hanya boleh dipanggil dari Server Action (batasan Next.js).
 */
export function invalidate(...tags: CacheTag[]): void {
  for (const tag of new Set(tags)) updateTag(tag);
}
