import { count } from 'drizzle-orm';
import { getDb } from '@/db';
import { clients, galleryCategories, galleryImages, services } from '@/db/schema';

export async function getDashboardCounts() {
  const db = getDb();
  const [images, categories, svc, cl] = await Promise.all([
    db
      .select({ status: galleryImages.status, n: count() })
      .from(galleryImages)
      .groupBy(galleryImages.status),
    db.select({ n: count() }).from(galleryCategories),
    db.select({ n: count() }).from(services),
    db.select({ n: count() }).from(clients),
  ]);
  const published = images.find((i) => i.status === 'published')?.n ?? 0;
  const draft = images.find((i) => i.status === 'draft')?.n ?? 0;
  return {
    photosTotal: published + draft,
    photosPublished: published,
    photosDraft: draft,
    categories: categories[0]?.n ?? 0,
    services: svc[0]?.n ?? 0,
    clients: cl[0]?.n ?? 0,
  };
}
