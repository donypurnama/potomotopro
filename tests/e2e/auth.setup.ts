import { test as setup } from '@playwright/test';
import { E2E } from './constants';

// Login sekali; sesi dipakai bersama oleh semua spesifikasi (kecuali yang menguji login itu sendiri).
setup('login admin', async ({ page }) => {
  await page.goto('/admin/login');
  await page.getByLabel('Email').fill(E2E.admin.email);
  await page.getByLabel('Password').fill(E2E.admin.password);
  await page.getByRole('button', { name: 'Masuk' }).click();
  await page.waitForURL('**/admin');
  await page.context().storageState({ path: E2E.authFile });
});
