import type { z } from 'zod';
import { logger } from '@/lib/logger';

/** Data dari DB yang tidak valid tidak boleh merusak halaman publik: log, lalu pakai default. */
export function parseOrDefault<T>(
  schema: z.ZodType<T>,
  value: unknown,
  fallback: T,
  label: string,
): T {
  const parsed = schema.safeParse(value);
  if (parsed.success) return parsed.data;
  logger.warn('content_invalid_using_default', { label, issue: parsed.error.issues[0] });
  return fallback;
}
