# Kriteria Penerimaan MVP (PRD §12) — bukti & checklist UAT

Legenda: ✅ terbukti dengan tes otomatis / pengujian yang dijalankan · 🖥️ hanya dapat dibuktikan di **VPS produksi** · 👤 butuh **penilaian pemilik produk** (UAT).
Tes otomatis: `npm test` (Vitest; DB `*_test`) dan `npm run test:e2e` (Playwright, Chrome; DB `*_e2e`; butuh `npm run build`).

## Public
| Kriteria | Status | Bukti / catatan |
|---|---|---|
| Semua section utama tampil sesuai referensi | ✅ 👤 | e2e `public.spec` (semua section ada di 3 viewport); kemiripan visual dengan referensi: review Anda (screenshot Phase 2) |
| Navigasi berfungsi di desktop dan mobile | ✅ | e2e `public.spec` (hamburger buka/tutup/Esc/navigasi; menu desktop; tutup setelah navigasi) |
| Layout responsif smartphone/tablet/desktop | ✅ | e2e `public.spec` 390/820/1440 px, tanpa scroll horizontal |
| Konten homepage dari database/CMS | ✅ | e2e `content.spec` (ubah hero/CTA/kontak → tampil seketika), `public-service.test` |
| Hanya konten published/active yang tampil | ✅ | `public-service.test`, `gallery.test`, e2e `gallery.spec` (draft tak bocor) |
| Gallery dapat difilter berdasarkan kategori | ✅ | e2e `gallery.spec` (`/gallery/<kategori>`, chip, kategori kosong tersembunyi) |
| Foto dapat dibuka di lightbox | ✅ | e2e `gallery.spec` (buka, ←/→, Esc, varian besar) |
| WhatsApp, email, telepon, sosial berfungsi | ✅ | e2e `public.spec` (format `wa.me` valid dari pengaturan, `mailto:`, `tel:`, sosial hanya bila diisi). Klik nyata ke WhatsApp: 👤 coba dari ponsel |
| Metadata SEO dasar | ✅ | e2e `public.spec`/`security.spec`: title, description, canonical, OG, JSON-LD, sitemap, robots; Lighthouse SEO 100 |

## Admin
| Kriteria | Status | Bukti |
|---|---|---|
| Login dan logout | ✅ | e2e `auth.spec` |
| Route admin terlindungi | ✅ | `admin-authz.test`, `admin-actions.test`, e2e `auth.spec` |
| Upload single dan multiple | ✅ | e2e `content.spec` (single), `gallery.spec` (30 foto, maks. 2 paralel) |
| Preview sebelum upload | ✅ | e2e `gallery.spec` (30 pratinjau) |
| File invalid & terlalu besar ditolak | ✅ | `media.test`, e2e (GIF, 11 MB, PHP berkedok .jpg) |
| Gambar dioptimasi + thumbnail dibuat | ✅ | `media.test` (480 px & 1920 px WebP, EXIF dibuang, rasio terjaga) |
| Edit metadata dan kategori | ✅ | `gallery.test`, e2e `gallery.spec` |
| Publish/unpublish | ✅ | e2e (tunggal & massal) |
| Atur urutan | ✅ | e2e (drag-and-drop mouse nyata + tombol ◀ ▶), tampil di publik |
| Hapus foto dengan konfirmasi | ✅ | e2e (dialog, file ikut terhapus) |
| CRUD kategori, services, clients | ✅ | `crud.test`, e2e `content.spec` |
| Ubah konten homepage & kontak | ✅ | e2e `content.spec` |
| Perubahan tampil tanpa rebuild manual | ✅ | seluruh e2e memeriksa halaman publik **segera** setelah mutasi (cache bertag di-invalidate) |

## Operations & Security
| Kriteria | Status | Bukti |
|---|---|---|
| Build production berhasil | ✅ | `npm run build` (dan di gladi `deploy.sh`) |
| Migration dapat dijalankan pada database target | ✅ 🖥️ | dari DB kosong di MariaDB 12.2 (`tests/global-setup`, `e2e prepare`, `deploy.sh`); **ulangi di MySQL 8 produksi** |
| Upload tetap tersedia setelah restart & redeploy | ✅ 🖥️ | gladi `deploy.sh`: folder `shared/uploads` tak tersentuh oleh 3 deploy + rollback + build gagal; restart/deploy di VPS: ulangi (DEPLOYMENT.md §8) |
| Secret tidak masuk repository | ✅ | [SECURITY.md](SECURITY.md) #10 |
| Backup dan restore diuji | ✅ 🖥️ | [BACKUP_RESTORE.md](BACKUP_RESTORE.md) §5 (lokal); ulangi di server produksi (§4) |
| Tidak ada error kritis di log pada alur utama | ✅ 🖥️ | log server selama E2E bersih (tanpa baris `error`); periksa `journalctl` di produksi setelah UAT |

## Testing Plan (PRD §14)
| Item | Status |
|---|---|
| Unit test validasi & service logic | ✅ Vitest |
| Integration test database & upload | ✅ Vitest (DB nyata) |
| E2E login, upload, edit metadata, publish, delete | ✅ Playwright |
| Responsive QA mobile/tablet/desktop | ✅ e2e `public.spec` + Lighthouse |
| Uji upload: valid, MIME salah, terlalu besar, rusak, nama duplikat | ✅ `media.test` |
| Permission: pengunjung tak bisa akses admin/mutasi | ✅ |
| Persistensi file setelah restart/redeploy | ✅ (gladi) 🖥️ (produksi) |
| Backup & restore DB + file | ✅ (lokal) 🖥️ (produksi) |

## Performa (Lighthouse mobile, build produksi lokal, CSP aktif)
`/` 100/100/100/100 · `/gallery` 100/100/100/100 · `/gallery/wedding` 100/100/100/100 · `/admin/login` 100/100/100/**54** (SEO rendah **disengaja**: `noindex`).
LCP 0,8–0,9 s, CLS 0, TBT ≤ 90 ms; total JS ±220 KB (gzip semua chunk 241 KB). 🖥️ **Ukur ulang di URL produksi dengan foto asli** (target PRD: Core Web Vitals baik).

## Skenario UAT untuk pemilik produk (±30 menit, di staging/produksi)
1. **Beranda (ponsel & laptop):** bandingkan dengan referensi desain. Catat selisih visual.
2. **Admin → Pengaturan:** isi email, telepon, WhatsApp, alamat, sosial → lihat footer & tombol "Contact Us Now" (klik dari ponsel: terbuka ke chat WhatsApp?).
3. **Admin → Halaman Home:** ubah headline, deskripsi, URL showreel (YouTube/Vimeo) → lihat hasil.
4. **Admin → Layanan:** ubah cover & teks "Photography"; urutkan; sembunyikan satu (draft) lalu tampilkan lagi.
5. **Admin → Klien:** unggah logo klien yang **berizin**, aktifkan → bagian "Our Clients" muncul.
6. **Admin → Foto Gallery → Upload:** unggah 5–10 foto asli (besar, dari kamera). Beri judul/caption/alt, kategori; publish; seret untuk urutan.
7. **Buka `/gallery`:** filter kategori, lightbox, "Muat lebih banyak"; cek kecepatan di jaringan seluler.
8. **Ganti password** di *Akun Saya*; keluar-masuk.
9. **Beri tahu kami:** hal yang membingungkan di admin, teks yang ingin diubah, fitur yang kurang (mis. **Featured** belum dipakai publik; hapus massal; pemilih media dari pustaka).
