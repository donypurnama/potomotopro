import { and, count, eq, gte, ne } from 'drizzle-orm';
import { getDb } from '@/db';
import { auditLogs, sessions, users } from '@/db/schema';
import { getDummyHash, hashPassword, verifyPassword } from '@/lib/auth/password';
import { isLoginBlocked } from '@/lib/auth/rate-limit';
import { deleteExpiredSessions } from '@/lib/auth/session-store';
import { UserError } from '@/lib/errors';
import { logAudit } from './audit.service';

export type LoginResult =
  { ok: true; userId: number } | { ok: false; reason: 'blocked' | 'invalid' };

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Verifikasi kredensial + rate limit + audit. Pembuatan cookie dilakukan pemanggil. */
export async function authenticate(
  rawEmail: string,
  password: string,
  ip: string,
): Promise<LoginResult> {
  const email = normalizeEmail(rawEmail);
  if (await isLoginBlocked(ip, email)) return { ok: false, reason: 'blocked' };

  const db = getDb();
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

  // Selalu jalankan verifikasi agar waktu respons tidak membocorkan keberadaan email.
  const valid = await verifyPassword(user?.passwordHash ?? (await getDummyHash()), password);

  if (!user || !user.isActive || !valid) {
    await logAudit({ action: 'login_failed', entity: 'login', entityId: email, ip });
    return { ok: false, reason: 'invalid' };
  }

  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  await logAudit({
    action: 'login_success',
    userId: user.id,
    entity: 'user',
    entityId: user.id,
    ip,
  });
  await deleteExpiredSessions().catch(() => undefined); // pembersihan oportunistik sesi kedaluwarsa
  return { ok: true, userId: user.id };
}

/** Buat admin (atau reset password bila sudah ada dan `resetPassword` true). */
export async function ensureAdmin(input: {
  email: string;
  name: string;
  password: string;
  resetPassword?: boolean;
}): Promise<'created' | 'updated' | 'exists'> {
  const db = getDb();
  const email = normalizeEmail(input.email);
  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  const passwordHash = await hashPassword(input.password);
  if (!existing) {
    await db.insert(users).values({ email, name: input.name, passwordHash, role: 'ADMIN' });
    return 'created';
  }
  if (input.resetPassword) {
    await db.update(users).set({ passwordHash }).where(eq(users.id, existing.id));
    return 'updated';
  }
  return 'exists';
}

const PASSWORD_WINDOW_MS = 15 * 60 * 1000;
const MAX_PASSWORD_FAILURES = 5;

/**
 * Ganti password admin yang sedang login. Wajib password saat ini (sesi curian tidak cukup),
 * dibatasi 5 kegagalan/15 menit, dan semua sesi LAIN akun ini dihentikan.
 */
export async function changePassword(
  userId: number,
  currentPassword: string,
  newPassword: string,
  keepSessionId?: string,
): Promise<void> {
  const db = getDb();
  const [failures] = await db
    .select({ n: count() })
    .from(auditLogs)
    .where(
      and(
        eq(auditLogs.action, 'password_change_failed'),
        eq(auditLogs.userId, userId),
        gte(auditLogs.createdAt, new Date(Date.now() - PASSWORD_WINDOW_MS)),
      ),
    );
  if ((failures?.n ?? 0) >= MAX_PASSWORD_FAILURES) {
    throw new UserError('Terlalu banyak percobaan. Coba lagi dalam 15 menit.', 'currentPassword');
  }

  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user || !(await verifyPassword(user.passwordHash, currentPassword))) {
    await logAudit({ action: 'password_change_failed', userId, entity: 'user', entityId: userId });
    throw new UserError('Password saat ini salah.', 'currentPassword');
  }

  await db
    .update(users)
    .set({ passwordHash: await hashPassword(newPassword) })
    .where(eq(users.id, userId));
  await db
    .delete(sessions)
    .where(
      keepSessionId
        ? and(eq(sessions.userId, userId), ne(sessions.id, keepSessionId))
        : eq(sessions.userId, userId),
    );
  await logAudit({ action: 'password_change', userId, entity: 'user', entityId: userId });
}
