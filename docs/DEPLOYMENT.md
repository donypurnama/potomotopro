# Deployment — VPS Ubuntu 24.04 LTS

Target: satu VPS, **Nginx** (TLS + file upload statis) → **Next.js** (systemd, 127.0.0.1:3000) → **MySQL 8**.
Semua file konfigurasi ada di [`deploy/`](../deploy). Ganti `example.com` dan password `GANTI_*`.

```
Internet ──443──► Nginx ─┬─ /uploads/*.webp ──► disk  /var/www/potomotopro/shared/uploads   (tanpa Node)
                         └─ lainnya ──────────► Next.js 127.0.0.1:3000 ──► MySQL 127.0.0.1:3306
```

> **Status pengujian (jujur):** skrip deploy/rollback/backup/restore dan konfigurasi Nginx sudah diuji nyata di mesin
> pengembangan (macOS; Nginx 1.29, MariaDB 12.2, Node 24). **Belum diuji di Ubuntu 24.04 / MySQL 8**:
> unit systemd, `certbot`, `ufw`, `sudo -n systemctl`, dan kompatibilitas dengan MySQL 8 (migration memakai SQL standar,
> tetapi lakukan smoke test di bawah pada server Anda). Lihat bagian "Smoke test".

## 0. Struktur folder di server

```
/var/www/potomotopro/
├─ repo/            clone git (hanya untuk deploy.sh)
├─ releases/        rilis berversi: 20261218-103000-abc1234/ (+ node_modules + .next)
├─ current  ->      symlink ke rilis aktif        previous -> rilis sebelumnya
└─ shared/
   ├─ .env          secret (chmod 600)            ← satu-satunya tempat konfigurasi
   ├─ uploads/      FOTO (di luar releases; tidak pernah disentuh deploy)
   └─ static/50x.html
/var/backups/potomotopro/   db/*.sql.gz, uploads/<snapshot>/, last-success   (chmod 700)
```

## 1. Server dasar

```bash
# sebagai root / sudo, sekali saja
adduser --disabled-password --gecos "" potomotopro          # user aplikasi (tanpa login password)
apt update && apt install -y nginx mysql-server rsync git curl ufw certbot python3-certbot-nginx unattended-upgrades
ufw allow OpenSSH && ufw allow 'Nginx Full' && ufw enable    # HANYA 22/80/443 terbuka; 3000 & 3306 TIDAK
```
VPS ≤ 2 GB RAM: tambah swap 2 GB (`fallocate -l 2G /swapfile …`) — `next build` butuh ±1–1,5 GB.
Disarankan: login SSH hanya dengan key (`PasswordAuthentication no`) dan `fail2ban`.

### Node.js
Pakai **Node LTS yang sama dengan mesin pengembang** (dev: 24.x; Next 16 membutuhkan ≥ 20.9). Contoh via NodeSource —
cek versi LTS terbaru di nodejs.org sebelum memasang:
```bash
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash - && sudo apt install -y nodejs
node -v   # harus LTS
```

## 2. Database (hak minimum)

```bash
sudo nano deploy/mysql-setup.sql      # ganti 3 password
sudo mysql < deploy/mysql-setup.sql
```
Tiga user: `potomotopro_app` (runtime: SELECT/INSERT/UPDATE/DELETE saja), `potomotopro_migrate` (DDL, hanya saat deploy/restore),
`potomotopro_backup` (baca-saja). Aplikasi **tidak** butuh hak DDL — terbukti: seluruh suite E2E lulus memakai user DML-saja.

## 3. Folder dan konfigurasi

