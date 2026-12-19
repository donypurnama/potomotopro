/**
 * Content Security Policy berbasis nonce (dibuat per request oleh proxy.ts).
 * - script-src: hanya 'self' + nonce (+ 'strict-dynamic' agar chunk yang dimuat skrip bernonce boleh jalan).
 * - style-src: elemen <style> wajib bernonce; atribut style="" (next/image, progress bar) diizinkan lewat style-src-attr.
 * - Tidak ada frame/objek/embed pihak ketiga; formulir hanya ke origin sendiri.
 */
export function buildCsp(nonce: string, opts: { upgradeInsecure: boolean }): string {
  const directives = [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    `style-src 'self' 'nonce-${nonce}'`,
    `style-src-attr 'unsafe-inline'`,
    `img-src 'self' data: blob:`,
    `font-src 'self'`,
    `connect-src 'self'`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
  ];
  if (opts.upgradeInsecure) directives.push('upgrade-insecure-requests');
  return directives.join('; ');
}

export function generateNonce(): string {
  return btoa(crypto.randomUUID());
}
