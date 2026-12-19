# POTOMOTOPRO Website

Company profile + CMS ringan untuk POTOMOTOPRO (Photography & Videography). Satu aplikasi Next.js, siap di-deploy ke VPS Ubuntu.

- Stack: Next.js 16 (App Router) · TypeScript · Tailwind 4 · MySQL 8 / MariaDB · Drizzle ORM · Zod · Sharp
- Dokumen: [PRD](PRD.md) · [Rancangan teknis](docs/TECHNICAL_DESIGN.md) · [Rencana & status](IMPLEMENTATION_PLAN.md) ·
  [Deployment](docs/DEPLOYMENT.md) · [Backup & restore](docs/BACKUP_RESTORE.md) · [Keamanan](docs/SECURITY.md) · [Kriteria penerimaan & UAT](docs/ACCEPTANCE.md)

## Setup lokal

Prasyarat: Node.js ≥ 20.9 (disarankan LTS 22/24), MySQL 8+ atau MariaDB.

```bash
npm install
cp .env.example .env            # lalu isi nilainya

mysql -uroot -e "
  CREATE DATABASE potomotopro      CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
  CREATE DATABASE potomotopro_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
  CREATE DATABASE potomotopro_e2e  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
  CREATE USER 'potomotopro'@'127.0.0.1' IDENTIFIED BY 'GANTI_PASSWORD';
  GRANT ALL ON potomotopro.*      TO 'potomotopro'@'127.0.0.1';
  GRANT ALL ON potomotopro_test.* TO 'potomotopro'@'127.0.0.1';
  GRANT ALL ON potomotopro_e2e.*  TO 'potomotopro'@'127.0.0.1';"

npm run db:migrate              # migration
npm run db:seed                 # data awal + admin pertama dari SEED_ADMIN_* (aman diulang)
npm run dev                     # http://localhost:3000  ·  admin: /admin
```

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` / `build` / `start` | Development / build produksi / jalankan build |
| `npm run lint` · `typecheck` | Kualitas kode |
| `npm test` | Unit + integration (Vitest; memakai `TEST_DATABASE_URL`, wajib berakhiran `_test`) |
| `npm run test:e2e` | E2E Playwright di Chrome (butuh `npm run build` dulu; memakai `E2E_DATABASE_URL` berakhiran `_e2e`, **dikosongkan tiap run**) |
| `npm run db:generate` | Buat migration dari perubahan `src/db/schema` (commit hasilnya di `drizzle/`) |
| `npm run db:migrate` | Terapkan migration (memakai `MIGRATE_DATABASE_URL` bila diset) |
| `npm run db:seed` | Seed idempotent: tidak menimpa konten yang sudah diedit admin |
| `npm run admin:create` | Buat admin dari `SEED_ADMIN_*`; tambah `-- --reset-password` untuk reset password |
| `npm run maintenance` | Hapus sesi kedaluwarsa & audit log lama (dijadwalkan harian di produksi) |
| `npm run uploads:reconcile` | Laporan file upload yatim/hilang vs database (`-- --prune` menghapus yatim >24 jam) |

Skrip `db:*`, `admin:create`, `maintenance`, `uploads:reconcile` membaca `.env` lewat `tsx --env-file=.env`.

## Testing

- **Vitest** (`npm test`): validasi, service, pipeline gambar, auth, otorisasi (termasuk scan statis semua Server Action), route handler, CSP/logger.
- **Playwright** (`npm run test:e2e`): login, CRUD konten, gallery end-to-end (upload 30 foto, bulk publish, lightbox, drag-and-drop), responsif 3 viewport,
  keamanan (header, CSP tanpa pelanggaran, `_private`, CSRF), ganti password. Memakai Chrome terpasang (`PW_CHANNEL=chromium` + `npx playwright install chromium` bila tidak ada).
  Opsional: `E2E_APP_DATABASE_URL` = user DB **DML-saja** untuk memverifikasi least-privilege.

## Environment

Lihat [.env.example](.env.example) (dev) dan [deploy/env.production.example](deploy/env.production.example) (produksi). `.env` tidak boleh di-commit; variabel divalidasi saat start oleh `src/lib/env.ts`.

## Fitur

- **Publik** (Inggris): Home (Hero, About + Vision/Mission, Core Values, Statistik, Services, Clients, CTA WhatsApp, Footer), Gallery (`/gallery`, `/gallery/<kategori>`, lightbox, muat lebih banyak), SEO (metadata, OG, sitemap, robots, JSON-LD).
- **Admin** (Indonesia, `/admin`): Dashboard, Foto Gallery (upload multi-file drag-and-drop, edit, publish massal, urutan drag-and-drop, featured), Kategori, Layanan, Klien, Nilai Inti, Statistik, Halaman Home/About, Pengaturan, Akun Saya (ganti password).
- **Upload gambar:** JPEG/PNG/WebP ≤ `MAX_UPLOAD_SIZE_MB`; isi file divalidasi (magic bytes); thumbnail 480 px + versi 1920 px (WebP); EXIF dibuang; file asli di `UPLOAD_DIR/_private/` (tidak pernah disajikan; `KEEP_ORIGINALS=false` untuk tidak menyimpan). `UPLOAD_DIR` harus di luar folder rilis.

## Keamanan (ringkas)

Argon2id; sesi opaque di DB (cookie `__Host-` HttpOnly/Secure/SameSite di produksi); `requireAdmin()` di setiap action/page/handler; Zod di server;
CSP bernonce; rate limit login/upload (DB + Nginx); user DB least-privilege; audit log. Rincian dan risiko sisa: [docs/SECURITY.md](docs/SECURITY.md).
Di produksi Nginx harus mengirim `X-Real-IP $remote_addr` (dipakai rate limit) dan aplikasi hanya mendengarkan 127.0.0.1.

## Deployment

VPS Ubuntu 24.04 + Nginx + systemd + MySQL: ikuti [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Skrip di [`deploy/`](deploy): `deploy.sh` (rilis berversi, backup pra-migrasi,
health check, rollback otomatis), `rollback.sh`, `backup.sh`, `restore.sh`, konfigurasi Nginx, unit & timer systemd, `mysql-setup.sql`.
