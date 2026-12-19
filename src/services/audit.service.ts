import { getDb } from '@/db';
import { auditLogs } from '@/db/schema';

export type AuditInput = {
  action: string;
  userId?: number | null;
  entity?: string | null;
  entityId?: string | number | null;
  meta?: Record<string, unknown> | null;
  ip?: string | null;
};

export async function logAudit(input: AuditInput): Promise<void> {
  await getDb()
    .insert(auditLogs)
    .values({
      action: input.action,
      userId: input.userId ?? null,
      entity: input.entity ?? null,
      entityId: input.entityId == null ? null : String(input.entityId).slice(0, 255),
      meta: input.meta ?? null,
      ip: input.ip?.slice(0, 64) ?? null,
    });
}
