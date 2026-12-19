import Image from 'next/image';
import Link from 'next/link';
import type { MediaRef } from '@/services/media.service';

export function Brand({ logo, tagline }: { logo?: MediaRef | null; tagline: string }) {
  return (
    <Link
      href="/"

      className="flex items-center gap-2.5 text-white"
    >
      {logo ? (
        <Image
          src={logo.thumbUrl}
          alt="POTOMOTOPRO"
          width={logo.width}
          height={logo.height}
          unoptimized
          className="h-10 w-auto"
        />
      ) : (
        <>
          <span
            aria-hidden="true"
            className="-skew-x-12 pr-2 text-4xl leading-none font-black tracking-[-7px] italic"
          >
            P
          </span>
          <span>
            <span className="block text-xl leading-none font-black tracking-tight">
              POTOMOTO<span className="text-brand">PRO</span>
            </span>
            <small className="mt-1 block text-[9px] font-semibold tracking-[2px] uppercase">
              {tagline}
            </small>
          </span>
        </>
      )}
    </Link>
  );
}
