import { expect, test } from '@playwright/test';
import { E2E } from './constants';

test.use({ storageState: { cookies: [], origins: [] } }); // pengunjung anonim

async function login(page: import('@playwright/test').Page, password = E2E.admin.password) {
  await page.goto('/admin/login');
  await page.getByLabel('Email').fill(E2E.admin.email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Masuk' }).click();
}

test('semua halaman admin mengarahkan pengunjung ke login', async ({ page }) => {
  for (const p of [
    '/admin',
    '/admin/gallery',
    '/admin/gallery/new',
    '/admin/services',
    '/admin/settings',
    '/admin/pages/home',
    '/admin/profile',
    '/admin/tidak-ada',
  ]) {
    await page.goto(p);
    await expect(page, p).toHaveURL(/\/admin\/login$/);
  }
});

test('login salah menampilkan pesan umum dan tidak membuat sesi', async ({ page, context }) => {
  await login(page, 'password-salah-sekali');
  await expect(
    page.getByRole('alert').filter({ hasText: 'Email atau password salah' }),
  ).toBeVisible();
  expect((await context.cookies()).some((c) => c.name.includes('ptp_session'))).toBe(false);
});

test('login benar: cookie aman, dashboard, login ulang dialihkan; logout mematikan sesi di server', async ({
  page,
  context,
  browser,
}) => {
  await login(page);
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole('heading', { name: /Selamat datang/ })).toBeVisible();

  const cookie = (await context.cookies()).find((c) => c.name === '__Host-ptp_session')!;
  expect(cookie, 'cookie __Host-ptp_session (prefiks produksi)').toBeTruthy();
  expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: 'Lax', path: '/' });
  expect(cookie.value.length).toBeGreaterThan(40);

  await page.goto('/admin/login');
  await expect(page).toHaveURL(/\/admin$/); // sudah login

  await page.getByRole('button', { name: 'Keluar' }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.goto('/admin/services');
  await expect(page).toHaveURL(/\/admin\/login$/);

  // Token lama yang dicuri/disalin tidak berlaku lagi (sesi dihapus di server, bukan sekadar cookie dihapus).
  const replay = await browser.newContext({ storageState: { cookies: [cookie], origins: [] } });
  const p2 = await replay.newPage();
  await p2.goto('/admin');
  await expect(p2).toHaveURL(/\/admin\/login$/);
  await replay.close();
});

test('endpoint upload tanpa sesi ditolak 401', async ({ request }) => {
  const res = await request.post('/api/admin/upload', {
    headers: { origin: 'http://localhost:3100' },
    multipart: { file: { name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('x') } },
  });
  expect(res.status()).toBe(401);
  const res2 = await request.post('/api/admin/gallery/upload', {
    headers: { origin: 'http://localhost:3100' },
    multipart: { file: { name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('x') } },
  });
  expect(res2.status()).toBe(401);
});
