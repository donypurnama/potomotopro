import { expect, test } from '@playwright/test';
import { file, jpeg } from './helpers';

const flash = (page: import('@playwright/test').Page, text: string) =>
  expect(page.getByRole('status').filter({ hasText: text })).toBeVisible();
const row = (page: import('@playwright/test').Page, text: string) =>
  page.getByRole('row').filter({ hasText: text });
const confirmDelete = async (page: import('@playwright/test').Page) => {
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Ya, hapus' }).click();
};

test.describe.configure({ mode: 'serial' });

test('layanan: validasi menjaga isian, tambah + cover, tampil di publik seketika, unpublish, urutan, hapus', async ({
  page,
  request,
}) => {
  await page.goto('/admin/services');
  await page.getByLabel('Slug').fill('slug-diketik');
  await page.getByRole('button', { name: 'Tambah layanan' }).click();
  await expect(page.getByText('Nama layanan wajib diisi')).toBeVisible();
  await expect(page.getByLabel('Slug')).toHaveValue('slug-diketik'); // isian tidak hilang

  await page.getByLabel('Nama layanan').fill('E2E Layanan Drone');
  await page.getByLabel('Slug').fill('');
  await page.getByLabel('Deskripsi singkat').fill('Deskripsi uji e2e');
  await page
    .locator('input[type=file]')
    .setInputFiles(file('cover.jpg', await jpeg(2400, 1350, 3)));
  await expect(page.locator('input[name=coverMediaId]')).not.toHaveValue('');
  await page.getByRole('button', { name: 'Tambah layanan' }).click();
  await flash(page, 'Data berhasil ditambahkan');

  const html = await (await request.get('/')).text();
  expect(html).toContain('E2E Layanan Drone');
  const thumb = html.match(/\/uploads\/[^"']+?-thumb\.webp/)?.[0];
  expect(thumb, 'kartu memakai thumbnail').toBeTruthy();
  const img = await request.get(thumb!);
  expect(img.status()).toBe(200);
  expect(img.headers()['content-type']).toBe('image/webp');

  // Tunggu perubahan state di DOM (bukan banner: banner aksi sebelumnya masih tampil di URL yang sama).
  const svc = row(page, 'E2E Layanan Drone');
  await svc.getByRole('button', { name: 'Unpublish', exact: true }).click();
  await expect(svc.getByRole('button', { name: 'Publish', exact: true })).toBeVisible();
  expect(await (await request.get('/')).text()).not.toContain('E2E Layanan Drone');
  await svc.getByRole('button', { name: 'Publish', exact: true }).click();
  await expect(svc.getByRole('button', { name: 'Unpublish', exact: true })).toBeVisible();
  expect(await (await request.get('/')).text()).toContain('E2E Layanan Drone');

  const names = () => page.locator('tbody tr p.font-bold').allTextContents();
  const total = (await names()).length;
  await svc.getByRole('button', { name: /Geser ke atas/ }).click();
  await expect.poll(async () => (await names()).indexOf('E2E Layanan Drone')).toBe(total - 2);

  await row(page, 'E2E Layanan Drone').getByRole('button', { name: 'Hapus' }).click();
  await confirmDelete(page);
  await flash(page, 'Data berhasil dihapus');
  expect(await (await request.get('/')).text()).not.toContain('E2E Layanan Drone');
  expect((await request.get(thumb!)).status(), 'file cover ikut terhapus dari disk').toBe(404);
});

test('pengaturan: validasi WhatsApp dan URL berbahaya; perubahan langsung tampil di publik', async ({
  page,
  request,
}) => {
  await page.goto('/admin/settings');
  await page.getByLabel('Nomor WhatsApp').fill('+62 812');
  await page.getByRole('button', { name: 'Simpan pengaturan' }).click();
  await expect(page.getByText('format internasional')).toBeVisible();

  await page.getByLabel('Nomor WhatsApp').fill('6281234567890');
  await page.getByLabel('Email').fill('e2e@potomotopro.id');
  await page.getByLabel('Instagram').fill('javascript:alert(1)');
  await page.getByRole('button', { name: 'Simpan pengaturan' }).click();
  await expect(page.getByText('URL harus diawali http')).toBeVisible();

  await page.getByLabel('Instagram').fill('https://instagram.com/potomotopro');
  await page.getByRole('button', { name: 'Simpan pengaturan' }).click();
  await flash(page, 'Perubahan berhasil disimpan');
  const html = await (await request.get('/')).text();
  expect(html).toContain('e2e@potomotopro.id');
  expect(html).toContain('wa.me/6281234567890');
  expect(html).toContain('instagram.com/potomotopro');
});

test('editor Home: hero, CTA, dan tombol showreel berubah di publik', async ({ page, request }) => {
  await page.goto('/admin/pages/home');
  await page.getByLabel('Eyebrow (teks kecil di atas judul)').fill('Eyebrow E2E');
  await page.locator('[name="headline.0.text"]').fill('JUDUL E2E');
  await page.locator('[name="cta.buttonLabel"]').fill('Hubungi E2E');
  await page.locator('[name="secondaryCta.label"]').fill('Showreel');
  await page.locator('[name="secondaryCta.url"]').fill('https://youtu.be/abc');
  await page.getByRole('button', { name: 'Simpan perubahan' }).click();
  await flash(page, 'Perubahan berhasil disimpan');
  const html = await (await request.get('/')).text();
  for (const t of ['Eyebrow E2E', 'JUDUL E2E', 'Hubungi E2E', 'https://youtu.be/abc'])
    expect(html).toContain(t);
});

test('klien: logo palsu ditolak server; klien aktif memunculkan section Clients', async ({
  page,
  request,
}) => {
  await page.goto('/admin/clients');
  await page
    .locator('input[type=file]')
    .setInputFiles(file('palsu.jpg', Buffer.from('<?php system($_GET[0]); ?>')));
  await expect(page.getByText('bukan gambar')).toBeVisible();
  await expect(page.locator('input[name=logoMediaId]')).toHaveValue('');

  expect(await (await request.get('/')).text()).not.toContain('id="clients"');
  await page.getByLabel('Nama perusahaan').fill('PT E2E Maju');
  await page.locator('input[type=file]').setInputFiles(file('logo.jpg', await jpeg(400, 200, 7)));
  await expect(page.locator('input[name=logoMediaId]')).not.toHaveValue('');
  await page.getByLabel('Aktif (tampil di website)').check();
  await page.getByRole('button', { name: 'Tambah klien' }).click();
  await flash(page, 'Data berhasil ditambahkan');
  const html = await (await request.get('/')).text();
  expect(html).toContain('id="clients"');
  expect(html).toContain('PT E2E Maju');
});

test('kategori: slug otomatis dan hapus lewat dialog konfirmasi', async ({ page }) => {
  await page.goto('/admin/categories');
  await page.getByLabel('Nama kategori').fill('Wedding & Event');
  await page.getByRole('button', { name: 'Tambah kategori' }).click();
  await flash(page, 'Data berhasil ditambahkan');
  await expect(page.getByText('/wedding-dan-event')).toBeVisible();
  await row(page, 'Wedding & Event').getByRole('button', { name: 'Hapus' }).click();
  await confirmDelete(page);
  await flash(page, 'Data berhasil dihapus');
  await expect(page.getByText('/wedding-dan-event')).toHaveCount(0);
});
