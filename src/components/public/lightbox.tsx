'use client';

import Image from 'next/image';
import { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { PublicPhoto } from '@/services/public-gallery.service';

/**
 * Lightbox berbasis <dialog> modal: fokus terkurung, Esc menutup, ←/→ berpindah.
 * Memuat versi `optimized` (grid memakai thumbnail).
 */
export function Lightbox({
  photos,
  index,
  onClose,
  onNavigate,
}: {
  photos: PublicPhoto[];
  index: number | null;
  onClose: () => void;
  onNavigate: (index: number) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const open = index !== null;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    document.documentElement.style.overflow = open ? 'hidden' : '';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [open]);

  // Muat lebih awal foto tetangga agar perpindahan terasa instan.
  useEffect(() => {
    if (index === null) return;
    for (const i of [index - 1, index + 1]) {
      const p = photos[i];
      if (p) new window.Image().src = p.optimizedUrl;
    }
  }, [index, photos]);

  const photo = index !== null ? photos[index] : undefined;
  const go = (delta: number) => {
    if (index === null) return;
    const next = index + delta;
    if (next >= 0 && next < photos.length) onNavigate(next);
  };

  return (
    <dialog
      ref={ref}
      aria-label={photo ? `Foto: ${photo.title}` : 'Foto'}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') go(-1);
        if (e.key === 'ArrowRight') go(1);
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-black/95 p-0 text-white backdrop:bg-black"
    >
      {photo && (
        <div
          className="flex h-full flex-col"
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <div className="flex items-center justify-between px-4 py-3 text-sm">
            <span aria-live="polite">
              {index! + 1} / {photos.length}
            </span>
            <button
              type="button"
              autoFocus
              onClick={onClose}
              aria-label="Tutup"
              className="rounded p-2 hover:bg-white/10"
            >
              <X size={24} aria-hidden="true" />
            </button>
          </div>

          <div
            className="relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-14"
            onClick={(e) => e.target === e.currentTarget && onClose()}
          >
            <button
              type="button"
              onClick={() => go(-1)}
              disabled={index === 0}
              aria-label="Foto sebelumnya"
              className="absolute left-1 z-10 rounded-full bg-black/50 p-2 hover:bg-white/20 disabled:opacity-30 sm:left-3"
            >
              <ChevronLeft size={28} aria-hidden="true" />
            </button>
            <Image
              key={photo.id}
              src={photo.optimizedUrl}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              sizes="100vw"
              unoptimized
              className="max-h-full w-auto max-w-full object-contain"
            />
            <button
              type="button"
              onClick={() => go(1)}
              disabled={index === photos.length - 1}
              aria-label="Foto berikutnya"
              className="absolute right-1 z-10 rounded-full bg-black/50 p-2 hover:bg-white/20 disabled:opacity-30 sm:right-3"
            >
              <ChevronRight size={28} aria-hidden="true" />
            </button>
          </div>

          <div className="px-4 py-4 text-center">
            <p className="text-base font-bold">{photo.title}</p>
            {photo.caption && (
              <p className="mx-auto mt-1 max-w-2xl text-sm text-white/80">{photo.caption}</p>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
