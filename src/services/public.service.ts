import { unstable_cache } from 'next/cache';
import { and, asc, eq } from 'drizzle-orm';
import type { z } from 'zod';
import { getDb } from '@/db';
import { CACHE_TAGS } from '@/lib/cache-tags';
import { clients, companyStatistics, coreValues, pages, services, settings } from '@/db/schema';
import { DEFAULT_ABOUT, DEFAULT_HOME, DEFAULT_SETTINGS } from '@/lib/defaults';
import {
  aboutContentSchema,
  homeContentSchema,
  settingsSchemas,
  type AboutContent,
  type HomeContent,
  type SettingKey,
} from '@/lib/validation/content';
import { parseOrDefault } from '@/lib/validation/parse';
import { getMediaMap, type MediaMap } from './media.service';

export { CACHE_TAGS };

type Settings = { [K in SettingKey]: z.infer<(typeof settingsSchemas)[K]> };

async function loadSettingsRaw(): Promise<Settings> {
  const rows = await getDb().select().from(settings);
  const byKey = new Map(rows.map((r) => [r.settingKey, r.value]));
  const out = {} as Settings;
  for (const key of Object.keys(settingsSchemas) as SettingKey[]) {
    // @ts-expect-error — penugasan per-kunci; tipe gabungan tidak dapat dipersempit TypeScript
    out[key] = parseOrDefault(
      settingsSchemas[key],
      byKey.get(key),
      DEFAULT_SETTINGS[key],
      `settings.${key}`,
    );
  }
  return out;
}

export type SiteSettings = Settings & { media: MediaMap };

export async function loadSiteSettings(): Promise<SiteSettings> {
  const s = await loadSettingsRaw();
  const mediaMap = await getMediaMap([s.site.logoMediaId, s.site.faviconMediaId, s.site.ogMediaId]);
  return { ...s, media: mediaMap };
}

export type HomeData = {
  site: SiteSettings;
  home: HomeContent;
  about: AboutContent;
  values: Array<{ id: number; title: string; description: string; icon: string | null }>;
  stats: Array<{
    id: number;
    value: string;
    label: string;
    description: string | null;
    icon: string | null;
  }>;
  services: Array<{
    id: number;
    name: string;
    slug: string;
    shortDescription: string;
    icon: string | null;
    coverMediaId: number | null;
    ctaUrl: string | null;
  }>;
  clients: Array<{
    id: number;
    name: string;
    websiteUrl: string | null;
    altText: string;
    logoMediaId: number | null;
  }>;
  media: MediaMap;
};

/** Hanya konten published/active, terurut sort_order. */
export async function loadHomeData(): Promise<HomeData> {
  const db = getDb();
  const [site, pageRows, valueRows, statRows, serviceRows, clientRows] = await Promise.all([
    loadSiteSettings(),
    db.select().from(pages),
    db
      .select()
      .from(coreValues)
      .where(eq(coreValues.isActive, true))
      .orderBy(asc(coreValues.sortOrder), asc(coreValues.id)),
    db
      .select()
      .from(companyStatistics)
      .where(eq(companyStatistics.isActive, true))
      .orderBy(asc(companyStatistics.sortOrder), asc(companyStatistics.id)),
    db
      .select()
      .from(services)
      .where(eq(services.status, 'published'))
      .orderBy(asc(services.sortOrder), asc(services.id)),
    db
      .select()
      .from(clients)
      .where(and(eq(clients.isActive, true)))
      .orderBy(asc(clients.sortOrder), asc(clients.id)),
  ]);

  const page = (key: string) => pageRows.find((p) => p.pageKey === key)?.content;
  const home = parseOrDefault(homeContentSchema, page('home'), DEFAULT_HOME, 'pages.home');
  const about = parseOrDefault(aboutContentSchema, page('about'), DEFAULT_ABOUT, 'pages.about');

  const media = await getMediaMap([
    home.heroMediaId,
    about.photoMediaId,
    ...serviceRows.map((s) => s.coverMediaId),
    ...clientRows.map((c) => c.logoMediaId),
  ]);

  return {
    site,
    home,
    about,
    values: valueRows.map((v) => ({
      id: v.id,
      title: v.title,
      description: v.description,
      icon: v.icon,
    })),
    stats: statRows.map((s) => ({
      id: s.id,
      value: s.value,
      label: s.label,
      description: s.description,
      icon: s.icon,
    })),
    services: serviceRows.map((s) => ({
      id: s.id,
      name: s.name,
      slug: s.slug,
      shortDescription: s.shortDescription,
      icon: s.icon,
      coverMediaId: s.coverMediaId,
      ctaUrl: s.ctaUrl,
    })),
    clients: clientRows.map((c) => ({
      id: c.id,
      name: c.name,
      websiteUrl: c.websiteUrl,
      altText: c.altText,
      logoMediaId: c.logoMediaId,
    })),
    media,
  };
}

const ALL_TAGS = Object.values(CACHE_TAGS);

export const getSiteSettings = unstable_cache(loadSiteSettings, ['site-settings'], {
  tags: [CACHE_TAGS.settings, CACHE_TAGS.media],
});

export const getHomeData = unstable_cache(loadHomeData, ['home-data'], { tags: ALL_TAGS });
