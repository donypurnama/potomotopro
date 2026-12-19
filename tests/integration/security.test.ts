import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';
import { getDb } from '@/db';
import { auditLogs, sessions, users } from '@/db/schema';
import { verifyPassword } from '@/lib/auth/password';
import { createSessionRecord, findSessionUser, hashToken } from '@/lib/auth/session-store';
import { UserError } from '@/lib/errors';
import { authenticate, changePassword, ensureAdmin } from '@/services/auth.service';
import { runMaintenance } from '@/services/maintenance.service';
import { wipeAll } from '../helpers';

const EMAIL = 'adm@x.co';
const OLD = 'password-lama-123';
const NEW = 'password-baru-456';

async function setup() {
  await wipeAll();
  await ensureAdmin({ email: EMAIL, name: 'A', password: OLD });
  const [u] = await getDb().select().from(users);
  return u!.id;
}
const rejects = async (p: Promise<unknown>, msg: RegExp) => {
  const e = await p.then(
    () => null,
    (x) => x,
  );
  expect(e).toBeInstanceOf(UserError);
  expect((e as Error).message).toMatch(msg);
  return e as UserError;
};

describe('changePassword', () => {
  let uid: number;
  beforeEach(async () => {
    uid = await setup();
  });

  it('mengganti password, login lama gagal & baru berhasil, sesi LAIN dihentikan, sesi ini bertahan', async () => {
    const current = await createSessionRecord(uid);
    const other1 = await createSessionRecord(uid);
    const other2 = await createSessionRecord(uid);
    await changePassword(uid, OLD, NEW, hashToken(current.token));

    expect(await findSessionUser(current.token)).not.toBeNull();
    expect(await findSessionUser(other1.token)).toBeNull();
    expect(await findSessionUser(other2.token)).toBeNull();
    expect((await authenticate(EMAIL, OLD, '1.1.1.1')).ok).toBe(false);
    expect((await authenticate(EMAIL, NEW, '1.1.1.2')).ok).toBe(true);
    const [row] = await getDb().select().from(users);
    expect(await verifyPassword(row!.passwordHash, NEW)).toBe(true);
    expect(
      (await getDb().select().from(auditLogs).where(eq(auditLogs.action, 'password_change')))
        .length,
    ).toBe(1);
  });

  it('tanpa sesi yang dipertahankan, semua sesi dihentikan', async () => {
    const s = await createSessionRecord(uid);
    await changePassword(uid, OLD, NEW);
    expect(await findSessionUser(s.token)).toBeNull();
  });

  it('password saat ini salah: ditolak, hash tidak berubah, dicatat; diblokir setelah 5 kali', async () => {
    const e = await rejects(
      changePassword(uid, 'salah-salah-salah', NEW),
      /Password saat ini salah/,
    );
    expect(e.field).toBe('currentPassword');
    expect(await verifyPassword((await getDb().select().from(users))[0]!.passwordHash, OLD)).toBe(
      true,
    );
    for (let i = 0; i < 4; i++)
      await rejects(changePassword(uid, 'salah-salah-salah', NEW), /salah/);
    await rejects(changePassword(uid, OLD, NEW), /Terlalu banyak percobaan/); // bahkan dengan password benar
    expect(await verifyPassword((await getDb().select().from(users))[0]!.passwordHash, OLD)).toBe(
      true,
    );
  });

  it('kegagalan lama (>15 menit) tidak dihitung', async () => {
    for (let i = 0; i < 5; i++)
      await rejects(changePassword(uid, 'salah-salah-salah', NEW), /salah/);
    await getDb()
      .update(auditLogs)
      .set({ createdAt: new Date(Date.now() - 16 * 60 * 1000) });
    await changePassword(uid, OLD, NEW);
    expect((await authenticate(EMAIL, NEW, '2.2.2.2')).ok).toBe(true);
  });
});

describe('pemeliharaan', () => {
  it('login sukses membersihkan sesi kedaluwarsa (oportunistik)', async () => {
    const uid = await setup();
    const stale = await createSessionRecord(uid);
    await getDb()
      .update(sessions)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(sessions.id, hashToken(stale.token)));
    expect((await authenticate(EMAIL, OLD, '3.3.3.3')).ok).toBe(true);
    expect(await getDb().select().from(sessions)).toHaveLength(0);
  });

  it('runMaintenance menghapus sesi kedaluwarsa dan audit log lewat retensi, menyisakan yang segar', async () => {
    const uid = await setup();
    const fresh = await createSessionRecord(uid);
    const dead = await createSessionRecord(uid);
    await getDb()
      .update(sessions)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(sessions.id, hashToken(dead.token)));
    await getDb()
      .insert(auditLogs)
      .values([{ action: 'lama' }, { action: 'baru' }]);
    await getDb()
      .update(auditLogs)
      .set({ createdAt: new Date(Date.now() - 200 * 24 * 3600 * 1000) })
      .where(eq(auditLogs.action, 'lama'));

    const r = await runMaintenance({ auditRetentionDays: 180 });
    expect(r).toEqual({ expiredSessions: 1, oldAuditLogs: 1 });
    expect(await findSessionUser(fresh.token)).not.toBeNull();
    expect((await getDb().select().from(auditLogs)).map((l) => l.action)).toEqual(['baru']);
    expect(await runMaintenance()).toEqual({ expiredSessions: 0, oldAuditLogs: 0 }); // idempotent
  });
});
