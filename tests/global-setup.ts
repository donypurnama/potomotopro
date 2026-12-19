import { migrate } from 'drizzle-orm/mysql2/migrator';
import { loadTestEnv } from './load-env';

export default async function setup() {
  loadTestEnv();
  const { closeDb, getDb } = await import('../src/db');
  await migrate(getDb(), { migrationsFolder: 'drizzle' });
  await closeDb();
}