```bash
sudo mkdir -p /var/www/potomotopro/{repo,releases,shared/uploads,shared/static} /var/backups/potomotopro
sudo chown -R potomotopro:potomotopro /var/www/potomotopro /var/backups/potomotopro
sudo chmod 700 /var/backups/potomotopro
sudo -u potomotopro git clone <URL-REPO> /var/www/potomotopro/repo
sudo -u potomotopro cp /var/www/potomotopro/repo/deploy/env.production.example /var/www/potomotopro/shared/.env
sudo -u potomotopro chmod 600 /var/www/potomotopro/shared/.env && sudo -u potomotopro nano /var/www/potomotopro/shared/.env
sudo cp /var/www/potomotopro/repo/deploy/static/50x.html /var/www/potomotopro/shared/static/
```
Isi `.env` (lihat komentar di `deploy/env.production.example`): `APP_URL=https://domain-anda`, tiga `*_DATABASE_URL`,
`UPLOAD_DIR=/var/www/potomotopro/shared/uploads`, dan `SEED_ADMIN_*` (admin pertama). Jangan memakai karakter spasi/kutip di password.

## 4. systemd + sudoers

```bash
sudo cp deploy/systemd/potomotopro.service /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable potomotopro
# izinkan deploy me-restart layanan TANPA password (hanya perintah ini):
echo 'potomotopro ALL=(root) NOPASSWD: /usr/bin/systemctl restart potomotopro, /usr/bin/systemctl is-active potomotopro' | sudo tee /etc/sudoers.d/potomotopro
sudo chmod 440 /etc/sudoers.d/potomotopro
```
Unit mendengarkan **hanya di 127.0.0.1**, dibatasi `MemoryMax=768M`, dan hanya boleh menulis ke `shared/` dan `releases/`
(`ProtectSystem=strict`). Sesuaikan `MemoryMax` bila VPS Anda lebih besar.

## 5. Deploy pertama

```bash
sudo -u potomotopro bash /var/www/potomotopro/repo/deploy/deploy.sh          # default: origin/main
cd /var/www/potomotopro/current && sudo -u potomotopro npm run db:seed        # admin pertama + konten awal (aman diulang)
```
Lalu **segera**: login di `https://domain/admin`, ganti password di *Akun Saya*, kosongkan `SEED_ADMIN_PASSWORD` di `.env`.
(Tambahan: `npm run admin:create -- --reset-password` bila lupa password.)

## 6. Nginx + HTTPS

```bash
sudo cp deploy/nginx/potomotopro-proxy.conf /etc/nginx/snippets/
sudo cp deploy/nginx/potomotopro.conf /etc/nginx/sites-available/potomotopro      # ganti example.com
sudo ln -s /etc/nginx/sites-available/potomotopro /etc/nginx/sites-enabled/ && sudo rm -f /etc/nginx/sites-enabled/default
```
Sertifikat dulu (Nginx belum bisa start dengan blok 443 tanpa sertifikat). Cara termudah: sementara nonaktifkan blok `443`
atau gunakan `certbot certonly --nginx -d example.com -d www.example.com`, lalu:
```bash
sudo nginx -t && sudo systemctl reload nginx
sudo certbot renew --dry-run          # pembaruan otomatis (timer certbot sudah terpasang oleh paket)
```
Yang diterapkan konfigurasi ini (semua **diuji** dengan Nginx sungguhan): redirect HTTP→HTTPS dan www→apex; HSTS;
`/uploads/*.webp` disajikan langsung (cache 1 tahun, `immutable`) dan tetap tersaji saat aplikasi mati;
`/uploads/_private/` (file asli), path traversal, dan dotfile → 404; rate limit login (10/menit, burst 5 → 429),
upload, dan API; `client_max_body_size 12m` (→ 413); gzip; `X-Real-IP` ditimpa dengan `$remote_addr`;
halaman pemeliharaan saat aplikasi mati (502/503/504). Catatan: Nginx ≥ 1.25.1 memberi peringatan *deprecated* untuk
`listen … http2` — aman; boleh diganti `http2 on;`.

## 7. Jadwal otomatis

```bash
sudo cp deploy/systemd/potomotopro-{backup,maintenance}.{service,timer} /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now potomotopro-backup.timer potomotopro-maintenance.timer
systemctl list-timers | grep potomotopro
```
Backup harian 02:30, pemeliharaan (hapus sesi kedaluwarsa & audit log > 180 hari) 03:15. Detail backup: [BACKUP_RESTORE.md](BACKUP_RESTORE.md).

