import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { guardAdminUpload } from '@/lib/auth/guard-upload';
import { CACHE_TAGS } from '@/lib/cache-tags';
import { UserError } from '@/lib/errors';
import { uploadOptionsSchema } from '@/lib/validation/entities';
import { uploadGalleryPhoto } from '@/services/gallery.service';
import { logger } from '@/lib/logger';

// Satu foto per request (klien mengirim maks. 2 paralel dan menampilkan progress per file).
export async function POST(request: Request) {
  const guard = await guardAdminUpload(request);
  if ('response' in guard) return guard.response;

  try {
    const form = await request.formData();
    const file = form.get('file');
    if (!(file instanceof File))
      return NextResponse.json({ error: 'File tidak ditemukan.' }, { status: 400 });
    const opts = uploadOptionsSchema.safeParse({
      categoryId: form.get('categoryId'),
      status: form.get('status'),
    });
    if (!opts.success)
      return NextResponse.json({ error: 'Kategori tidak valid.' }, { status: 422 });

    const result = await uploadGalleryPhoto(
      {
        name: file.name,
        type: file.type,
        size: file.size,
        buffer: Buffer.from(await file.arrayBuffer()),
      },
      opts.data,
      guard.user.id,
    );
    // Route Handler tidak boleh memakai updateTag; expire:0 = data lama tidak disajikan lagi.
    revalidateTag(CACHE_TAGS.gallery, { expire: 0 });
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof UserError) return NextResponse.json({ error: err.message }, { status: 422 });
    logger.error('gallery_upload_failed', err);
    return NextResponse.json({ error: 'Terjadi kesalahan di server.' }, { status: 500 });
  }
}
