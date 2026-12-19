import { afterAll } from 'vitest';
import { loadTestEnv } from './load-env';

loadTestEnv();

afterAll(async () => {
  const { closeDb } = await import('../src/db');
  await closeDb();
});
