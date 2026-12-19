import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';
import { getDb } from '@/db';
import { auditLogs, sessions, users } from '@/db/schema';
import {
  createSessionRecord,
  deleteExpiredSessions,
  deleteSessionRecord,
  findSessionUser,
  hashToken,
} from '@/lib/auth/session-store';
import { MAX_FAILED_PER_IP } from '@/lib/auth/rate-limit';
import { authenticate, ensureAdmin } from '@/services/auth.service';

const EMAIL = 'admin-test@potomotopro.local';
const PASSWORD = 'test-password-12345';

async function reset() {
  const db = getDb();
  await db.delete(auditLogs);
  await db.delete(sessions);
  await db.delete(users);
  await ensureAdmin({ email: EMAIL, name: 'Tester', password: PASSWORD });
}

async function userId() {
  const [u] = await getDb().select({ id: users.id }).from(users).where(eq(users.email, EMAIL));
  return u!.id;
}

beforeEach(reset);

describe('session store', () => {
  it('menyimpan hash token (bukan token mentah) dan dapat ditemukan kembali', async () => {
    const id = await userId();
    const { token } = await createSessionRecord(id, { ip: '1.1.1.1' });
    const rows = await getDb().select().from(sessions);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.id).toBe(hashToken(token));
    expect(rows[0]!.id).not.toBe(token);
    expect((await findSessionUser(token))?.email).toBe(EMAIL);
  });

  it('menolak token acak, sesi kedaluwarsa, dan sesi setelah logout', async () => {
    const id = await userId();
    expect(await findSessionUser('token-ngawur')).toBeNull();

    const { token } = await createSessionRecord(id);
    await getDb()
      .update(sessions)
      .set({ expiresAt: new Date(Date.now() - 1000) });
    expect(await findSessionUser(token)).toBeNull();
    await deleteExpiredSessions();
    expect(await getDb().select().from(sessions)).toHaveLength(0);

    const second = await createSessionRecord(id);
    await deleteSessionRecord(second.token);
    expect(await findSessionUser(second.token)).toBeNull();
  });

  it('menolak sesi milik akun yang dinonaktifkan', async () => {
    const id = await userId();
    const { token } = await createSessionRecord(id);
    await getDb().update(users).set({ isActive: false }).where(eq(users.id, id));
    expect(await findSessionUser(token)).toBeNull();
  });

  it('sesi ikut terhapus saat user dihapus (FK cascade)', async () => {
    const id = await userId();
    await createSessionRecord(id);
    await getDb().delete(users).where(eq(users.id, id));
    expect(await getDb().select().from(sessions)).toHaveLength(0);
  });
});

describe('authenticate + rate limit', () => {
  it('login benar sukses, email tidak case-sensitive, dan tercatat di audit', async () => {
    const result = await authenticate(EMAIL.toUpperCase(), PASSWORD, '9.9.9.9');
    expect(result.ok).toBe(true);
    const logs = await getDb().select().from(auditLogs);
    expect(logs.map((l) => l.action)).toContain('login_success');
  });

  it('password salah dan email tidak dikenal memberi hasil yang sama (tidak membocorkan akun)', async () => {
    const wrongPass = await authenticate(EMAIL, 'salah-salah-salah', '9.9.9.9');
    const unknown = await authenticate('tidak-ada@potomotopro.local', PASSWORD, '9.9.9.8');
    expect(wrongPass).toEqual({ ok: false, reason: 'invalid' });
    expect(unknown).toEqual({ ok: false, reason: 'invalid' });
  });

  it('akun nonaktif tidak bisa login', async () => {
    await getDb().update(users).set({ isActive: false }).where(eq(users.email, EMAIL));
    expect(await authenticate(EMAIL, PASSWORD, '9.9.9.9')).toEqual({
      ok: false,
      reason: 'invalid',
    });
  });

  it(`memblokir IP setelah ${MAX_FAILED_PER_IP} percobaan gagal, bahkan dengan password benar`, async () => {
    for (let i = 0; i < MAX_FAILED_PER_IP; i++) {
      expect(await authenticate(EMAIL, 'salah-salah-salah', '5.5.5.5')).toEqual({
        ok: false,
        reason: 'invalid',
      });
    }
    expect(await authenticate(EMAIL, PASSWORD, '5.5.5.5')).toEqual({
      ok: false,
      reason: 'blocked',
    });
    // IP lain tidak terdampak
    expect((await authenticate(EMAIL, PASSWORD, '6.6.6.6')).ok).toBe(true);
  });

  it('percobaan gagal lama (di luar jendela 15 menit) tidak dihitung', async () => {
    for (let i = 0; i < MAX_FAILED_PER_IP; i++)
      await authenticate(EMAIL, 'salah-salah-salah', '7.7.7.7');
    await getDb()
      .update(auditLogs)
      .set({ createdAt: new Date(Date.now() - 16 * 60 * 1000) });
    expect((await authenticate(EMAIL, PASSWORD, '7.7.7.7')).ok).toBe(true);
  });
});

describe('ensureAdmin', () => {
  it('idempotent dan hanya reset password bila diminta', async () => {
    expect(await ensureAdmin({ email: EMAIL, name: 'X', password: 'another-password-1' })).toBe(
      'exists',
    );
    expect((await authenticate(EMAIL, PASSWORD, '8.8.8.8')).ok).toBe(true);
    expect(
      await ensureAdmin({
        email: EMAIL,
        name: 'X',
        password: 'another-password-1',
        resetPassword: true,
      }),
    ).toBe('updated');
    expect((await authenticate(EMAIL, 'another-password-1', '8.8.8.8')).ok).toBe(true);
  });
});
