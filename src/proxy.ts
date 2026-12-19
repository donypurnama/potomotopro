import { NextResponse, type NextRequest } from 'next/server';
import { sessionCookieName } from '@/lib/auth/cookie-name';
import { buildCsp, generateNonce } from '@/lib/csp';

/**
 * 1) Optimistic redirect untuk /admin/* tanpa cookie (tanpa DB). Keamanan sebenarnya ada di
 *    requireAdmin() pada setiap page/action/handler.
 * 2) CSP bernonce di produksi untuk semua halaman HTML.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAdminArea = pathname === '/admin' || pathname.startsWith('/admin/');
  if (isAdminArea && pathname !== '/admin/login' && !request.cookies.has(sessionCookieName())) {
    return NextResponse.redirect(new URL('/admin/login', request.url));
  }

  if (process.env.NODE_ENV !== 'production') return NextResponse.next(); // dev butuh eval/HMR

  const nonce = generateNonce();
  const csp = buildCsp(nonce, {
    upgradeInsecure: process.env.APP_URL?.startsWith('https://') ?? false,
  });
  const headers = new Headers(request.headers);
  headers.set('x-nonce', nonce);
  headers.set('Content-Security-Policy', csp); // Next membaca nonce dari header request ini
  const response = NextResponse.next({ request: { headers } });
  response.headers.set('Content-Security-Policy', csp);
  return response;
}

export const config = {
  matcher: [
    {
      source:
        '/((?!api|_next/static|_next/image|favicon.ico|icon.svg|robots.txt|sitemap.xml|uploads).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
