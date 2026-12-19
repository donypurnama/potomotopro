import { resolveIcon } from '@/lib/icons';
import type { HomeData } from '@/services/public.service';
import { SlashHeading } from '@/components/ui/slash-heading';

export function CoreValues({ values }: Pick<HomeData, 'values'>) {
  if (values.length === 0) return null;
  return (
    <section className="container-site pb-4" aria-labelledby="values-title">
      <div className="bg-soft rounded-[9px] px-4 py-6 sm:px-6">
        <SlashHeading className="mb-6 justify-center text-base sm:text-lg">
          <span id="values-title">Our Core Values</span>
        </SlashHeading>
        <ul className="grid grid-cols-2 gap-y-6 md:grid-cols-3 lg:grid-cols-5 lg:gap-y-0">
          {values.map((v) => {
            const Icon = resolveIcon(v.icon, 'BadgeCheck');
            return (
              <li
                key={v.id}
                className="px-3 text-center last:max-sm:col-span-2 lg:border-r lg:border-[#c9c9ce] lg:px-4 lg:last:border-r-0"
              >
                <Icon
                  size={36}
                  strokeWidth={1.5}
                  className="text-brand mx-auto mb-2"
                  aria-hidden="true"
                />
                <h3 className="mb-1 text-base font-black">{v.title}</h3>
                <p className="text-[13px] leading-snug text-[#333]">{v.description}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
