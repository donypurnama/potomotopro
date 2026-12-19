import { beforeEach, describe, expect, it } from 'vitest';
import { getDb } from '@/db';
import { auditLogs, users } from '@/db/schema';
import { MAX_UPLOADS_PER_WINDOW, isUploadLimited } from '@/lib/auth/upload-limit';
import { ensureAdmin } from '@/services/auth.service';
import { wipeAll } from '../helpers';

beforeEach(wipeAll);

describe('isUploadLimited', () => {
  it('membatasi per admin dalam jendela waktu, tidak mempengaruhi admin lain', async () => {
    await ensureAdmin({ email: 'a@x.co', name: 'A', password: 'long-enough-pass-1' });
    await ensureAdmin({ email: 'b@x.co', name: 'B', password: 'long-enough-pass-1' });
    const [a, b] = await getDb().select().from(users);
    expect(await isUploadLimited(a!.id)).toBe(false);

    await getDb()
      .insert(auditLogs)
      .values(
        Array.from({ length: MAX_UPLOADS_PER_WINDOW }, () => ({
          action: 'media_upload',
          userId: a!.id,
        })),
      );
    expect(await isUploadLimited(a!.id)).toBe(true);
    expect(await isUploadLimited(b!.id)).toBe(false);

    await getDb()
      .update(auditLogs)
      .set({ createdAt: new Date(Date.now() - 11 * 60 * 1000) });
    expect(await isUploadLimited(a!.id)).toBe(false); // jendela sudah lewat
  });
});
