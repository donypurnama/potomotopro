import { expect, test } from '@playwright/test';
import { E2E } from './constants';

// Dijalankan TERAKHIR (nama berkas): mengganti password mematikan sesi lain milik akun ini.
test.use({ storageState: { cookies: [], origins: [] } });

async function login(page: import('@playwright/test').Page, password: string) {
  await page.goto('/admin/login');
  await page.getByLabel('Email').fill(E2E.admin.email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Masuk' }).click();
}
const NEW = 'password-e2e-baru-789';

test('ganti password: validasi, sesi lain dihentikan, password lama tidak berlaku, lalu dipulihkan', async ({
  browser,
}) => {
  const mainCtx = await browser.newContext();
  const otherCtx = await browser.newContext();
  const main = await mainCtx.newPage();
  const other = await otherCtx.newPage();
  await login(main, E2E.admin.password);
  await login(other, E2E.admin.password);
  await expect(other).toHaveURL(/\/admin$/);

  await main.goto('/admin/profile');
  const submit = main.getByRole('button', { name: 'Ganti password' });
  await main.getByLabel('Password saat ini').fill('salah-salah-salah');
  await main.getByLabel(/^Password baru/).fill(NEW);
  await main.getByLabel('Ulangi password baru').fill(NEW);
  await submit.click();
  await expect(main.getByText('Password saat ini salah').first()).toBeVisible();

  await main.getByLabel('Password saat ini').fill(E2E.admin.password);
  await main.getByLabel('Ulangi password baru').fill('tidak-sama-sama-1');
  await submit.click();
  await expect(main.getByText('Konfirmasi password tidak sama')).toBeVisible();

  await main.getByLabel(/^Password baru/).fill('pendek');
  await main.getByLabel('Ulangi password baru').fill('pendek');
  await submit.click();
  await expect(main.getByText('minimal 12 karakter')).toBeVisible();

  await main.getByLabel(/^Password baru/).fill(NEW);
  await main.getByLabel('Ulangi password baru').fill(NEW);
  await submit.click();
  await expect(
    main.getByRole('status').filter({ hasText: 'Perubahan berhasil disimpan' }),
  ).toBeVisible();

  await main.goto('/admin/services');
  await expect(main).toHaveURL(/\/admin\/services$/); // sesi ini tetap hidup
  await other.goto('/admin/services');
  await expect(other).toHaveURL(/\/admin\/login$/); // sesi lain dimatikan

  const fresh = await (await browser.newContext()).newPage();
  await login(fresh, E2E.admin.password);
  await expect(
    fresh.getByRole('alert').filter({ hasText: 'Email atau password salah' }),
  ).toBeVisible(); // lama tidak berlaku
  await login(fresh, NEW);
  await expect(fresh).toHaveURL(/\/admin$/);

  // pulihkan agar run berikutnya/pengembang lain tidak terkunci di password uji
  await main.goto('/admin/profile');
  await main.getByLabel('Password saat ini').fill(NEW);
  await main.getByLabel(/^Password baru/).fill(E2E.admin.password);
  await main.getByLabel('Ulangi password baru').fill(E2E.admin.password);
  await submit.click();
  await expect(
    main.getByRole('status').filter({ hasText: 'Perubahan berhasil disimpan' }),
  ).toBeVisible();
  await Promise.all([mainCtx.close(), otherCtx.close(), fresh.context().close()]);
});
