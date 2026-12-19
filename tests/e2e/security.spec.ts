import { expect, test } from '@playwright/test';
import { expectNoCspViolations, file, jpeg, listUploadFiles } from './helpers';

test('header keamanan, CSP bernonce unik per request, semua <script> bernonce', async ({
  request,
}) => {
  const a = await request.get('/');
  const b = await request.get('/');
  const h = a.headers();
  expect(h['x-content-type-options']).toBe('nosniff');
  expect(h['x-frame-options']).toBe('SAMEORIGIN');
  expect(h['referrer-policy']).toBe('strict-origin-when-cross-origin');
  expect(h['permissions-policy']).toContain('camera=()');
  expect(h['x-powered-by']).toBeUndefined();

  const csp = h['content-security-policy']!;
  const nonceA = csp.match(/'nonce-([^']+)'/)?.[1];
  const nonceB = b.headers()['content-security-policy']!.match(/'nonce-([^']+)'/)?.[1];
  expect(nonceA && nonceB && nonceA !== nonceB, 'nonce berbeda tiap request').toBeTruthy();
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toContain("object-src 'none'");
  expect(csp).not.toMatch(/unsafe-eval|script-src[^;]*unsafe-inline/);

  const html = await a.text();
  const scripts = [...html.matchAll(/<script\b([^>]*)>/g)]
    .map((m) => m[1]!)
    .filter((attrs) => !/application\/ld\+json/.test(attrs));
  expect(scripts.length).toBeGreaterThan(0);
  for (const attrs of scripts) expect(attrs, '<script> tanpa nonce').toContain(`nonce="${nonceA}"`);
});

test('halaman publik & admin berjalan tanpa pelanggaran CSP (termasuk lightbox, upload, dialog)', async ({
  page,
}) => {
  const problems = await expectNoCspViolations(page, async () => {
    for (const p of [
      '/',
      '/gallery',
      '/gallery/wedding',
      '/admin',
      '/admin/services',
      '/admin/gallery',
      '/admin/gallery/new',
      '/admin/settings',
      '/admin/pages/home',
      '/admin/profile',
    ]) {
      await page.goto(p);
      await page.waitForLoadState('networkidle');
    }
    await page.goto('/gallery');
    await page
      .getByRole('button', { name: /^Buka foto:/ })
      .first()
      .click();
    await expect(page.locator('dialog[open]')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.goto('/admin/gallery/new');
    await page.locator('input[type=file]').setInputFiles(file('csp.jpg', await jpeg(300, 200, 5)));
    await expect(page.locator('li[data-state] img')).toHaveCount(1); // pratinjau blob: + style inline
    await page.goto('/admin/gallery');
    await page.waitForLoadState('networkidle'); // tunggu hidrasi sebelum klik
    await page.getByRole('button', { name: 'Hapus' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('404 bermerek dengan status benar dan noindex (publik dan admin)', async ({
  request,
  page,
}) => {
  const res = await request.get('/halaman-yang-tidak-ada');
  expect(res.status()).toBe(404);
  const html = await res.text();
  expect(html).toContain('Halaman tidak ditemukan');
  expect(html).toMatch(/<meta name="robots" content="noindex/);
  expect(html).toContain('POTOMOTOPRO'); // memakai layout publik (header/footer)

  const r2 = await page.goto('/admin/tidak-ada');
  expect(r2!.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Halaman tidak ditemukan' })).toBeVisible();
  expect((await request.get('/admin/login')).headers()['x-robots-tag']).toContain('noindex');
});

test('file asli (_private) dan path traversal tidak dapat diakses publik', async ({ request }) => {
  const files = listUploadFiles();
  const original = files.find((f) => f.startsWith('_private/'));
  expect(original, 'ada file asli yang tersimpan (KEEP_ORIGINALS)').toBeTruthy();
  expect((await request.get(`/uploads/${original}`)).status()).toBe(404);
  for (const p of [
    '/uploads/../../etc/passwd',
    '/uploads/%2e%2e/%2e%2e/etc/passwd',
    '/uploads/_private/x.webp',
    '/uploads/.env',
    '/uploads/2026/01/a.php',
  ]) {
    expect((await request.get(p)).status(), p).toBe(404);
  }
  const variant = files.find((f) => f.endsWith('-opt.webp'))!;
  const ok = await request.get(`/uploads/${variant}`);
  expect(ok.status()).toBe(200);
  expect(ok.headers()['content-type']).toBe('image/webp');
  expect(ok.headers()['cache-control']).toContain('immutable');
  expect(ok.headers()['x-content-type-options']).toBe('nosniff');
});

test('upload: Origin asing ditolak 403 (CSRF) dan file bukan-gambar 422, walau sesi valid', async ({
  request,
}) => {
  const img = file('a.jpg', await jpeg(100, 100));
  const evil = await request.post('/api/admin/upload', {
    headers: { origin: 'https://evil.example' },
    multipart: { file: img },
  });
  expect(evil.status()).toBe(403);
  const noOrigin = await request.post('/api/admin/gallery/upload', { multipart: { file: img } });
  expect(noOrigin.status()).toBe(403);
  const bad = await request.post('/api/admin/upload', {
    headers: { origin: 'http://localhost:3100' },
    multipart: { file: file('x.jpg', Buffer.from('<?php ?>')) },
  });
  expect(bad.status()).toBe(422);
  expect((await bad.json()).error).toMatch(/bukan gambar/);
});

test('robots.txt menutup /admin dan /api; sitemap tidak memuat /admin', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('Disallow: /admin');
  expect(robots).toContain('Disallow: /api/');
  expect(robots).toContain('Sitemap: http://localhost:3100/sitemap.xml');
  expect(await (await request.get('/sitemap.xml')).text()).not.toContain('/admin');
});
