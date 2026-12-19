import { NextResponse } from 'next/server';
import { z } from 'zod';
import { GALLERY_PAGE_SIZE, getGalleryPage } from '@/services/public-gallery.service';

const querySchema = z.object({
  offset: z.coerce.number().int().min(0).max(100_000).default(0),
  category: z
    .string()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    .max(140)
    .optional(),
});

/** Read-only, hanya foto published. Dipakai tombol "Muat lebih banyak". */
export async function GET(request: Request) {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const parsed = querySchema.safeParse({ offset: params.offset, category: params.category });
  if (!parsed.success)
    return NextResponse.json({ error: 'Parameter tidak valid.' }, { status: 400 });
  const page = await getGalleryPage({
    categorySlug: parsed.data.category ?? null,
    offset: parsed.data.offset,
    limit: GALLERY_PAGE_SIZE,
  });
  return NextResponse.json(page);
}
