import { rm } from 'node:fs/promises';
import path from 'node:path';
import { migrate } from 'drizzle-orm/mysql2/migrator';
import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';

/**
 * Menyiapkan database E2E: migrate -> kosongkan semua tabel -> hapus folder upload -> seed.
 * Menolak berjalan bila database bukan "*_e2e" (script ini menghapus data).
 */
const url = process.env.E2E_DATABASE_URL;
if (!url) throw new Error('E2E_DATABASE_URL belum diset.');
const dbName = new URL(url).pathname.replace(/^\//, '');
if (!dbName.endsWith('_e2e'))
  throw new Error(`Database E2E harus berakhiran "_e2e" (didapat "${dbName}").`);

const pool = mysql.createPool({ uri: url, timezone: 'Z' });
await migrate(drizzle(pool, { mode: 'default' }), { migrationsFolder: 'drizzle' });

const [tables] = await pool.query<mysql.RowDataPacket[]>(
  "SELECT table_name AS t FROM information_schema.tables WHERE table_schema = DATABASE() AND table_type = 'BASE TABLE' AND table_name NOT LIKE '\\_\\_drizzle%'",
);
await pool.query('SET FOREIGN_KEY_CHECKS = 0');
for (const { t } of tables) await pool.query(`TRUNCATE TABLE \`${t}\``);
await pool.query('SET FOREIGN_KEY_CHECKS = 1');
await pool.end();

await rm(path.resolve(process.env.UPLOAD_DIR ?? './uploads-e2e'), { recursive: true, force: true });

// Seed memakai kredensial admin (DDL/DML) dan env SEED_ADMIN_* dari konfigurasi Playwright.
process.env.DATABASE_URL = url;
await import('../../scripts/seed');
