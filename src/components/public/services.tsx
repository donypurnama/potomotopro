import { ArrowRight } from 'lucide-react';
import { resolveIcon } from '@/lib/icons';
import type { HomeData } from '@/services/public.service';
import { Photo } from '@/components/ui/photo';
import { SlashHeading } from '@/components/ui/slash-heading';
import { SmartLink } from '@/components/ui/smart-link';

export function Services({
  services,
  media,
  subtitle,
}: Pick<HomeData, 'services' | 'media'> & { subtitle: string }) {
  if (services.length === 0) return null;
  return (
    <section
      id="services"
      className="container-site scroll-mt-20 py-10"
      aria-labelledby="services-title"
    >
      <div className="mb-5">
        <SlashHeading className="mb-1 text-lg">
          <span id="services-title">Our Services</span>
        </SlashHeading>
        {subtitle && <p className="ml-5 text-sm text-[#444]">{subtitle}</p>}
      </div>
      <ul className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3.5">
        {services.map((s) => {
          const Icon = resolveIcon(s.icon, 'Camera');
          const cover = s.coverMediaId ? media[s.coverMediaId] : null;
          return (
            <li key={s.id}>
              <SmartLink
                href={s.ctaUrl || '/#contact'}
                className="group relative block h-[215px] overflow-hidden rounded-lg bg-[#222] text-white sm:h-[250px] lg:h-[260px]"
              >
                <Photo
                  media={cover}
                  variant="thumb"
                  alt=""
                  sizes="(min-width:1024px) 25vw, 50vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                />
                <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(0,0,0,.92),rgba(0,0,0,.02)_75%)]" />
                <div className="absolute inset-x-3 bottom-3.5 sm:inset-x-4">
                  <h3 className="mb-2 flex items-center gap-2 text-xs font-black uppercase sm:text-sm">
                    <span className="bg-brand grid h-7 w-7 shrink-0 place-items-center rounded sm:h-8 sm:w-8">
                      <Icon size={16} aria-hidden="true" />
                    </span>
                    {s.name}
                  </h3>
                  <p className="max-w-[85%] text-[11px] leading-snug text-[#eee] sm:text-xs">
                    {s.shortDescription}
                  </p>
                  <span
                    className="bg-brand absolute right-0 bottom-0 grid h-6 w-6 place-items-center rounded"
                    aria-hidden="true"
                  >
                    <ArrowRight size={14} />
                  </span>
                </div>
              </SmartLink>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
