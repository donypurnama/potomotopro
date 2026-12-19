import { expect, test } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } }); // pengunjung anonim

const VIEWPORTS = [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 820, height: 1180 },
  { name: 'desktop', width: 1440, height: 900 },
];

for (const vp of VIEWPORTS) {
  test(`${vp.name} ${vp.width}px: semua section tampil, tanpa scroll horizontal`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto('/');
    for (const heading of [
      /About Us/i,
      /Our Core Values/i,
      /in Numbers/i,
      /Our Services/i,
      /Our Clients/i,
    ]) {
      await expect(page.getByRole('heading', { name: heading }).first()).toBeVisible();
    }
    await expect(page.locator('#contact')).toBeAttached();
    await expect(page.getByRole('contentinfo')).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, 'lebar konten melebihi viewport').toBeLessThanOrEqual(0);
    await page.goto('/gallery');
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(0);
  });
}

test('mobile: menu hamburger membuka/menutup dan menavigasi; desktop: menu horizontal', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Buka menu' });
  await expect(toggle).toBeVisible();
  await expect(page.getByRole('link', { name: 'Gallery', exact: true })).toBeHidden();
  await toggle.click();
  await expect(page.getByRole('button', { name: 'Tutup menu' })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Buka menu' })).toBeVisible();
  await toggle.click();
  await page.getByRole('link', { name: 'Gallery', exact: true }).click();
  await expect(page).toHaveURL(/\/gallery$/);
  await expect(page.getByRole('button', { name: 'Buka menu' })).toBeVisible(); // menu menutup setelah navigasi

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Buka menu' })).toBeHidden();
  for (const label of ['Home', 'About Us', 'Service', 'Our Client', 'Gallery', 'Contact Us']) {
    await expect(
      page
        .getByRole('navigation', { name: 'Navigasi utama' })
        .getByRole('link', { name: label, exact: true }),
    ).toBeVisible();
  }
});

test('tautan kontak valid dan berasal dari pengaturan (bukan hardcode); sosial hanya bila diisi', async ({
  page,
}) => {
  await page.goto('/');
  const wa = await page.locator('a[href^="https://wa.me/"]').first().getAttribute('href');
  expect(wa).toMatch(/^https:\/\/wa\.me\/\d{8,15}(\?text=.+)?$/);
  expect(wa).toContain('6281234567890'); // diubah lewat admin pada content.spec
  await expect(page.locator('a[href="mailto:e2e@potomotopro.id"]')).toBeVisible();
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  await expect(page.locator('a[href="https://instagram.com/potomotopro"]')).toHaveAttribute(
    'rel',
    /noopener/,
  );
  await expect(page.locator('a[href*="facebook.com"]')).toHaveCount(0); // kosong = tidak ditampilkan
  // tautan eksternal tidak boleh membocorkan window.opener
  for (const a of await page.locator('a[target=_blank]').all())
    await expect(a).toHaveAttribute('rel', /noopener/);
});

test('SEO: title, description, canonical absolut, Open Graph, JSON-LD valid', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/POTOMOTOPRO/);
  expect(await page.locator('meta[name=description]').getAttribute('content')).toBeTruthy();
  expect(await page.locator('link[rel=canonical]').getAttribute('href')).toMatch(
    /^http:\/\/localhost:3100\/?$/,
  );
  expect(await page.locator('meta[property="og:title"]').getAttribute('content')).toBeTruthy();
  expect(await page.locator('html').getAttribute('lang')).toBe('en');
  expect(await page.locator('h1').count(), 'tepat satu <h1>').toBe(1);

  const ld = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').first().textContent()) ?? '{}',
  );
  expect(ld).toMatchObject({
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'POTOMOTOPRO',
  });
  expect(ld.email).toBe('e2e@potomotopro.id');
  expect(ld.sameAs).toEqual(['https://instagram.com/potomotopro']);

  await page.goto('/gallery');
  await expect(page).toHaveTitle('Gallery | POTOMOTOPRO');
  expect(await page.locator('link[rel=canonical]').getAttribute('href')).toBe(
    'http://localhost:3100/gallery',
  );
});

test('gambar punya alt; ikon dekoratif disembunyikan dari pembaca layar', async ({ page }) => {
  await page.goto('/gallery');
  const missing = await page.evaluate(
    () =>
      [...document.querySelectorAll('img')].filter((i) => i.getAttribute('alt') === null).length,
  );
  expect(missing).toBe(0);
  await expect(page.getByRole('button', { name: /^Buka foto:/ }).first()).toBeVisible();
  await page.goto('/');
  const svgNoHide = await page.evaluate(
    () =>
      [...document.querySelectorAll('svg')].filter(
        (s) =>
          !s.getAttribute('aria-hidden') &&
          !s.getAttribute('aria-label') &&
          !s.closest('[aria-hidden=true]'),
      ).length,
  );
  expect(svgNoHide, 'SVG tanpa aria-hidden/label').toBe(0);
});
