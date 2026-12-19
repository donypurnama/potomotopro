import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Metadata (title/description/OG) selalu ada di <head> awal untuk SEMUA klien, bukan di-stream setelahnya.
  // Aman bagi mesin pencari, pratinjau tautan, dan audit; biayanya kecil karena data metadata ter-cache.
  htmlLimitedBots: /.*/,
  // Kunci root ke folder project (ada package-lock.json lain di folder induk).
  turbopack: { root: import.meta.dirname },
  serverExternalPackages: ['sharp', '@node-rs/argon2'],
  async headers() {
    return [
      { source: '/admin/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
