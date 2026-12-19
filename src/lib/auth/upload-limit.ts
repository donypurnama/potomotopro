import { and, count, eq, gte } from 'drizzle-orm';
import { getDb } from '@/db';
import { auditLogs } from '@/db/schema';

export const UPLOAD_WINDOW_MS = 10 * 60 * 1000;
export const MAX_UPLOADS_PER_WINDOW = 100;

/** Batas upload per admin (berbasis audit_logs, tanpa Redis). */
export async function isUploadLimited(userId: number): Promise<boolean> {
  const [row] = await getDb()
    .select({ n: count() })
    .from(auditLogs)
    .where(
      and(
        eq(auditLogs.action, 'media_upload'),
        eq(auditLogs.userId, userId),
        gte(auditLogs.createdAt, new Date(Date.now() - UPLOAD_WINDOW_MS)),
      ),
    );
  return (row?.n ?? 0) >= MAX_UPLOADS_PER_WINDOW;
}
