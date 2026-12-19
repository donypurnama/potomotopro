# IMPLEMENTATION_PLAN — POTOMOTOPRO Website

Status: rancangan **disetujui**. Phase 1–5 selesai di sisi kode, dokumentasi, dan pengujian lokal; tersisa smoke test di VPS asli dan UAT pemilik produk.
Detail arsitektur, ERD, struktur folder, dan dependency: [docs/TECHNICAL_DESIGN.md](docs/TECHNICAL_DESIGN.md).

## Aturan kerja (dari PRD §15)

- Satu phase pada satu waktu; berhenti dan laporkan di akhir tiap phase untuk review sebelum lanjut.
- Sebelum menambah dependency di luar daftar yang disetujui, jelaskan alasannya dulu.
- Akhir tiap phase wajib lulus: `lint`, `typecheck`, `test` yang relevan, dan `build`. Error diperbaiki sebelum lanjut.
- Fitur hanya dinyatakan selesai setelah diuji; yang belum diuji ditulis apa adanya.
- Tidak ada fitur di luar scope tanpa persetujuan. Tidak ada Docker wajib, Redis, atau CMS eksternal.
- Dokumentasi (README, env, deployment, backup) diperbarui di phase terkait, bukan ditumpuk di akhir.

## Ringkasan phase

| Phase | Fokus | Estimasi usaha* | Hasil yang bisa Anda lihat |
|---|---|---|---|
| 0 | Persetujuan rancangan | — | Jawaban atas keputusan D1–D11 dan pertanyaan terbuka |
| 1 | Foundation | kecil | Aplikasi jalan lokal, login admin berfungsi, DB terhubung |
| 2 | Public website | sedang | Home lengkap sesuai referensi, responsif, data dari DB |
| 3 | CMS konten | sedang | Admin bisa mengelola services, clients, kategori, home/about, settings |
| 4 | Gallery & image pipeline | terbesar | Upload→Sharp→publish→lightbox end-to-end |
| 5 | Hardening & deployment | sedang | Live di VPS dengan HTTPS, backup/restore teruji |

*Perkiraan relatif, bukan janji waktu.

---

## Phase 0 — Persetujuan (saat ini)

- [x] Anda menyetujui/mengubah keputusan D1–D11 di TECHNICAL_DESIGN §1.5.
- [x] Persetujuan umum diberikan; usulan default untuk pertanyaan terbuka §1.6 dipakai (klien seed nonaktif, kontak dari referensi, `git init`, salinan PRD.md).

---

## Phase 1 — Foundation

**Tujuan:** fondasi proyek berjalan lokal; admin dapat login; database terhubung.

Tugas:
- [x] (Atas izin) `git init` di folder project; `.gitignore` (termasuk `.env*`, `node_modules`, `.next`, uploads lokal).
- [x] Inisialisasi Next.js (App Router, TypeScript, Tailwind 4, ESLint, `src/`), Prettier.
- [x] Salin `PRD.md`, buat `.env.example`, `lib/env.ts` (validasi env Zod).
- [x] Token desain Tailwind dari referensi (warna, font Montserrat via `next/font`, "slash" motif) di `globals.css`.
- [x] Koneksi MySQL (`db/index.ts`), seluruh schema Drizzle (12 tabel), `drizzle.config.ts`, migration awal.
- [x] `scripts/seed.ts` (idempotent) dan `scripts/create-admin.ts`.
- [x] Auth: hash Argon2id, tabel `sessions`, cookie aman, `requireAdmin()`, `proxy.ts`, rate limit login via `audit_logs`, halaman `/admin/login`, logout.
- [x] Layout public (kerangka header/footer kosong) dan layout admin (sidebar + guard) terpisah; dashboard placeholder.
- [x] Setup Vitest; tes awal: hash/verify password, session lifecycle, rate limit, validasi env (18 tes).
- [x] README: setup lokal (MySQL, env, migrate, seed, run).

**Definition of Done**
- [x] `npm run dev` berjalan; `npm run build`, `lint`, `typecheck`, `test` hijau.
- [x] Migration dapat dijalankan dari database kosong; seed dapat dijalankan 2× tanpa duplikasi.
- [x] Admin login/logout berhasil; `/admin` tanpa login → redirect ke `/admin/login`; 5+ login gagal diblokir sementara.
- [x] Tidak ada secret di repo.

---

## Phase 2 — Public Website

**Tujuan:** Home tampil sesuai referensi, responsif, kontennya dari DB (seed).

