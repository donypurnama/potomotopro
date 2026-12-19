'use client';

import Image from 'next/image';
import { useState } from 'react';
import type { PublicPhoto } from '@/services/public-gallery.service';
import { Lightbox } from './lightbox';

/** Grid foto + "Muat lebih banyak" + lightbox. Halaman pertama dirender di server (SEO). */
export function GalleryBrowser({
  initialItems,
  total,
  categorySlug,
}: {
  initialItems: PublicPhoto[];
  total: number;
  categorySlug: string | null;
}) {
  const [items, setItems] = useState(initialItems);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const hasMore = items.length < total;

  async function loadMore() {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ offset: String(items.length) });
      if (categorySlug) params.set('category', categorySlug);
      const res = await fetch(`/api/gallery?${params}`);
      if (!res.ok) throw new Error();
      const page = (await res.json()) as { items: PublicPhoto[] };
      // Hindari duplikat bila urutan berubah saat pengunjung menelusuri.
      setItems((prev) => [...prev, ...page.items.filter((n) => !prev.some((p) => p.id === n.id))]);
    } catch {
      setError('Gagal memuat foto. Coba lagi.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <ul className="grid grid-cols-2 gap-2.5 sm:gap-3.5 md:grid-cols-3 lg:grid-cols-4">
        {items.map((photo, i) => (
          <li key={photo.id}>
            <button
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Buka foto: ${photo.title}`}
              className="group focus-visible:outline-brand-strong relative block aspect-[4/3] w-full overflow-hidden rounded-lg bg-[#222] focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <Image
                src={photo.thumbUrl}
                alt={photo.alt}
                fill
                sizes="(min-width:1024px) 25vw, (min-width:768px) 33vw, 50vw"
                unoptimized
                priority={i < 4} // baris pertama = kandidat LCP: dimuat segera, bukan lazy
                className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
              />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-2.5 pt-8 text-left text-xs font-bold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                {photo.title}
              </span>
            </button>
          </li>
        ))}
      </ul>

      {hasMore && (
        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={loadMore}
            disabled={loading}
            className="border-brand-strong bg-brand-strong hover:bg-brand-dark inline-flex items-center rounded-[5px] border px-6 py-3 text-xs font-extrabold tracking-wide text-white uppercase transition disabled:opacity-60"
          >
            {loading ? 'Memuat…' : `Muat lebih banyak (${total - items.length})`}
          </button>
          {error && (
            <p role="alert" className="mt-3 text-sm font-semibold text-red-700">
              {error}
            </p>
          )}
        </div>
      )}

      <Lightbox
        photos={items}
        index={active}
        onClose={() => setActive(null)}
        onNavigate={setActive}
      />
    </>
  );
}
