import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth/require-admin';

/** URL admin yang tidak dikenal (pengguna yang belum login sudah dialihkan ke login oleh proxy). */
export default async function UnknownAdminPath() {
  await requireAdmin();
  notFound();
}
