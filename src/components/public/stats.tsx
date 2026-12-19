import { resolveIcon } from '@/lib/icons';
import type { HomeData } from '@/services/public.service';
import { Photo } from '@/components/ui/photo';
import { SlashHeading } from '@/components/ui/slash-heading';

export function Stats({ stats }: Pick<HomeData, 'stats'>) {
  if (stats.length === 0) return null;
  return (
    <section
      className="relative mt-6 overflow-hidden bg-[#101116] text-white"
      aria-labelledby="stats-title"
    >
      <Photo alt="" sizes="100vw" className="object-cover object-left opacity-60" />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,.38),rgba(7,8,12,.96)_38%)] max-lg:bg-[linear-gradient(90deg,rgba(0,0,0,.82),rgba(7,8,12,.85))]" />
      <div className="container-site relative flex justify-end py-8">
        <div className="w-full lg:w-[68%]">
          <SlashHeading className="mb-5 text-base sm:text-lg">
            <span id="stats-title">Potomotopro in Numbers</span>
          </SlashHeading>
          <ul className="grid gap-5 md:grid-cols-3 md:gap-0">
            {stats.map((s) => {
              const Icon = resolveIcon(s.icon, 'Star');
              return (
                <li
                  key={s.id}
                  className="flex items-center gap-4 md:border-r md:border-[#777] md:px-5 md:first:pl-0 md:last:border-r-0"
                >
                  <Icon
                    size={36}
                    strokeWidth={1.5}
                    className="text-brand shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <strong className="block text-2xl leading-tight">{s.value}</strong>
                    <span className="text-[13px] leading-snug text-[#ddd]">{s.label}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
