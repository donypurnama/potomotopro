'use server';

import { redirect } from 'next/navigation';
import { getClientInfo } from '@/lib/auth/request-info';
import { startSession } from '@/lib/auth/session';
import { loginSchema } from '@/lib/validation/auth';
import { authenticate } from '@/services/auth.service';

export type LoginState = { error?: string };

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Data tidak valid' };

  const { ip, userAgent } = await getClientInfo();
  const result = await authenticate(parsed.data.email, parsed.data.password, ip);

  if (!result.ok) {
    return {
      error:
        result.reason === 'blocked'
          ? 'Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit.'
          : 'Email atau password salah.',
    };
  }

  await startSession(result.userId, { ip, userAgent });
  redirect('/admin');
}
