import Image from 'next/image';
import type { MediaRef } from '@/services/media.service';

export function Thumb({ media, alt = '' }: { media?: MediaRef | null; alt?: string }) {
  return (
    <div className="bg-soft relative h-10 w-14 shrink-0 overflow-hidden rounded">
      {media && (
        <Image
          src={media.thumbUrl}
          alt={alt}
          fill
          sizes="56px"
          unoptimized
          className="object-cover"
        />
      )}
    </div>
  );
}

/** Dari MediaMap ke prop `initial` MediaPicker. */
export function pickerInitial(media: MediaRef | undefined | null) {
  return media
    ? { id: media.id, thumbUrl: media.thumbUrl, width: media.width, height: media.height }
    : null;
}
