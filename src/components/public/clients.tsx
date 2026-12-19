import type { HomeData } from '@/services/public.service';
import { Photo } from '@/components/ui/photo';
import { SlashHeading } from '@/components/ui/slash-heading';

export function Clients({ clients, media }: Pick<HomeData, 'clients' | 'media'>) {
  if (clients.length === 0) return null; // bagian disembunyikan sampai admin mengaktifkan klien
  return (
    <section
      id="clients"
      className="scroll-mt-20 border-y border-[#eee] py-6"
      aria-labelledby="clients-title"
    >
      <div className="container-site flex flex-col gap-5 lg:flex-row lg:items-center lg:gap-8">
        <SlashHeading className="text-base whitespace-nowrap sm:text-lg">
          <span id="clients-title">Our Clients</span>
        </SlashHeading>
        <ul className="grid flex-1 grid-cols-2 items-center gap-x-6 gap-y-5 sm:grid-cols-3 lg:flex lg:flex-wrap lg:justify-around">
          {clients.map((c) => {
            const logo = c.logoMediaId ? media[c.logoMediaId] : null;
            const content = logo ? (
              <span className="relative block h-10 w-32">
                <Photo
                  media={logo}
                  variant="thumb"
                  alt={c.altText || c.name}
                  sizes="128px"
                  className="object-contain grayscale"
                />
              </span>
            ) : (
              <span className="text-[15px] font-black tracking-tight text-[#555]">{c.name}</span> // placeholder teks sampai logo diunggah
            );
            return (
              <li key={c.id} className="flex items-center justify-center">
                {c.websiteUrl ? (
                  <a
                    href={c.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={c.name}
                  >
                    {content}
                  </a>
                ) : (
                  content
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
