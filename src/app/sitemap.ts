import type { MetadataRoute } from 'next';
import { getEnv } from '@/lib/env';
import { getGalleryCategories } from '@/services/public-gallery.service';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getEnv().APP_URL.replace(/\/$/, '');
  const categories = await getGalleryCategories(); // hanya kategori aktif yang punya foto published
  return [
    { url: `${base}/`, changeFrequency: 'monthly', priority: 1 },
    { url: `${base}/gallery`, changeFrequency: 'weekly', priority: 0.8 },
    ...categories.map((c) => ({
      url: `${base}/gallery/${c.slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })),
  ];
}
