import { NextResponse } from 'next/server';
import { guardAdminUpload } from '@/lib/auth/guard-upload';
import { UserError } from '@/lib/errors';
import { createMediaFromUpload } from '@/services/media.service';
import { logger } from '@/lib/logger';

// Satu file per request; dipakai MediaPicker (hero, cover, logo, dll.).
export async function POST(request: Request) {
  const guard = await guardAdminUpload(request);
  if ('response' in guard) return guard.response;

  try {
    const file = (await request.formData()).get('file');
    if (!(file instanceof File))
      return NextResponse.json({ error: 'File tidak ditemukan.' }, { status: 400 });
    const ref = await createMediaFromUpload(
      {
        name: file.name,
        type: file.type,
        size: file.size,
        buffer: Buffer.from(await file.arrayBuffer()),
      },
      guard.user.id,
    );
    return NextResponse.json(ref, { status: 201 });
  } catch (err) {
    if (err instanceof UserError) return NextResponse.json({ error: err.message }, { status: 422 });
    logger.error('upload_failed', err);
    return NextResponse.json({ error: 'Terjadi kesalahan di server.' }, { status: 500 });
  }
}
