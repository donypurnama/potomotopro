import { NextResponse } from 'next/server';
import { getEnv } from '@/lib/env';
import { isSameOrigin } from './origin';
import { getAdminOrNull } from './require-admin';
import type { SessionUser } from './session-store';
import { isUploadLimited } from './upload-limit';

/**
 * Pemeriksaan wajib sebelum Route Handler upload membaca body:
 * sesi admin -> Origin (CSRF) -> rate limit -> ukuran deklaratif.
 * Mengembalikan user, atau Response error yang siap dikirim.
 */
export async function guardAdminUpload(
  request: Request,
): Promise<{ user: SessionUser } | { response: NextResponse }> {
  const user = await getAdminOrNull();
  if (!user)
    return {
      response: NextResponse.json(
        { error: 'Sesi berakhir. Silakan masuk kembali.' },
        { status: 401 },
      ),
    };
  if (!isSameOrigin(request))
    return { response: NextResponse.json({ error: 'Permintaan ditolak.' }, { status: 403 }) };
  if (await isUploadLimited(user.id)) {
    return {
      response: NextResponse.json(
        { error: 'Terlalu banyak upload. Coba lagi beberapa menit lagi.' },
        { status: 429 },
      ),
    };
  }
  const maxBytes = getEnv().MAX_UPLOAD_SIZE_MB * 1024 * 1024;
  if (Number(request.headers.get('content-length') ?? 0) > maxBytes + 1024 * 1024) {
    return { response: NextResponse.json({ error: 'File terlalu besar.' }, { status: 413 }) };
  }
  return { user };
}
