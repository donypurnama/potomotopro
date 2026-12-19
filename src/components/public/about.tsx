import { Flag, Target } from 'lucide-react';
import type { HomeData } from '@/services/public.service';
import { btnPrimary } from '@/components/ui/buttons';
import { Photo } from '@/components/ui/photo';
import { SlashHeading } from '@/components/ui/slash-heading';
import { SmartLink } from '@/components/ui/smart-link';

/** Menandai `highlight` (mis. "25 years") dengan warna merah di dalam teks. */
function Highlighted({ text, highlight }: { text: string; highlight: string }) {
  const idx = highlight ? text.indexOf(highlight) : -1;
  if (idx < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <b className="text-brand-strong font-extrabold">{highlight}</b>
      {text.slice(idx + highlight.length)}
    </>
  );
}

export function About({ about, media }: Pick<HomeData, 'about' | 'media'>) {
  const photo = about.photoMediaId ? media[about.photoMediaId] : null;
  const items = [
    { Icon: Target, data: about.vision },
    { Icon: Flag, data: about.mission },
  ];
  return (
    <section
      id="about"
      className="container-site grid scroll-mt-20 items-center gap-7 py-10 md:grid-cols-2 lg:grid-cols-[1.05fr_1.2fr_1.25fr]"
    >
      <div className="relative h-[240px] overflow-hidden rounded-lg bg-[#222] lg:h-[260px]">
        <Photo
          media={photo}
          alt="Tim POTOMOTOPRO sedang berproduksi"
          sizes="(min-width:1024px) 30vw, (min-width:768px) 50vw, 100vw"
          className="object-cover"
        />
      </div>

      <div className="px-1">
        <SlashHeading className="mb-2 text-xs">About Us</SlashHeading>
        <h2 className="mb-3 text-[28px] leading-none font-black tracking-tight">{about.title}</h2>
        <p className="mb-4 text-sm leading-[1.75] text-[#333]">
          <Highlighted text={about.body} highlight={about.highlightYears} />
        </p>
        {about.readMoreLabel && about.readMoreUrl && (
          <SmartLink href={about.readMoreUrl} className={`${btnPrimary} !px-4 !py-2.5`}>
            {about.readMoreLabel} <span aria-hidden="true">→</span>
          </SmartLink>
        )}
      </div>

      <div className="border-line grid gap-5 md:col-span-2 md:grid-cols-2 md:border-t md:pt-6 lg:col-span-1 lg:grid-cols-1 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
        {items.map(({ Icon, data }, i) => (
          <div
            key={data.title}
            className={`grid grid-cols-[56px_1fr] items-center gap-4 ${i > 0 ? 'border-line border-t pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-5 lg:border-t lg:border-l-0 lg:pt-5 lg:pl-0' : ''}`}
          >
            <Icon size={40} strokeWidth={1.5} className="text-brand mx-auto" aria-hidden="true" />
            <div>
              <h3 className="mb-1 text-lg font-black uppercase">{data.title}</h3>
              <p className="text-[13px] leading-normal text-[#444]">{data.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
