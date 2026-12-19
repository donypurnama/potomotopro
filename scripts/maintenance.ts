import { closeDb } from '@/db';
import { logger } from '@/lib/logger';
import { runMaintenance } from '@/services/maintenance.service';

// Dijadwalkan harian lewat cron/systemd timer (lihat docs/DEPLOYMENT.md).
// AUDIT_RETENTION_DAYS (default 180) mengatur usia maksimum audit log.
const days = Number(process.env.AUDIT_RETENTION_DAYS) || undefined;
const result = await runMaintenance({ auditRetentionDays: days });
logger.info('maintenance_done', result);
console.log(
  `Sesi kedaluwarsa dihapus: ${result.expiredSessions}; audit log lama dihapus: ${result.oldAuditLogs}`,
);
await closeDb();
