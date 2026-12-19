import { expect, test, type Page } from '@playwright/test';
import { countPhotos, file, jpeg } from './helpers';

test.describe.configure({ mode: 'serial' });

const flash = (page: Page, text: string) =>
  expect(page.getByRole('status').filter({ hasText: text })).toBeVisible();
const cards = (page: Page) => page.locator('li[data-photo-id]');
const titles = (page: Page) => page.locator('li[data-photo-id] p.font-bold').allTextContents();
const publicHtml = async (request: import('@playwright/test').APIRequestContext, p = '/gallery') =>
  (await request.get(p)).text();

let categoryId = '';

// Kategori Corporate, Wedding, dan Event berasal dari seed.

test('uploader: validasi klien (GIF, 11 MB, batas batch), pratinjau, progress, maks. 2 paralel', async ({
  page,
}) => {
  await page.goto('/admin/gallery/new');
  const good = await Promise.all(
    Array.from({ length: 31 }, async (_, i) =>
      file(`foto-${String(i + 1).padStart(2, '0')}.jpg`, await jpeg(400 + i * 7, 300, i + 1)),
    ),
  );
  await page
    .locator('input[type=file]')
    .setInputFiles([
      ...good,
      file('animasi.gif', Buffer.from('GIF89a......'), 'image/gif'),
      file('besar.jpg', Buffer.alloc(11 * 1024 * 1024, 0xff)),
    ]);

  await expect(page.locator('li[data-state]')).toHaveCount(30); // foto ke-31 melebihi batas batch
  const problems = await page.getByRole('alert').first().innerText();
  expect(problems).toContain('animasi.gif');
  expect(problems).toContain('Format tidak didukung');
  expect(problems).toContain('besar.jpg');
  expect(problems).toContain('Terlalu besar');
  expect(problems).toContain('melebihi batas 30');
  await expect(page.locator('li[data-state] img')).toHaveCount(30);

  categoryId =
    (await page.locator('#up-category option', { hasText: 'Wedding' }).getAttribute('value')) ?? '';
  await page.locator('#up-category').selectOption(categoryId);
  await page.evaluate(() => {
    const w = window as unknown as { __maxParallel: number };
    w.__maxParallel = 0;
    new MutationObserver(() => {
      w.__maxParallel = Math.max(
        w.__maxParallel,
        document.querySelectorAll('li[data-state=uploading]').length,
      );
    }).observe(document.body, { subtree: true, attributes: true, childList: true });
  });
  const sawBar = page.locator('[role=progressbar]').first().waitFor({ state: 'attached' });
  await page.getByRole('button', { name: /^Unggah 30 foto/ }).click();
  await sawBar;
  await expect(page.getByText('30 berhasil')).toBeVisible({ timeout: 90_000 });
  const maxParallel = await page.evaluate(
    () => (window as unknown as { __maxParallel: number }).__maxParallel,
  );
  expect(maxParallel).toBeGreaterThanOrEqual(1);
  expect(maxParallel).toBeLessThanOrEqual(2);
});

test('file PHP berkedok .jpg lolos cek klien tetapi ditolak server', async ({ page }) => {
  await page.goto('/admin/gallery/new');
  await page
    .locator('input[type=file]')
    .setInputFiles(file('palsu.jpg', Buffer.from('<?php system($_GET[0]); ?>')));
  await page.getByRole('button', { name: /^Unggah 1 foto/ }).click();
  await expect(page.locator('li[data-state=error]')).toContainText('bukan gambar');
  await expect(page.getByText('1 gagal')).toBeVisible();
});

test('daftar admin: draft, pagination, filter, pencarian; draft tidak bocor ke publik', async ({
  page,
  request,
}) => {
  await page.goto('/admin/gallery');
  await expect(page.getByText('30 foto')).toBeVisible();
  await expect(cards(page)).toHaveCount(24);
  await expect(page.getByText('Halaman 1 dari 2')).toBeVisible();
  const card = cards(page).first();
  await expect(card).toContainText('Wedding');
  await expect(card).toContainText(/\d+×\d+/);
  await expect(card).toContainText(/\d(\.\d)? (KB|B)/);

  await page.goto('/admin/gallery?q=foto%2007');
  expect(await titles(page)).toEqual(['foto 07']);
  await page.goto('/admin/gallery?status=published');
  await expect(page.getByText('Tidak ada foto yang cocok')).toBeVisible();
  const html = await publicHtml(request);
  expect(countPhotos(html)).toBe(0);
  expect(html).toContain('Belum ada foto');
});

