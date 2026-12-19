import { About } from '@/components/public/about';
import { Clients } from '@/components/public/clients';
import { CoreValues } from '@/components/public/core-values';
import { Cta } from '@/components/public/cta';
import { Hero } from '@/components/public/hero';
import { Services } from '@/components/public/services';
import { Stats } from '@/components/public/stats';
import { getHomeData } from '@/services/public.service';

export default async function HomePage() {
  const data = await getHomeData();
  return (
    <>
      <Hero home={data.home} media={data.media} />
      <About about={data.about} media={data.media} />
      <CoreValues values={data.values} />
      <Stats stats={data.stats} />
      <Services services={data.services} media={data.media} subtitle={data.home.servicesSubtitle} />
      <Clients clients={data.clients} media={data.media} />
      <Cta home={data.home} site={data.site} />
    </>
  );
}
