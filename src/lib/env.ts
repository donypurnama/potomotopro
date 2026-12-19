import { z } from 'zod';

const boolish = z.enum(['true', 'false', '1', '0']).transform((v) => v === 'true' || v === '1');

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  APP_URL: z.url(),
  DATABASE_URL: z.string().regex(/^mysql:\/\//, 'DATABASE_URL harus berformat mysql://...'),
  UPLOAD_DIR: z.string().min(1),
  MAX_UPLOAD_SIZE_MB: z.coerce.number().int().positive().max(100).default(10),
  MAX_UPLOAD_FILES_PER_BATCH: z.coerce.number().int().positive().max(50).default(10),
  KEEP_ORIGINALS: boolish.default(true),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | undefined;

/** Validasi env sekali (lazy) agar `next build` tidak gagal bila env belum ada. */
export function getEnv(): Env {
  if (cached) return cached;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    throw new Error(`Konfigurasi environment tidak valid:\n${issues}`);
  }
  cached = parsed.data;
  return cached;
}

/** Hanya untuk test. */
export function resetEnvCache() {
  cached = undefined;
}