Tugas:
- [x] Header sticky + hamburger mobile + CTA (navigasi anchor dan `/gallery`).
- [x] Hero (data `pages.home`), About + Vision/Mission, Core Values, Statistics, Services, Clients, CTA, Footer.
- [x] Ikon Lucide dari whitelist; link WhatsApp/email/telepon/sosial dari `settings` (tanpa hardcode).
- [x] Hanya konten published/active yang dirender; query via `services/*` dengan tag cache.
- [x] Responsif pada 390 / 680 / 900 / ≥1240 px; ukuran font diperbaiki dari referensi (lihat TECHNICAL_DESIGN §1.4); `prefers-reduced-motion` dihormati.
- [x] SEO dasar: `generateMetadata`, OG, canonical, `sitemap.ts`, `robots.ts`, JSON-LD Organization (hanya jika data lengkap), heading semantik.
- [x] Placeholder gambar berupa CSS gradient (tanpa file gambar dan tanpa hotlink Unsplash); foto asli datang dari CMS.
- [x] Verifikasi API cache/revalidate Next 16 ke dokumentasi resmi.

**Definition of Done**
- [x] Home menampilkan seed secara responsif; cek visual dibanding referensi pada 4 viewport (screenshot dilampirkan).
- [x] Lighthouse mobile (build produksi lokal, throttling bawaan): Performance 98, Accessibility 100, Best Practices 100, SEO 100; LCP 0,8 s, CLS 0, TBT 170 ms. Desktop: Performance 100. Perlu diukur ulang di VPS dengan foto asli (Phase 5).
- [x] Build + lint + typecheck + test hijau.

---

## Phase 3 — CMS Content

**Tujuan:** semua konten non-foto dapat dikelola dari admin.

Tugas:
- [x] Komponen admin dasar: form field, tabel, dialog konfirmasi, pesan sukses/gagal (Bahasa Indonesia).
- [x] Dashboard dengan hitungan nyata (foto, published/draft, kategori, services, klien) + shortcut.
- [x] CRUD Services (publish/draft, urutan), Clients, Core Values, Statistics.
- [x] CRUD Kategori (aturan hapus aman: wajib pindahkan foto — logikanya siap, UI foto penuh di Phase 4).
- [x] Editor Home (hero) dan About (+Vision/Mission) dengan validasi Zod.
- [x] Settings: situs, kontak, WhatsApp, sosial, footer, SEO default.
- [x] `MediaPicker` + pipeline gambar lengkap (`lib/image`, `lib/storage`, `POST /api/admin/upload`, penyaji `/uploads`) dibangun di sini karena hero/cover/logo membutuhkannya. Phase 4 tinggal menambah UI gallery (multi-upload, drag-and-drop, progress) di atasnya.
- [x] Revalidasi cache setiap mutasi; audit log untuk update settings & delete.
- [x] Tes: service CRUD, validasi, pipeline gambar, authorization (statis + perilaku), rate limit upload, dan uji end-to-end browser (27 pemeriksaan, lihat bawah).

**Definition of Done**
- [x] Mengubah teks/gambar/kontak di admin langsung tampil di public tanpa rebuild.
- [x] Mutasi tanpa session ditolak (diuji otomatis).
- [x] Build + lint + typecheck + test hijau.

---

## Phase 4 — Gallery & Image Pipeline

**Tujuan:** siklus hidup foto lengkap dan gallery public.

Tugas:
- [x] Upload gallery `POST /api/admin/gallery/upload` (+ `POST /api/admin/upload` dari Phase 3) lewat guard bersama: auth, Origin, rate limit, ukuran, magic bytes, Sharp, nama acak, strip EXIF, DB + disk. Batas jumlah file per batch ditegakkan di klien; server dibatasi rate limit 100 upload/10 menit/admin.
- [x] UI upload: dropzone drag-and-drop, preview sebelum simpan, progress per file (XHR, maks 2 paralel), error per file yang jelas.
- [x] Gallery manager: grid thumbnail, search judul, filter kategori/status, pagination, ukuran file & dimensi.
- [x] Edit metadata (judul, caption, alt, kategori, tanggal, featured, status), ganti foto, publish/unpublish (termasuk bulk), reorder (native drag + tombol), hapus dengan konfirmasi + cek "sedang dipakai".
- [x] Penghapusan konsisten (transaksi DB lalu file; kegagalan dilog) + `scripts/reconcile-uploads.ts`.
- [x] Public: `/gallery` (filter kategori, load more via `GET /api/gallery`), `/gallery/[slug]`, lightbox (`<dialog>`, keyboard, fokus ter-trap), hanya foto published.
- [ ] Bulk delete: **ditunda** (PRD mengizinkan); bulk publish/unpublish sudah ada. Masuk bila Anda minta.
- [x] Tes: unit (urutan, validasi, magic bytes), integration (service, route, pipeline, rekonsiliasi), dan E2E browser (55 pemeriksaan). E2E memakai Chrome lewat DevTools Protocol, bukan Playwright (tidak menambah dependency).

