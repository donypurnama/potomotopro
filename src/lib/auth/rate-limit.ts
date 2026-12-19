import { and, count, eq, gte } from 'drizzle-orm';
import { getDb } from '@/db';
import { auditLogs } from '@/db/schema';

export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const MAX_FAILED_PER_IP = 5;
export const MAX_FAILED_PER_EMAIL = 10;

/** Rate limit login berbasis tabel audit_logs (cukup untuk 1 instance, tanpa Redis). */
export async function isLoginBlocked(ip: string, email: string): Promise<boolean> {
  const since = new Date(Date.now() - LOGIN_WINDOW_MS);
  const db = getDb();
  const [byIp] = await db
    .select({ n: count() })
    .from(auditLogs)
    .where(
      and(
        eq(auditLogs.action, 'login_failed'),
        eq(auditLogs.ip, ip),
        gte(auditLogs.createdAt, since),
      ),
    );
  if ((byIp?.n ?? 0) >= MAX_FAILED_PER_IP) return true;
  const [byEmail] = await db
    .select({ n: count() })
    .from(auditLogs)
    .where(
      and(
        eq(auditLogs.action, 'login_failed'),
        eq(auditLogs.entityId, email),
        gte(auditLogs.createdAt, since),
      ),
    );
  return (byEmail?.n ?? 0) >= MAX_FAILED_PER_EMAIL;
}
