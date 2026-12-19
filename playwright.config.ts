import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';
import { E2E } from './tests/e2e/constants';

if (existsSync('.env')) process.loadEnvFile('.env');

const PORT = 3100;
const adminUrl = process.env.E2E_DATABASE_URL; // hak DDL: dipakai persiapan data (migrate + seed)
const appUrl = process.env.E2E_APP_DATABASE_URL ?? adminUrl; // dipakai server; isi user DML-saja untuk uji least-privilege
if (!adminUrl)
  throw new Error(
    'E2E_DATABASE_URL belum diset (database harus berakhiran "_e2e"; lihat .env.example).',
  );

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  workers: 1, // satu database bersama; berkas dijalankan berurutan menurut nama
  fullyParallel: false,
  retries: 0,
  reporter: [['list']],
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    {
      name: 'e2e',
      dependencies: ['setup'],
      testIgnore: /auth\.setup\.ts/,
      use: { storageState: E2E.authFile },
    },
  ],
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Memakai Chrome yang sudah terpasang. Di server/CI tanpa Chrome: PW_CHANNEL=chromium + `npx playwright install chromium`.
    channel: process.env.PW_CHANNEL ?? 'chrome',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    // Prepare data (migrate, kosongkan, seed) lalu jalankan build produksi (`npm run build` harus sudah dijalankan).
    command: `npx tsx tests/e2e/prepare.ts && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/robots.txt`,
    reuseExistingServer: false,
    stdout: 'pipe', // log server (JSON terstruktur) ikut tampil bila ada kegagalan
    stderr: 'pipe',
    timeout: 120_000,
    env: {
      NODE_ENV: 'production',
      APP_URL: `http://localhost:${PORT}`,
      E2E_DATABASE_URL: adminUrl,
      DATABASE_URL: appUrl!,
      UPLOAD_DIR: process.env.E2E_UPLOAD_DIR ?? './uploads-e2e',
      MAX_UPLOAD_SIZE_MB: '10',
      MAX_UPLOAD_FILES_PER_BATCH: '30',
      KEEP_ORIGINALS: 'true',
      SEED_ADMIN_EMAIL: E2E.admin.email,
      SEED_ADMIN_NAME: 'E2E Admin',
      SEED_ADMIN_PASSWORD: E2E.admin.password,
    },
  },
});
