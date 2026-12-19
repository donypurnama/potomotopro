import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

/** Setiap Server Action di bawah src/app/admin harus memanggil requireAdmin() sendiri
 *  atau lewat pembungkus yang memanggilnya (runForm/runMutation). */
describe('otorisasi Server Action admin (pemeriksaan statis)', () => {
  const files = walk('src/app/admin').filter((f) => f.endsWith('actions.ts'));

  it('menemukan file action', () => {
    expect(files.length).toBeGreaterThanOrEqual(8);
  });

  for (const file of files) {
    it(`${file}: semua fungsi ekspor terlindungi`, () => {
      const src = readFileSync(file, 'utf8');
      const isLoginAction = file.includes(`${path.sep}login${path.sep}`); // publik oleh desain (autentikasi)
      expect(src.startsWith("'use server'")).toBe(true);
      const parts = src.split(/export async function /).slice(1);
      expect(parts.length).toBeGreaterThan(0);
      for (const part of parts) {
        const name = part.slice(0, part.indexOf('('));
        const body = part.slice(
          0,
          part.search(/\nexport |\n$/) === -1 ? undefined : part.search(/\nexport |\n$/),
        );
        if (isLoginAction) continue;
        expect(
          /requireAdmin\(|runForm\(|runMutation\(/.test(body),
          `${name} tidak memanggil requireAdmin/runForm/runMutation`,
        ).toBe(true);
      }
    });
  }

  it('guard upload: admin -> Origin -> rate limit -> ukuran, berurutan', () => {
    const src = readFileSync('src/lib/auth/guard-upload.ts', 'utf8');
    const order = ['getAdminOrNull()', 'isSameOrigin(', 'isUploadLimited(', 'content-length'].map(
      (k) => src.indexOf(k),
    );
    expect(order.every((i) => i > -1)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it.each(['src/app/api/admin/upload/route.ts', 'src/app/api/admin/gallery/upload/route.ts'])(
    '%s memanggil guardAdminUpload sebelum membaca body',
    (file) => {
      const src = readFileSync(file, 'utf8');
      const iGuard = src.indexOf('guardAdminUpload(request)');
      expect(iGuard).toBeGreaterThan(-1);
      expect(iGuard).toBeLessThan(src.indexOf('request.formData()'));
    },
  );

  it('halaman admin memanggil requireAdmin()', () => {
    for (const f of walk('src/app/admin').filter(
      (x) => x.endsWith('page.tsx') && !x.includes('login'),
    )) {
      expect(readFileSync(f, 'utf8'), f).toContain('requireAdmin()');
    }
  });
});
