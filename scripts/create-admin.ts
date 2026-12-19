import { closeDb } from '@/db';
import { newAdminSchema } from '@/lib/validation/auth';
import { ensureAdmin } from '@/services/auth.service';

// Pemakaian: SEED_ADMIN_EMAIL=... SEED_ADMIN_PASSWORD=... npm run admin:create [-- --reset-password]
const parsed = newAdminSchema.safeParse({
  email: process.env.SEED_ADMIN_EMAIL,
  name: process.env.SEED_ADMIN_NAME || 'Administrator',
  password: process.env.SEED_ADMIN_PASSWORD,
});
if (!parsed.success) {
  console.error(
    'Env tidak valid:',
    parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
  );
  process.exit(1);
}
const result = await ensureAdmin({
  ...parsed.data,
  resetPassword: process.argv.includes('--reset-password'),
});
console.log(
  result === 'exists'
    ? 'Admin sudah ada (tidak diubah). Tambahkan --reset-password untuk mengganti password.'
    : `Admin ${result}: ${parsed.data.email}`,
);
await closeDb();
