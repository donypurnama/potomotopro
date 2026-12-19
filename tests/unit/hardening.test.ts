import { afterEach, describe, expect, it, vi } from 'vitest';
import { sessionCookieName } from '@/lib/auth/cookie-name';
import { buildCsp, generateNonce } from '@/lib/csp';
import { formatLog } from '@/lib/logger';
import { buildOrganizationJsonLd, jsonLdString } from '@/lib/seo';
import { changePasswordSchema } from '@/lib/validation/auth';

afterEach(() => vi.unstubAllEnvs());

describe('CSP', () => {
  const csp = buildCsp('abc123', { upgradeInsecure: false });
  const dir = (name: string) => csp.split('; ').find((d) => d.startsWith(name + ' ')) ?? '';

  it('script hanya self + nonce + strict-dynamic; tanpa unsafe-inline/unsafe-eval', () => {
    expect(dir('script-src')).toBe("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(csp).not.toContain('unsafe-eval');
    expect(dir('script-src')).not.toContain('unsafe-inline');
    expect(dir('style-src')).not.toContain('unsafe-inline'); // elemen <style> wajib bernonce
  });
  it('mengunci objek, base, form, dan framing; tidak ada sumber pihak ketiga', () => {
    expect(dir('object-src')).toBe("object-src 'none'");
    expect(dir('frame-ancestors')).toBe("frame-ancestors 'none'");
    expect(dir('base-uri')).toBe("base-uri 'self'");
    expect(dir('form-action')).toBe("form-action 'self'");
    expect(csp).not.toMatch(/https?:\/\//);
    expect(dir('img-src')).toContain('blob:'); // pratinjau upload
  });
  it('upgrade-insecure-requests hanya bila diminta', () => {
    expect(csp).not.toContain('upgrade-insecure-requests');
    expect(buildCsp('x', { upgradeInsecure: true })).toContain('upgrade-insecure-requests');
  });
  it('nonce unik per panggilan, base64, cukup panjang', () => {
    const a = generateNonce();
    const b = generateNonce();
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[A-Za-z0-9+/=]{40,}$/);
  });
});

describe('nama cookie sesi', () => {
  it('prefiks __Host- hanya di produksi', () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(sessionCookieName()).toBe('__Host-ptp_session');
    vi.stubEnv('NODE_ENV', 'development');
    expect(sessionCookieName()).toBe('ptp_session');
  });
});

describe('logger', () => {
  it('JSON satu baris dengan ts/level/event; error diserialisasi dengan stack', () => {
    const line = formatLog('error', 'x_failed', { mediaId: 5 }, new Error('boom'));
    expect(line).not.toContain('\n');
    const o = JSON.parse(line);
    expect(o).toMatchObject({
      level: 'error',
      event: 'x_failed',
      mediaId: 5,
      error: { name: 'Error', message: 'boom' },
    });
    expect(o.error.stack).toContain('boom');
    expect(new Date(o.ts).toString()).not.toBe('Invalid Date');
  });
  it('menyamarkan field sensitif (juga yang bersarang)', () => {
    const o = JSON.parse(
      formatLog('info', 'e', {
        password: 'rahasia',
        user: { token: 't0k', name: 'A' },
        DATABASE_URL: 'mysql://u:p@h/d',
        list: [{ authorization: 'x' }],
      }),
    );
    expect(o.password).toBe('[REDACTED]');
    expect(o.user).toEqual({ token: '[REDACTED]', name: 'A' });
    expect(o.DATABASE_URL).toBe('[REDACTED]');
    expect(o.list[0].authorization).toBe('[REDACTED]');
    expect(JSON.stringify(o)).not.toMatch(/rahasia|t0k|mysql:\/\//);
  });
  it('tahan objek melingkar/dalam tanpa crash', () => {
    const a: Record<string, unknown> = { n: 1 };
    a.self = a;
    expect(() => formatLog('info', 'e', a)).not.toThrow();
  });
});

describe('JSON-LD', () => {
  const base = {
    baseUrl: 'https://potomotopro.co.id/',
    logoUrl: null,
    contact: { email: 'a@b.id', phone: '0811', address: '', city: 'Jakarta' },
    social: { instagram: '', facebook: '' },
  };
  it('null bila tidak ada email/telepon (tidak mengarang data bisnis)', () => {
    expect(
      buildOrganizationJsonLd({ ...base, contact: { ...base.contact, email: '', phone: '' } }),
    ).toBeNull();
  });
  it('Organization valid; url tanpa slash ganda; sameAs/address/logo hanya bila ada', () => {
    const o = buildOrganizationJsonLd(base)!;
    expect(o).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'POTOMOTOPRO',
      url: 'https://potomotopro.co.id',
      email: 'a@b.id',
    });
    expect(o).not.toHaveProperty('sameAs');
    expect(o).not.toHaveProperty('address');
    expect(o).not.toHaveProperty('logo');
    const full = buildOrganizationJsonLd({
      ...base,
      logoUrl: '/uploads/a.webp',
      contact: { ...base.contact, address: 'Jl. X' },
      social: { instagram: 'https://instagram.com/x', facebook: '' },
    })!;
    expect(full.logo).toBe('https://potomotopro.co.id/uploads/a.webp');
    expect(full.sameAs).toEqual(['https://instagram.com/x']);
    expect(full.address).toMatchObject({ '@type': 'PostalAddress', streetAddress: 'Jl. X' });
  });
  it('jsonLdString meng-escape < agar tidak bisa menutup <script>', () => {
    const s = jsonLdString({ name: '</script><script>alert(1)</script>' });
    expect(s).not.toContain('</script>');
    expect(JSON.parse(s).name).toBe('</script><script>alert(1)</script>');
  });
});

describe('changePasswordSchema', () => {
  const ok = {
    currentPassword: 'lama-lama-lama',
    newPassword: 'baru-baru-baru-1',
    confirmPassword: 'baru-baru-baru-1',
  };
  it('valid', () => expect(changePasswordSchema.safeParse(ok).success).toBe(true));
  it('menolak: terlalu pendek, konfirmasi beda, sama dengan lama, kosong', () => {
    const err = (o: object) =>
      changePasswordSchema.safeParse({ ...ok, ...o }).error?.issues.map((i) => i.path.join('.'));
    expect(err({ newPassword: 'pendek', confirmPassword: 'pendek' })).toContain('newPassword');
    expect(err({ confirmPassword: 'beda-beda-beda-1' })).toContain('confirmPassword');
    expect(err({ newPassword: ok.currentPassword, confirmPassword: ok.currentPassword })).toContain(
      'newPassword',
    );
    expect(err({ currentPassword: '' })).toContain('currentPassword');
  });
});
