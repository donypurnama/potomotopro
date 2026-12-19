import { drizzle, type MySql2Database } from 'drizzle-orm/mysql2';
import mysql, { type Pool } from 'mysql2/promise';
import { getEnv } from '@/lib/env';
import * as schema from './schema';

export type Db = MySql2Database<typeof schema>;

const globalForDb = globalThis as unknown as { __ptpPool?: Pool; __ptpDb?: Db };

export function getPool(): Pool {
  if (!globalForDb.__ptpPool) {
    const pool = mysql.createPool({
      uri: getEnv().DATABASE_URL,
      connectionLimit: 10,
      charset: 'utf8mb4',
      timezone: 'Z',
    });
    // Samakan zona waktu sesi DB dengan driver (UTC) agar DEFAULT CURRENT_TIMESTAMP konsisten.
    pool.pool.on('connection', (conn) => {
      conn.query("SET time_zone = '+00:00'");
    });
    globalForDb.__ptpPool = pool;
  }
  return globalForDb.__ptpPool;
}

export function getDb(): Db {
  if (!globalForDb.__ptpDb) {
    globalForDb.__ptpDb = drizzle({ client: getPool(), schema, mode: 'default' });
  }
  return globalForDb.__ptpDb;
}

export async function closeDb() {
  await globalForDb.__ptpPool?.end();
  globalForDb.__ptpPool = undefined;
  globalForDb.__ptpDb = undefined;
}
