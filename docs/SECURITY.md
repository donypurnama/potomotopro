# Tinjauan Keamanan (PRD §10)

Status per 18 Des 2026. "Bukti" = tes otomatis (`npm test` = Vitest, `npm run test:e2e` = Playwright) atau pengujian manual yang dijalankan.

| # | Persyaratan PRD | Implementasi | Bukti |
|---|---|---|---|
| 1 | Hash password modern | Argon2id (`@node-rs/argon2`, m=19 MiB, t=2, p=1); minimal 12 karakter; waktu respons disamakan untuk email tak dikenal | `password.test`, `auth.test` |
| 2 | Tanpa registrasi publik | Tidak ada rute/aksi sign-up; admin hanya dibuat lewat CLI (`seed`, `admin:create`) | tinjauan kode; e2e `auth.spec` |
| 3 | Lindungi semua route & mutasi admin | `requireAdmin()` di setiap page/Server Action/Route Handler (proxy hanya redirect optimistik) | `admin-authz.test` (scan statis semua action & page), `admin-actions.test` (tanpa sesi → ditolak, data tak berubah), e2e `auth.spec` (8 URL admin → login) |
| 4 | Validasi & sanitasi input | Zod di server untuk semua form; URL hanya `http(s)`/path internal/anchor (`javascript:`/`data:`/`//host` ditolak); React meng-escape output; JSON-LD meng-escape `<` | `crud.test`, `hardening.test`, e2e `content.spec` |
| 5 | Validasi file upload server | Magic bytes + MIME + ekstensi harus konsisten; dekode Sharp (rusak ditolak); batas 60 MP; EXIF dibuang; nama acak (UUID) | `media.test`, `uploads-safety.test`, e2e `gallery.spec` |
| 6 | Batas ukuran & jumlah upload | 10 MB/file (`MAX_UPLOAD_SIZE_MB`); ≤ 10 file/batch (klien) + server 100 upload/10 mnt/admin; Nginx `client_max_body_size 12m` | `upload-limit.test`, `gallery-routes.test`, e2e (GIF/11 MB/batch), Nginx 413 diuji |
| 7 | CSRF | Server Actions: cek Origin bawaan Next + cookie SameSite=Lax; Route Handler upload: `Origin` wajib & harus sama | `uploads-safety.test`, e2e `security.spec` (403), form lewat Nginx HTTPS diuji |
| 8 | Rate limit login & upload | Login: 5 gagal/15 mnt/IP & 10/email (DB); ganti password: 5/15 mnt; upload 100/10 mnt; Nginx: login 10/mnt, upload, API | `auth.test`, `security.test`; Nginx: 6 dari 12 POST → 429 |
| 9 | Cookie HttpOnly/Secure/SameSite | `__Host-ptp_session` (produksi): HttpOnly, Secure, SameSite=Lax, Path=/, tanpa Domain; DB hanya menyimpan SHA-256 token; logout menghapus sesi di server; token lama tak berlaku | e2e `auth.spec` (flag cookie + replay token), `auth.test` |
| 10 | Secret di env, bukan repo | `.env` di-`.gitignore`; `.env.example` tanpa nilai nyata; env divalidasi Zod saat start | pemeriksaan: tak ada `.env` di kandidat commit; satu-satunya kredensial di repo adalah password uji lokal `tests/e2e/constants.ts` |
| 11 | Least-privilege DB user | Runtime `potomotopro_app` (DML saja), migrasi & backup user terpisah (`deploy/mysql-setup.sql`) | **Seluruh suite E2E lulus memakai user DML-saja**; `DROP TABLE` → `ERROR 1142 command denied`; backup berjalan dengan `SELECT` |
| 12 | Tanpa stack trace/secret di produksi | Error boundary publik & admin hanya menampilkan kode referensi (digest); detail hanya di log server (JSON, field sensitif disamarkan) | DB sengaja dimatikan: respons 500 = 0 kebocoran (stack/path/URL DB/SQL), halaman error ramah tampil di Chrome; `hardening.test` (logger) |
| 13 | Batasi akses file upload; tanpa executable | Hanya `.webp` aman yang disajikan; `_private/` (file asli) tak pernah; traversal/dotfile/`.php` → 404; `nosniff`; upload non-gambar ditolak | e2e `security.spec`; Nginx: 10 jalur berbahaya → 404/400 |
| 14 | Security headers | CSP bernonce (tanpa `unsafe-eval`/`unsafe-inline` untuk script), `frame-ancestors 'none'`, `object-src 'none'`, `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS (Nginx), `X-Robots-Tag: noindex` untuk `/admin` | e2e `security.spec` (header, nonce unik, semua `<script>` bernonce, **0 pelanggaran CSP** di Chrome pada halaman publik/admin/lightbox/upload/dialog) |
| 15 | Log aktivitas admin | `audit_logs`: login berhasil/gagal, ganti password, semua create/update/delete/toggle, upload, pengaturan; retensi 180 hari | `crud.test`, `admin-actions.test`, `security.test` |

## Tambahan di luar daftar PRD
- Ganti password admin (`/admin/profile`): wajib password saat ini, menghentikan sesi lain, dibatasi percobaan.
- `npm audit --omit=dev`: **0 kerentanan** (produksi). 4 temuan *moderate* hanya di rantai dev `drizzle-kit → esbuild` (dev-server esbuild yang tidak dijalankan; `drizzle-kit` tidak dieksekusi di server). Jangan `npm audit fix --force` (menurunkan versi).
- Aplikasi hanya mendengarkan 127.0.0.1; MySQL sebaiknya hanya 127.0.0.1; firewall hanya 22/80/443.
- systemd: `NoNewPrivileges`, `ProtectSystem=strict`, `PrivateTmp`, hanya `shared/` & `releases/` yang dapat ditulis.

## Risiko sisa & rekomendasi (bukan blocker MVP)
1. **Tidak ada 2FA**, satu peran admin. Gunakan password panjang unik; pertimbangkan 2FA/SSO bila tim bertambah.
2. **Rate limit berbasis IP** memercayai `X-Real-IP` dari Nginx — aplikasi tidak boleh terekspos langsung (sudah: bind 127.0.0.1). IP bersama (kantor/NAT) bisa saling memblokir pada 5 kegagalan/15 menit.
3. **CSP**: `style-src-attr 'unsafe-inline'` (atribut `style=""` dari `next/image` & progress bar). Risiko XSS lewat style rendah; script tetap ketat.
4. **Backup tidak terenkripsi secara bawaan**; berisi hash password & audit log → enkripsi salinan offsite (BACKUP_RESTORE.md).
5. **Sesi tetap 7 hari** (tanpa sliding); tidak ada daftar/cabut sesi per perangkat selain lewat ganti password.
6. Tanpa WAF/IDS; pasang `fail2ban` (SSH, Nginx 429/401) dan `unattended-upgrades`.
7. Belum diuji pada **MySQL 8** (diuji pada MariaDB 12.2) dan belum pada Ubuntu 24.04 asli — lakukan smoke test (DEPLOYMENT.md §8).
8. Data publik tersaji dari cache bertag saat DB mati (situs tetap hidup) tetapi admin dan halaman baru memberi error ramah; tidak ada halaman status.
