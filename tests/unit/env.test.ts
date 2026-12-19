import { describe, expect, it } from 'vitest';
import { envSchema } from '@/lib/env';

const valid = {
  APP_URL: 'https://potomotopro.co.id',
  DATABASE_URL: 'mysql://u:p@127.0.0.1:3306/db',
  UPLOAD_DIR: '/var/www/potomotopro/shared/uploads',
};

describe('envSchema', () => {
  it('menerima konfigurasi minimal dan memakai default', () => {
    const env = envSchema.parse(valid);
    expect(env.MAX_UPLOAD_SIZE_MB).toBe(10);
    expect(env.MAX_UPLOAD_FILES_PER_BATCH).toBe(10);
    expect(env.KEEP_ORIGINALS).toBe(true);
  });

  it('mengonversi string ke angka/boolean', () => {
    const env = envSchema.parse({ ...valid, MAX_UPLOAD_SIZE_MB: '5', KEEP_ORIGINALS: 'false' });
    expect(env.MAX_UPLOAD_SIZE_MB).toBe(5);
    expect(env.KEEP_ORIGINALS).toBe(false);
  });

  it('menolak DATABASE_URL non-mysql dan APP_URL tidak valid', () => {
    expect(envSchema.safeParse({ ...valid, DATABASE_URL: 'postgres://x' }).success).toBe(false);
    expect(envSchema.safeParse({ ...valid, APP_URL: 'bukan-url' }).success).toBe(false);
  });

  it('menolak ukuran upload tidak masuk akal', () => {
    expect(envSchema.safeParse({ ...valid, MAX_UPLOAD_SIZE_MB: '0' }).success).toBe(false);
    expect(envSchema.safeParse({ ...valid, MAX_UPLOAD_SIZE_MB: '1000' }).success).toBe(false);
  });
});
