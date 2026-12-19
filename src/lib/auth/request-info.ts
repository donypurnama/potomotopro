import { headers } from 'next/headers';

/**
 * IP klien. Di produksi Nginx WAJIB menimpa X-Real-IP (proxy_set_header X-Real-IP $remote_addr)
 * sehingga klien tidak bisa memalsukannya.
 */
export async function getClientInfo(): Promise<{ ip: string; userAgent: string | null }> {
  const h = await headers();
  const ip = h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  return { ip: ip.slice(0, 64), userAgent: h.get('user-agent') };
}
