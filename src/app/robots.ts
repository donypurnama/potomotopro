import type { MetadataRoute } from 'next';
import { getEnv } from '@/lib/env';

// Dibaca saat runtime: URL sitemap harus mengikuti APP_URL server, bukan nilai saat build.
export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  const base = getEnv().APP_URL.replace(/\/$/, '');
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api/'] }],
    sitemap: `${base}/sitemap.xml`,
  };
}
