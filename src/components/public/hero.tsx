import type { HomeData } from '@/services/public.service';
import { btnOutline, btnPrimary } from '@/components/ui/buttons';
import { Photo } from '@/components/ui/photo';
import { SmartLink } from '@/components/ui/smart-link';
import { Play } from 'lucide-react';

export function Hero({ home, media }: Pick<HomeData, 'home' | 'media'>) {
  if (!home.isVisible) return null;
  const heroMedia = home.heroMediaId ? media[home.heroMediaId] : null;
  const { primaryCta, secondaryCta } = home;

  return (
    <section
      id="home"
      className="bg-night relative flex min-h-[460px] items-center overflow-hidden text-white lg:min-h-[540px]"
    >
      <Photo
        media={heroMedia}
        alt=""
        sizes="100vw"
        priority
        className="object-cover object-[62%_center] lg:object-[center_48%]"
      />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(5,6,10,.95)_0%,rgba(5,6,10,.78)_43%,rgba(5,6,10,.16)_100%)] max-sm:bg-[linear-gradient(90deg,rgba(5,6,10,.92),rgba(5,6,10,.5))]" />
      <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(0,0,0,.35),transparent_45%)]" />

      <div className="container-site relative z-10">
        <div className="max-w-[820px] py-14 lg:py-16">
          {home.eyebrow && (
            <p className="mb-5 flex items-center gap-3 text-[11px] font-bold tracking-[3px] uppercase sm:text-xs sm:tracking-[4px]">
              <i className="slash" aria-hidden="true" />
              {home.eyebrow}
            </p>
          )}
          <h1 className="mb-4 text-[clamp(34px,5vw,58px)] leading-[1] font-black tracking-[-0.04em] uppercase italic">
            {home.headline.map((line, i) => (
              <span key={i} className={`block ${line.accent ? 'text-brand' : ''}`}>
                {line.text}
              </span>
            ))}
          </h1>
          {home.description && (
            <p className="mb-7 max-w-[500px] text-[15px] leading-relaxed text-[#eee]">
              {home.description}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            {primaryCta.label && primaryCta.url && (
              <SmartLink href={primaryCta.url} className={btnPrimary}>
                {primaryCta.label} <span aria-hidden="true">→</span>
              </SmartLink>
            )}
            {secondaryCta.label && secondaryCta.url && (
              <SmartLink href={secondaryCta.url} className={btnOutline}>
                <Play size={14} aria-hidden="true" /> {secondaryCta.label}
              </SmartLink>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
