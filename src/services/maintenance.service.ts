import { lt } from 'drizzle-orm';
import { getDb } from '@/db';
import { auditLogs, sessions } from '@/db/schema';

export const DEFAULT_AUDIT_RETENTION_DAYS = 180;

/** Hapus sesi kedaluwarsa dan audit log yang lebih tua dari batas retensi. Aman dijalankan berulang (cron). */
export async function runMaintenance(opts: { auditRetentionDays?: number } = {}) {
  const days = opts.auditRetentionDays ?? DEFAULT_AUDIT_RETENTION_DAYS;
  const db = getDb();
  const [expired] = await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  const [old] = await db
    .delete(auditLogs)
    .where(lt(auditLogs.createdAt, new Date(Date.now() - days * 24 * 3600 * 1000)));
  return { expiredSessions: expired.affectedRows, oldAuditLogs: old.affectedRows };
}
