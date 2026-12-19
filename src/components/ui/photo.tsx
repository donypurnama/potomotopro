import Image from 'next/image';
import type { MediaRef } from '@/services/media.service';

type Props = {
  media?: MediaRef | null;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
  variant?: 'thumb' | 'optimized';
};

/** Placeholder murni CSS (tanpa file gambar) untuk slot yang belum punya foto dari CMS. */
const PLACEHOLDER =
  'absolute inset-0 bg-[radial-gradient(60%_80%_at_72%_45%,rgba(237,28,46,.28),transparent),linear-gradient(135deg,#2a2c34,#0a0b0e)]';

/**
 * Gambar hasil pipeline (varian sudah dibuat Sharp saat upload) -> `unoptimized`
 * agar tidak ada transformasi ulang per request. Parent harus `relative`.
 */
export function Photo({ media, alt, sizes, className, priority, variant = 'optimized' }: Props) {
  if (!media) return <div aria-hidden="true" className={PLACEHOLDER} />;
  const src = variant === 'thumb' ? media.thumbUrl : media.optimizedUrl;
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized
      className={className}
    />
  );
}
