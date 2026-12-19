/** Tag cache data publik. Dipakai loader (public.service) dan invalidasi (Server Action). */
export const CACHE_TAGS = {
  pages: 'pages',
  settings: 'settings',
  services: 'services',
  clients: 'clients',
  coreValues: 'core_values',
  statistics: 'company_statistics',
  media: 'media',
  gallery: 'gallery',
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];
