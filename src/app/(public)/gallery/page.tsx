import type { Metadata } from 'next';
import { GallerySection } from '@/components/public/gallery-section';
import { GALLERY_PAGE_SIZE, getGalleryPage } from '@/services/public-gallery.service';

const INTRO =
  'Kumpulan karya foto dan video POTOMOTOPRO dari berbagai acara korporat, pemerintahan, pernikahan, dan proyek kreatif.';

export async function generateMetadata(): Promise<Metadata> {
  const first = (await getGalleryPage({ offset: 0, limit: GALLERY_PAGE_SIZE })).items[0];
  return {
    title: 'Gallery',
    description: INTRO,
    alternates: { canonical: '/gallery' },
    openGraph: {
      title: 'Gallery | POTOMOTOPRO',
      description: INTRO,
      url: '/gallery',
      images: first
        ? [{ url: first.optimizedUrl, width: first.width, height: first.height }]
        : undefined,
    },
  };
}

export default function GalleryPage() {
  return <GallerySection title="Gallery" intro={INTRO} categorySlug={null} />;
}
