'use server';

import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/auth/require-admin';
import { endSession } from '@/lib/auth/session';

export async function logoutAction() {
  await requireAdmin();
  await endSession();
  redirect('/admin/login');
}
