import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GallerySection } from '@/components/public/gallery-section';
import {
  GALLERY_PAGE_SIZE,
  getGalleryCategory,
  getGalleryPage,
} from '@/services/public-gallery.service';

type Params = { params: Promise<{ slug: string }> };

const validSlug = (s: string) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) && s.length <= 140;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const category = validSlug(slug) ? await getGalleryCategory(slug) : null;
  if (!category) return { title: 'Gallery tidak ditemukan', robots: { index: false } };
  const first = (await getGalleryPage({ categorySlug: slug, offset: 0, limit: GALLERY_PAGE_SIZE }))
    .items[0];
  const description = category.description || `Galeri ${category.name} oleh POTOMOTOPRO.`;
  return {
    title: `${category.name} Gallery`,
    description,
    alternates: { canonical: `/gallery/${category.slug}` },
    openGraph: {
      title: `${category.name} Gallery | POTOMOTOPRO`,
      description,
      url: `/gallery/${category.slug}`,
      images: first
        ? [{ url: first.optimizedUrl, width: first.width, height: first.height }]
        : undefined,
    },
  };
}

export default async function GalleryCategoryPage({ params }: Params) {
  const { slug } = await params;
  const category = validSlug(slug) ? await getGalleryCategory(slug) : null;
  if (!category) notFound();
  return (
    <GallerySection
      title={category.name}
      intro={category.description}
      categorySlug={category.slug}
    />
  );
}
