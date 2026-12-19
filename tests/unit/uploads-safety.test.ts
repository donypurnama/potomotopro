import { describe, expect, it } from 'vitest';
import { sniffImage } from '@/lib/image/sniff';
import { resolveInside } from '@/lib/storage';
import { isSameOrigin } from '@/lib/auth/origin';

describe('resolveInside (path traversal)', () => {
  it('menerima path di dalam root', () => {
    expect(resolveInside('/var/up', '2026/12/a.webp')).toBe('/var/up/2026/12/a.webp');
  });
  it.each(['../etc/passwd', '2026/../../x', '/etc/passwd', 'a\0b.webp', '..', ''])(
    'menolak %j',
    (p) => {
      expect(() => resolveInside('/var/up', p)).toThrow();
    },
  );
});

describe('sniffImage', () => {
  it('mengenali JPEG/PNG/WebP dari magic bytes dan menolak lainnya', () => {
    expect(sniffImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))?.mime).toBe('image/jpeg');
    expect(sniffImage(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]))?.mime).toBe(
      'image/png',
    );
    expect(
      sniffImage(Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP')]))?.mime,
    ).toBe('image/webp');
    expect(sniffImage(Buffer.from('GIF89a'))).toBeNull();
    expect(sniffImage(Buffer.from('<svg'))).toBeNull();
    expect(sniffImage(Buffer.alloc(0))).toBeNull();
  });
});

describe('isSameOrigin', () => {
  const req = (headers: Record<string, string>) =>
    new Request('http://localhost:3000/api/admin/upload', { method: 'POST', headers });
  it('menerima Origin yang sama dengan APP_URL atau Host', () => {
    expect(isSameOrigin(req({ origin: 'http://localhost:3000' }))).toBe(true);
    expect(isSameOrigin(req({ origin: 'https://situs.id', host: 'situs.id' }))).toBe(true);
  });
  it('menolak tanpa Origin, Origin asing, atau Origin rusak', () => {
    expect(isSameOrigin(req({}))).toBe(false);
    expect(isSameOrigin(req({ origin: 'https://evil.example' }))).toBe(false);
    expect(isSameOrigin(req({ origin: 'bukan-url' }))).toBe(false);
  });
});
