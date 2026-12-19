'use server';

import { cookies } from 'next/headers';
import { runForm } from '@/lib/admin/action';
import { sessionCookieName } from '@/lib/auth/cookie-name';
import { hashToken } from '@/lib/auth/session-store';
import type { ActionState } from '@/lib/form';
import { changePasswordSchema } from '@/lib/validation/auth';
import { changePassword } from '@/services/auth.service';

export async function changePasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const token = (await cookies()).get(sessionCookieName())?.value;
  return runForm({
    formData,
    schema: changePasswordSchema,
    redirectTo: '/admin/profile',
    tags: [],
    run: (data, uid) =>
      changePassword(
        uid,
        data.currentPassword,
        data.newPassword,
        token ? hashToken(token) : undefined,
      ),
  });
}
