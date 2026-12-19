import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import { newAdminSchema } from '@/lib/validation/auth';

describe('password', () => {
  it('hash berformat argon2id dan tidak menyimpan plaintext', async () => {
    const hash = await hashPassword('correct horse battery');
    expect(hash.startsWith('$argon2id$')).toBe(true);
    expect(hash).not.toContain('correct horse');
  });

  it('verifikasi benar/salah, dan hash yang rusak tidak melempar error', async () => {
    const hash = await hashPassword('correct horse battery');
    expect(await verifyPassword(hash, 'correct horse battery')).toBe(true);
    expect(await verifyPassword(hash, 'wrong password!!')).toBe(false);
    expect(await verifyPassword('bukan-hash', 'apa saja')).toBe(false);
  });

  it('hash berbeda untuk password sama (salt acak)', async () => {
    expect(await hashPassword('same-password-123')).not.toBe(
      await hashPassword('same-password-123'),
    );
  });

  it('skema admin baru menolak password < 12 karakter', () => {
    expect(
      newAdminSchema.safeParse({ email: 'a@b.co', name: 'A', password: 'short' }).success,
    ).toBe(false);
    expect(
      newAdminSchema.safeParse({ email: 'a@b.co', name: 'A', password: 'long-enough-pass' })
        .success,
    ).toBe(true);
  });
});