## 8. Smoke test setelah deploy

```bash
curl -sI https://example.com | grep -i -E "^HTTP|strict-transport|content-security-policy"   # 200, HSTS, CSP bernonce
curl -s  https://example.com/robots.txt | grep Sitemap                                         # https://example.com/sitemap.xml
curl -so /dev/null -w "%{http_code}\n" https://example.com/admin                                # 307 → /admin/login
systemctl status potomotopro --no-pager | head -5 ; journalctl -u potomotopro -n 20 --no-pager  # log JSON, tanpa error
```
Lalu manual (±10 menit): login → ubah Hero → upload 2 foto → publish → buka `/gallery` & lightbox → hapus 1 foto →
**restart** (`sudo systemctl restart potomotopro`) dan **deploy ulang** → foto masih ada. Terakhir jalankan `npm run uploads:reconcile`
dan uji restore ke database sementara (BACKUP_RESTORE.md §4). Ukur Lighthouse pada URL produksi dengan foto asli (target PRD: Core Web Vitals baik).

## 9. Deploy berikutnya, rollback, troubleshooting

| Tugas | Perintah |
|---|---|
| Deploy `origin/main` | `sudo -u potomotopro /var/www/potomotopro/repo/deploy/deploy.sh` |
| Deploy tag/commit tertentu | `… deploy.sh v1.2.0` |
| Rollback cepat | `sudo -u potomotopro /var/www/potomotopro/current/deploy/rollback.sh` |
| Log aplikasi | `journalctl -u potomotopro -f` (JSON per baris; cari `"level":"error"`) |
| Admin lupa password | `cd …/current && SEED_ADMIN_EMAIL=… SEED_ADMIN_PASSWORD=… npm run admin:create -- --reset-password` |

`deploy.sh` selalu: build di folder baru → **backup DB** → migrate → ganti symlink → restart → health check; bila health check
gagal otomatis kembali ke rilis sebelumnya. Build yang gagal **tidak** mengubah rilis aktif. Migrasi bersifat maju-saja: rollback
kode tidak membatalkan skema; jika skema harus dipulihkan, gunakan dump pra-migrasi (BACKUP_RESTORE.md §3). Rilis lama (5 terakhir)
dipertahankan; rilis yang gagal health check tetap ada sampai tersaring oleh rotasi.

- **502 Bad Gateway:** `systemctl status potomotopro`, `journalctl -u potomotopro -n 100`; sering karena `.env` salah/DB tak terjangkau.
- **Foto 404 setelah deploy:** pastikan `UPLOAD_DIR` = `/var/www/potomotopro/shared/uploads` dan Nginx `root /var/www/potomotopro/shared`.
- **Login selalu "terlalu banyak percobaan":** `X-Real-IP` tidak diteruskan (periksa snippet proxy) sehingga semua pengunjung berbagi satu IP.
- **Memperbarui Node/dependency:** lakukan di staging; `npm audit --omit=dev` harus 0 sebelum deploy.

## 10. Pemetaan checklist PRD §11

| # | PRD | Di mana |
|---|---|---|
| 1 | Server & user non-root | §1 |
| 2 | Node LTS & Nginx | §1 |
| 3 | DB & user khusus | §2 |
| 4 | Environment variables | §3 |
| 5–6 | Install, build, migration | §5 (`deploy.sh`) |
| 7 | Direktori upload persisten | §0, §3 |
| 8 | Process manager | §4 (systemd) |
| 9–10 | Nginx reverse proxy + HTTPS | §6 |
| 11 | Admin pertama | §5 |
| 12 | Uji upload/edit/delete/public | §8 |
| 13–14 | Backup + dokumentasi restore | §7, [BACKUP_RESTORE.md](BACKUP_RESTORE.md) |
