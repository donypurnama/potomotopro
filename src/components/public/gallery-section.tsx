import {
  GALLERY_PAGE_SIZE,
  getGalleryCategories,
  getGalleryPage,
} from '@/services/public-gallery.service';
import { SlashHeading } from '@/components/ui/slash-heading';
import { GalleryBrowser } from './gallery-browser';
import { GalleryFilters } from './gallery-filters';

/** Isi halaman /gallery dan /gallery/[slug] (judul, filter, grid). */
export async function GallerySection({
  title,
  intro,
  categorySlug,
}: {
  title: string;
  intro?: string | null;
  categorySlug: string | null;
}) {
  const [categories, page] = await Promise.all([
    getGalleryCategories(),
    getGalleryPage({ categorySlug, offset: 0, limit: GALLERY_PAGE_SIZE }),
  ]);
  return (
    <>
      <section className="bg-night text-white">
        <div className="container-site py-12">
          <SlashHeading as="h1" className="text-2xl sm:text-3xl">
            {title}
          </SlashHeading>
          {intro && <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/80">{intro}</p>}
        </div>
      </section>
      <section className="container-site py-10">
        <GalleryFilters categories={categories} activeSlug={categorySlug} />
        {page.items.length === 0 ? (
          <p className="text-muted py-16 text-center">
            Belum ada foto di sini. Silakan kembali lagi nanti.
          </p>
        ) : (
          <GalleryBrowser
            key={categorySlug ?? 'all'}
            initialItems={page.items}
            total={page.total}
            categorySlug={categorySlug}
          />
        )}
      </section>
    </>
  );
}
