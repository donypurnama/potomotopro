import { whatsappLink } from '@/lib/links';
import type { HomeData } from '@/services/public.service';
import { btnPrimary } from '@/components/ui/buttons';
import { Photo } from '@/components/ui/photo';

export function Cta({ home, site }: Pick<HomeData, 'home' | 'site'>) {
  const { cta } = home;
  return (
    <section id="contact" className="relative scroll-mt-20 overflow-hidden bg-[#101116] text-white">
      <Photo alt="" sizes="100vw" className="object-cover" />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,.15),rgba(0,0,0,.94)_48%)] max-lg:bg-black/80" />
      <div className="container-site relative grid min-h-[240px] items-center lg:grid-cols-[1fr_1.1fr]">
        <div className="py-9 lg:col-start-2 lg:border-l lg:border-white/75 lg:pl-10">
          <h2 className="mb-3 text-[clamp(28px,3.6vw,42px)] leading-[0.98] font-black uppercase italic">
            {cta.heading.map((line, i) => (
              <span key={i} className={`block ${line.accent ? 'text-brand' : ''}`}>
                {line.text}
              </span>
            ))}
          </h2>
          <p className="mb-5 max-w-[440px] text-sm leading-relaxed text-[#eee]">
            {cta.description}
          </p>
          <a
            href={whatsappLink(site.whatsapp.number, site.whatsapp.defaultMessage)}
            target="_blank"
            rel="noopener noreferrer"
            className={btnPrimary}
          >
            ↗ {cta.buttonLabel} <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </section>
  );
}