test('bulk publish: 24 foto tampil, lalu sisanya; "Muat lebih banyak" dan lightbox', async ({
  page,
  request,
}) => {
  await page.goto('/admin/gallery');
  await page.getByRole('button', { name: 'Pilih semua di halaman' }).click();
  await page.getByRole('button', { name: 'Publish terpilih', exact: true }).click();
  await flash(page, 'Status diperbarui');
  let html = await publicHtml(request);
  expect(countPhotos(html)).toBe(24);
  expect(html).not.toContain('Muat lebih banyak');
  expect(html).toContain('/gallery/wedding');
  expect(html).not.toContain('/gallery/event'); // kategori tanpa foto published tidak muncul

  await page.goto('/admin/gallery?page=2');
  await expect(cards(page)).toHaveCount(6);
  await page.getByRole('button', { name: 'Pilih semua di halaman' }).click();
  await page.getByRole('button', { name: 'Publish terpilih', exact: true }).click();
  await flash(page, 'Status diperbarui');

  await page.goto('/gallery');
  await expect(page.getByRole('button', { name: /^Buka foto:/ })).toHaveCount(24);
  await page.getByRole('button', { name: /Muat lebih banyak \(6\)/i }).click();
  await expect(page.getByRole('button', { name: /^Buka foto:/ })).toHaveCount(30);
  await expect(page.getByRole('button', { name: /Muat lebih banyak/i })).toHaveCount(0);

  await page
    .getByRole('button', { name: /^Buka foto:/ })
    .first()
    .click();
  const dialog = page.locator('dialog[open]');
  await expect(dialog).toContainText('1 / 30');
  await expect(dialog.locator('img')).toHaveAttribute('src', /-opt\.webp$/); // varian besar, bukan thumbnail
  await page.keyboard.press('ArrowRight');
  await expect(dialog).toContainText('2 / 30');
  await page.keyboard.press('ArrowLeft');
  await expect(dialog).toContainText('1 / 30');
  await expect(dialog.getByRole('button', { name: 'Foto sebelumnya' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  html = await publicHtml(request, '/gallery/wedding');
  expect(countPhotos(html)).toBe(24);
});

test('halaman kategori: kosong = 200, tidak ada/slug buruk = 404, API, sitemap, metadata', async ({
  request,
}) => {
  const empty = await request.get('/gallery/event');
  expect(empty.status()).toBe(200);
  expect(await empty.text()).toContain('Belum ada foto');
  expect((await request.get('/gallery/tidak-ada')).status()).toBe(404);
  expect((await request.get('/gallery/BAD%20SLUG')).status()).toBe(404);

  const api = await (await request.get('/api/gallery?offset=24')).json();
  expect(api.items).toHaveLength(6);
  expect(api.hasMore).toBe(false);
  expect((await request.get('/api/gallery?offset=-1')).status()).toBe(400);
  expect((await request.get("/api/gallery?category=a'b")).status()).toBe(400);
  expect(JSON.stringify(api)).not.toMatch(/_private|fileSize/);

  expect(await (await request.get('/sitemap.xml')).text()).toContain('/gallery/wedding');
  const meta = await (await request.get('/gallery/wedding')).text();
  expect(meta).toContain('<title>Wedding Gallery | POTOMOTOPRO</title>');
  expect(meta).toContain('rel="canonical"');
});

test('edit metadata, pindah kategori, ganti foto (foto lama terhapus)', async ({
  page,
  request,
}) => {
  await page.goto('/admin/gallery');
  const first = cards(page).first();
  const id = await first.getAttribute('data-photo-id');
  const oldThumb = decodeURIComponent(
    (await first.locator('img').getAttribute('src'))!.replace(/^.*url=/, '').replace(/&.*$/, ''),
  );
  await page.goto(`/admin/gallery/${id}/edit`);
  await page.getByLabel('Judul').fill('Resepsi Pantai');
  await page.getByLabel('Caption (opsional)').fill('Senja di tepi laut');
  await page.getByLabel('Alt text').fill('Pasangan berfoto di pantai saat senja');
  await page.getByLabel('Tanggal proyek (opsional)').fill('2026-03-14');
  await page.getByLabel('Kategori').selectOption({ label: 'Event' });
  await page.getByLabel('Featured').check();
  await expect(page.getByRole('button', { name: 'Hapus' })).toHaveCount(0); // foto wajib ada
  await page.getByRole('button', { name: 'Simpan perubahan' }).click();
  await expect(page).toHaveURL(/\/admin\/gallery(\?.*)?$/); // bukan .../edit

  await page.goto(`/admin/gallery/${id}/edit`);
  const before = await page.locator('input[name=mediaId]').inputValue();
  await page
    .locator('input[type=file]')
    .setInputFiles(file('pengganti.jpg', await jpeg(900, 600, 9)));
  await expect(page.locator('input[name=mediaId]')).not.toHaveValue(before);
  await page.getByRole('button', { name: 'Simpan perubahan' }).click();
  await expect(page).toHaveURL(/\/admin\/gallery(\?.*)?$/); // bukan .../edit

  const event = await publicHtml(request, '/gallery/event');
  expect(event).toContain('Pasangan berfoto di pantai saat senja');
  expect(countPhotos(event)).toBe(1);
  expect(await publicHtml(request, '/gallery/wedding')).not.toContain('Pasangan berfoto');
  expect((await request.get(oldThumb)).status(), 'file foto lama terhapus').toBe(404);
});

test('urutan: drag-and-drop dan tombol ◀ ▶ tersimpan dan tampil di publik', async ({
  page,
  request,
}) => {
  await page.goto('/admin/gallery');
  const before = await titles(page);
  // Sumber di baris kedua: keduanya terlihat tanpa scroll (scroll di tengah drag menggeser kartu di bawah kursor).
  await cards(page).nth(4).locator('img').dragTo(cards(page).first().locator('img'));
  await flash(page, 'Urutan diperbarui');
  const afterDrag = await titles(page);
  expect(afterDrag[0]).toBe(before[4]);
  expect(afterDrag[1]).toBe(before[0]);

  await page.goto('/admin/gallery');
  expect(await titles(page)).toEqual(afterDrag); // bertahan setelah muat ulang
  await cards(page)
    .nth(1)
    .getByRole('button', { name: /Geser ke kiri/ })
    .click();
  await flash(page, 'Urutan diperbarui');
  const afterBtn = await titles(page);
  expect(afterBtn[0]).toBe(afterDrag[1]);
  expect(afterBtn[1]).toBe(afterDrag[0]);
  await expect(
    cards(page)
      .first()
      .getByRole('button', { name: /Geser ke kiri/ }),
  ).toBeDisabled();

  const pub = [...(await publicHtml(request)).matchAll(/aria-label="Buka foto: ([^"]+)"/g)].map(
    (m) => m[1],
  );
  expect(pub[0]).toBe(afterBtn[0]); // cache publik ter-invalidate
});

test('unpublish, featured, dan hapus (file ikut terhapus)', async ({ page, request }) => {
  await page.goto('/admin/gallery');
  const first = cards(page).first();
  const star = first.getByRole('button', { name: /featured/i });
  const pressed = await star.getAttribute('aria-pressed');
  await star.click();
  await flash(page, 'Status diperbarui');
  await expect(
    cards(page)
      .first()
      .getByRole('button', { name: /featured/i }),
  ).toHaveAttribute('aria-pressed', pressed === 'true' ? 'false' : 'true');

  const target = cards(page).nth(2);
  const title = (await target.locator('p.font-bold').innerText()).trim();
  const thumb = decodeURIComponent(
    (await target.locator('img').getAttribute('src'))!.replace(/^.*url=/, '').replace(/&.*$/, ''),
  );
  expect((await request.get(thumb)).status()).toBe(200);
  await target.getByRole('button', { name: 'Hapus' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Ya, hapus' }).click();
  await flash(page, 'Data berhasil dihapus');
  expect(await titles(page)).not.toContain(title);
  expect((await request.get(thumb)).status()).toBe(404);
  await expect(page.getByText('29 foto')).toBeVisible();
});
