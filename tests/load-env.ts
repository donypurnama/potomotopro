import { existsSync } from 'node:fs';

/** Muat .env (bila ada) dan arahkan DATABASE_URL ke database test. Menolak DB yang bukan *_test. */
export function loadTestEnv() {
  if (existsSync('.env')) process.loadEnvFile('.env');
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error('TEST_DATABASE_URL belum diset (lihat .env.example).');
  const dbName = new URL(url).pathname.replace(/^\//, '');
  if (!dbName.endsWith('_test')) {
    throw new Error(
      `Database test harus berakhiran "_test" (didapat "${dbName}"). Test menghapus data.`,
    );
  }
  process.env.DATABASE_URL = url;
  process.env.APP_URL ??= 'http://localhost:3000';
  process.env.UPLOAD_DIR ??= './uploads-test';
}
