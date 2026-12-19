import { redirect } from 'next/navigation';
import { getSessionUser } from './session';
import type { SessionUser } from './session-store';

/**
 * WAJIB dipanggil di setiap page, Server Action, dan Route Handler admin.
 * (proxy.ts hanya optimistic redirect, bukan batas keamanan.)
 */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user || user.role !== 'ADMIN') redirect('/admin/login');
  return user;
}

/** Varian untuk Route Handler JSON: tidak redirect, mengembalikan null bila tidak berhak. */
export async function getAdminOrNull(): Promise<SessionUser | null> {
  const user = await getSessionUser();
  return user && user.role === 'ADMIN' ? user : null;
}
