import { getEnv } from '@/lib/env';

/**
 * Proteksi CSRF untuk Route Handler (Server Action sudah dicek Next.js).
 * Origin wajib ada dan harus sama dengan host aplikasi (APP_URL atau header Host).
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    return false;
  }
  const allowed = new Set<string>([new URL(getEnv().APP_URL).host]);
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (host) allowed.add(host);
  return allowed.has(originHost);
}
