import { cache } from 'react';
import { cookies } from 'next/headers';
import { getEnv } from '@/lib/env';
import { sessionCookieName } from './cookie-name';
import {
  createSessionRecord,
  deleteSessionRecord,
  findSessionUser,
  type SessionUser,
} from './session-store';

/** Hanya boleh dipanggil dari Server Action / Route Handler (menulis cookie). */
export async function startSession(
  userId: number,
  meta: { ip?: string | null; userAgent?: string | null },
) {
  const { token, expiresAt } = await createSessionRecord(userId, meta);
  (await cookies()).set(sessionCookieName(), token, {
    httpOnly: true,
    secure: getEnv().NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(sessionCookieName())?.value;
  if (token) await deleteSessionRecord(token);
  jar.delete(sessionCookieName());
}

/** User dari sesi saat ini atau null. Di-cache per request. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(sessionCookieName())?.value;
  if (!token) return null;
  return findSessionUser(token);
});
