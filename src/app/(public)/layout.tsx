import type { Metadata } from 'next';
import { Footer } from '@/components/public/footer';
import { Header } from '@/components/public/header';
import { getEnv } from '@/lib/env';
import { buildOrganizationJsonLd, jsonLdString } from '@/lib/seo';
import { getSiteSettings } from '@/services/public.service';
import { montserrat } from '../fonts';
import '../globals.css';

// Dirender per request (data diambil dari cache bertag), sehingga `next build` tidak butuh database.
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSiteSettings();
  const og = s.site.ogMediaId ? s.media[s.site.ogMediaId] : null;
  const favicon = s.site.faviconMediaId ? s.media[s.site.faviconMediaId] : null;
  return {
    metadataBase: new URL(getEnv().APP_URL),
    title: { default: s.site.title, template: '%s | POTOMOTOPRO' },
    description: s.site.metaDescription,
    alternates: { canonical: '/' },
    openGraph: {
      type: 'website',
      siteName: 'POTOMOTOPRO',
      title: s.site.title,
      description: s.site.metaDescription,
      url: '/',
      images: og ? [{ url: og.optimizedUrl, width: og.width, height: og.height }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: s.site.title,
      description: s.site.metaDescription,
    },
    icons: favicon ? { icon: favicon.thumbUrl } : undefined,
  };
}

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const site = await getSiteSettings();
  const logo = site.site.logoMediaId ? (site.media[site.site.logoMediaId] ?? null) : null;
  const base = getEnv().APP_URL;
  const jsonLd = buildOrganizationJsonLd({
    baseUrl: base,
    logoUrl: logo?.optimizedUrl,
    contact: site.contact,
    social: site.social,
  });

  return (
    <html lang="en" className={montserrat.variable}>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-bold"
        >
          Lewati ke konten utama
        </a>
        <Header logo={logo} tagline={site.site.tagline} />
        <main id="main">{children}</main>
        <Footer site={site} />
        {jsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }}
          />
        )}
      </body>
    </html>
  );
}
