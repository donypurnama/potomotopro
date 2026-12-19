import { unstable_cache } from 'next/cache';
import { and, asc, count, eq, or, sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { galleryCategories, galleryImages, media } from '@/db/schema';
import { CACHE_TAGS } from '@/lib/cache-tags';
import { mediaUrl } from '@/lib/media-url';

export const GALLERY_PAGE_SIZE = 24;

export type PublicPhoto = {
  id: number;
  title: string;
  caption: string | null;
  alt: string;
  thumbUrl: string;
  optimizedUrl: string;
  width: number;
  height: number;
  categoryName: string | null;
  categorySlug: string | null;
};

export type PublicCategory = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  count: number;
};

/** Foto tampil di publik hanya bila published DAN (tanpa kategori ATAU kategorinya aktif). */
const visible = or(sql`${galleryImages.categoryId} IS NULL`, eq(galleryCategories.isActive, true));

export async function loadGalleryCategories(): Promise<PublicCategory[]> {
  const rows = await getDb()
    .select({
      id: galleryCategories.id,
      name: galleryCategories.name,
      slug: galleryCategories.slug,
      description: galleryCategories.description,
      n: count(galleryImages.id),
    })
    .from(galleryCategories)
    .innerJoin(
      galleryImages,
      and(
        eq(galleryImages.categoryId, galleryCategories.id),
        eq(galleryImages.status, 'published'),
      ),
    )
    .where(eq(galleryCategories.isActive, true))
    .groupBy(galleryCategories.id)
    .orderBy(asc(galleryCategories.sortOrder), asc(galleryCategories.id));
  return rows.map(({ n, ...c }) => ({ ...c, count: n }));
}

/** Kategori aktif menurut slug (boleh tanpa foto, agar halaman kosong tidak 404). */
export async function loadGalleryCategory(
  slug: string,
): Promise<Omit<PublicCategory, 'count'> | null> {
  const [row] = await getDb()
    .select({
      id: galleryCategories.id,
      name: galleryCategories.name,
      slug: galleryCategories.slug,
      description: galleryCategories.description,
    })
    .from(galleryCategories)
    .where(and(eq(galleryCategories.slug, slug), eq(galleryCategories.isActive, true)));
  return row ?? null;
}

export async function loadGalleryPage(opts: {
  categorySlug?: string | null;
  offset?: number;
  limit?: number;
}) {
  const limit = Math.min(Math.max(opts.limit ?? GALLERY_PAGE_SIZE, 1), 60);
  const offset = Math.max(opts.offset ?? 0, 0);
  const where = and(
    eq(galleryImages.status, 'published'),
    visible,
    opts.categorySlug ? eq(galleryCategories.slug, opts.categorySlug) : undefined,
  );
  const base = getDb()
    .select({
      id: galleryImages.id,
      title: galleryImages.title,
      caption: galleryImages.caption,
      altText: galleryImages.altText,
      thumb: media.thumbnailPath,
      optimized: media.optimizedPath,
      width: media.width,
      height: media.height,
      categoryName: galleryCategories.name,
      categorySlug: galleryCategories.slug,
    })
    .from(galleryImages)
    .innerJoin(media, eq(media.id, galleryImages.mediaId))
    .leftJoin(galleryCategories, eq(galleryCategories.id, galleryImages.categoryId))
    .where(where);

  const [rows, [{ n: total }]] = await Promise.all([
    base.orderBy(asc(galleryImages.sortOrder), asc(galleryImages.id)).limit(limit).offset(offset),
    getDb()
      .select({ n: count() })
      .from(galleryImages)
      .leftJoin(galleryCategories, eq(galleryCategories.id, galleryImages.categoryId))
      .where(where),
  ]);

  const items: PublicPhoto[] = rows.map((r) => ({
    id: r.id,
    title: r.title,
    caption: r.caption,
    alt: r.altText || r.title,
    thumbUrl: mediaUrl(r.thumb),
    optimizedUrl: mediaUrl(r.optimized),
    width: r.width,
    height: r.height,
    categoryName: r.categoryName,
    categorySlug: r.categorySlug,
  }));
  return { items, total, hasMore: offset + items.length < total };
}

const TAGS = [CACHE_TAGS.gallery, CACHE_TAGS.media];
export const getGalleryCategories = unstable_cache(loadGalleryCategories, ['gallery-categories'], {
  tags: TAGS,
});
export const getGalleryCategory = unstable_cache(loadGalleryCategory, ['gallery-category'], {
  tags: TAGS,
});
export const getGalleryPage = unstable_cache(loadGalleryPage, ['gallery-page'], { tags: TAGS });