**Definition of Done**
- [x] Semua skenario upload PRD §14 lulus.
- [x] Foto draft tidak pernah muncul di public (diuji).
- [x] Hapus foto membersihkan DB + semua varian file; kasus gagal tercatat.
- [x] Build + lint + typecheck + unit + integration + E2E hijau.

---

## Phase 5 — Hardening & Deployment

**Tujuan:** siap produksi di VPS Ubuntu 24.04.

Tugas:
- [x] Security review PRD §10 → [docs/SECURITY.md](docs/SECURITY.md): CSP bernonce, cookie `__Host-`, header, rate limit (DB + Nginx), `npm audit` (prod: 0), DB least-privilege **terbukti** (seluruh E2E lulus dengan user DML-saja), error produksi tanpa kebocoran (diuji dengan DB sengaja dimatikan).
- [x] Error handling: `error.tsx` & `not-found.tsx` bermerek (publik & admin, hanya kode referensi), catch-all 404 dengan status benar + noindex, logger JSON terstruktur dengan penyamaran field sensitif.
- [x] Performa: Lighthouse mobile `/`, `/gallery`, `/gallery/<kategori>` = 100/100/100/100 dengan CSP aktif; LCP 0,8–0,9 s, TBT ≤ 90 ms. Bug ditemukan & diperbaiki: metadata ter-stream (SEO), `robots.txt` terkunci saat build, kontras tombol login. **Ukur ulang di VPS dengan foto asli.**
- [x] SEO final: metadata per halaman, sitemap memuat kategori gallery, JSON-LD (builder + tes), canonical, noindex admin.
- [x] `deploy/`: Nginx (diuji dengan Nginx sungguhan), unit & timer systemd, `deploy.sh`/`rollback.sh` (digladi: deploy sukses, health check gagal → rollback otomatis, build gagal → rilis aktif tak berubah, upload tak tersentuh), `backup.sh`/`restore.sh`, `mysql-setup.sql`. 3 bug ditemukan lewat gladi & diperbaiki (npm melewati devDependencies karena `NODE_ENV` bocor, `ls`+`pipefail` menghentikan backup, pointer `previous` setelah rollback otomatis).
- [x] [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) mengikuti checklist PRD §11; [docs/BACKUP_RESTORE.md](docs/BACKUP_RESTORE.md) + **restore diuji nyata** (baris, `CHECKSUM TABLE`, sha256 file identik; dump rusak/checksum berubah ditolak; aplikasi berjalan dari hasil restore).
- [x] Ganti password admin (`/admin/profile`) — dikerjakan karena password awal berasal dari env (lihat catatan di bawah).
- [x] E2E permanen dengan Playwright (32 tes) menggantikan skrip sementara Phase 4.
- [ ] 🖥️ Smoke test di **VPS Ubuntu 24.04 / MySQL 8 asli** (systemd unit, certbot, ufw, kompatibilitas MySQL 8 belum bisa diuji dari mesin pengembangan).
- [ ] 👤 UAT oleh pemilik produk — skenario di [docs/ACCEPTANCE.md](docs/ACCEPTANCE.md).

**Definition of Done**
- [x] Kriteria penerimaan PRD §12 terbukti dengan tes otomatis ([docs/ACCEPTANCE.md](docs/ACCEPTANCE.md)); butir yang hanya bisa dibuktikan di produksi ditandai 🖥️/👤.
- [x] Upload bertahan setelah restart/redeploy (gladi) dan restore teruji (lokal).
- [x] Tidak ada error di log server selama seluruh E2E.
- [ ] Ulangi tiga butir di atas pada VPS produksi.

## Matriks keterlacakan PRD → Phase

| Kebutuhan PRD | Phase |
|---|---|
| §3 Sitemap, §4.1–4.7, §4.9 Public non-gallery | 2 |
| §4.8 Gallery public | 4 |
| §5.1 Login | 1 |
| §5.2 Dashboard, §5.4–5.6 Kategori/Konten/Settings | 3 |
| §5.3 Gallery manager, §6 File gambar | 4 (dasar upload gambar tunggal di 3) |
| §9 SEO | 2 (dasar), 5 (final) |
| §10 Keamanan | 1 (auth), 4 (upload), 5 (review) |
| §11 Deployment, backup | 5 |
| §14 Testing | 1–5 bertahap |
