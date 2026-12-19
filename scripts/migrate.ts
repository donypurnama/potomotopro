import { migrate } from 'drizzle-orm/mysql2/migrator';
import { closeDb, getDb } from '@/db';

// Migration butuh hak DDL (CREATE/ALTER). Gunakan user DB khusus migrasi bila diset; user aplikasi cukup DML.
if (process.env.MIGRATE_DATABASE_URL) process.env.DATABASE_URL = process.env.MIGRATE_DATABASE_URL;

await migrate(getDb(), { migrationsFolder: 'drizzle' });
console.log('Migration selesai.');
await closeDb();
