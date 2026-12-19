import Link from 'next/link';
import type { PublicCategory } from '@/services/public-gallery.service';

/** Filter kategori berupa tautan (halaman terpisah per kategori: SEO & bisa dibagikan). */
export function GalleryFilters({
  categories,
  activeSlug,
}: {
  categories: PublicCategory[];
  activeSlug: string | null;
}) {
  if (categories.length === 0) return null;
  const chip = (active: boolean) =>
    `inline-block rounded-full border px-4 py-2 text-xs font-extrabold tracking-wide uppercase transition ${active ? 'border-brand-strong bg-brand-strong text-white' : 'border-line bg-white hover:border-ink'}`;
  return (
    <nav aria-label="Filter kategori" className="mb-8">
      <ul className="flex flex-wrap gap-2">
        <li>
          <Link
            href="/gallery"
            aria-current={activeSlug === null ? 'page' : undefined}
            className={chip(activeSlug === null)}
          >
            Semua
          </Link>
        </li>
        {categories.map((c) => (
          <li key={c.id}>
            <Link
              href={`/gallery/${c.slug}`}
              aria-current={activeSlug === c.slug ? 'page' : undefined}
              className={chip(activeSlug === c.slug)}
            >
              {c.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
