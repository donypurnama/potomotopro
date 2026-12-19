# Backup & Restore

## 1. Apa yang di-backup

| Data | Lokasi | Cara | Isi sensitif? |
|---|---|---|---|
| Database | MySQL `potomotopro` | `mysqldump --single-transaction` → `db/potomotopro-<waktu>.sql.gz` + `.sha256` | **Ya**: hash password admin, audit log (IP) |
| Foto | `UPLOAD_DIR` (termasuk `_private/` file asli) | `rsync -a --link-dest` → `uploads/<waktu>/` (snapshot hard-link: file tak berubah tidak memakan disk lagi) | Foto asli (EXIF asli ada di `_private/`) |
| Kode & konfigurasi | git + `shared/.env` | git; **salin `.env` secara terpisah & aman** (tidak ada di backup otomatis) | `.env` berisi secret |

PRD: database dan uploads di-backup **terpisah**, tidak ada binary gambar di MySQL — itulah yang dilakukan skrip.
Rotasi: simpan `BACKUP_KEEP` (default 14) terbaru; yang terbaru tidak pernah terhapus. Backup yang diambil `deploy.sh` sebelum migrasi ikut dihitung.
Pemantauan sederhana: umur file `/var/backups/potomotopro/last-success` (> 26 jam = backup gagal).

> **Backup berisi hash password dan audit log.** Folder `chmod 700`. Salinan *offsite* WAJIB dienkripsi
> (mis. `rclone` ke remote bertipe `crypt`, atau `restic`/`borg`). Setel `OFFSITE_CMD` di `.env`; dijalankan setelah backup penuh.
> Backup di disk server yang sama **bukan** perlindungan terhadap kehilangan server.

## 2. Menjalankan backup

```bash
sudo -u potomotopro /var/www/potomotopro/current/deploy/backup.sh              # penuh (timer harian melakukan ini)
sudo -u potomotopro /var/www/potomotopro/current/deploy/backup.sh --db-only    # hanya database
```
Skrip gagal keras (exit ≠ 0, terlihat di `systemctl status potomotopro-backup`) bila dump rusak/tidak lengkap
(diverifikasi `gzip -t` dan penanda "Dump completed"). Berjalan dengan user DB **baca-saja** (`BACKUP_DATABASE_URL`).

## 3. Restore

> Selalu **hentikan aplikasi** dulu pada restore produksi: `sudo systemctl stop potomotopro`. `restore.sh` menolak berjalan bila masih aktif.
> Restore memakai user DDL (`MIGRATE_DATABASE_URL`). Database tujuan harus sudah ada. Skrip memverifikasi `gzip -t` dan checksum, lalu meminta ketik `RESTORE`.

**A. Bencana penuh (server baru):** pasang server (DEPLOYMENT.md §1–4), buat database kosong (`mysql-setup.sql`), letakkan `.env`, lalu:
```bash
cd /var/www/potomotopro/current/deploy      # atau repo/deploy bila belum ada rilis
./restore.sh --db /var/backups/potomotopro/db/potomotopro-<waktu>.sql.gz \
             --files /var/backups/potomotopro/uploads/<waktu>/
sudo systemctl start potomotopro && cd .. && npm run uploads:reconcile
```
**B. Hanya database** (salah hapus konten / migrasi bermasalah): `./restore.sh --db <dump>` (pakai dump pra-migrasi dari `deploy.sh`).
**C. Hanya foto:** `./restore.sh --files <snapshot>` (**file di tujuan yang tidak ada di snapshot dihapus** — pastikan snapshot yang benar).
**D. Satu foto terhapus:** salin berkas dari snapshot (`uploads/<waktu>/…`) ke `UPLOAD_DIR`, tetapi baris database-nya perlu
dari dump yang sesuai; praktis: restore DB ke database sementara (§4), ambil barisnya, atau pulihkan keduanya.
Setelah restore: login, buka `/gallery`, jalankan `npm run uploads:reconcile` (memeriksa file hilang/yatim).

## 4. Latihan restore (lakukan berkala, mis. tiap bulan) — tidak menyentuh produksi

```bash
sudo mysql -e "CREATE DATABASE potomotopro_restore CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
               GRANT ALL ON potomotopro_restore.* TO 'potomotopro_migrate'@'127.0.0.1';"
./restore.sh --db <dump> --files <snapshot> --yes \
  --target-db-url "mysql://potomotopro_migrate:***@127.0.0.1:3306/potomotopro_restore" \
  --target-upload-dir /tmp/uploads-restore
```
Bandingkan: jumlah baris per tabel, `CHECKSUM TABLE`, dan digest sha256 folder; lalu `sudo mysql -e "DROP DATABASE potomotopro_restore"; rm -rf /tmp/uploads-restore`.

## 5. Bukti uji (mesin pengembang, 18 Des 2026)

Sumber: database E2E nyata (30 media / 29 foto / 3 kategori / 4 layanan / 7 klien / 91 audit log) + 90 file upload.

| Pemeriksaan | Hasil |
|---|---|
| Backup memakai user **DML-saja** (`SELECT` cukup), bash 3.2 | OK |
| Snapshot kedua berbagi inode dengan yang pertama (hard-link) | OK |
| Rotasi `BACKUP_KEEP=2` setelah 3 backup | tersisa 2 dump + 2 snapshot |
| Restore: jawaban bukan `RESTORE` / dump rusak / checksum berubah | **ditolak**, database tujuan tetap kosong |
| Restore ke DB + folder baru: jumlah baris 10 tabel | **identik** |
| `CHECKSUM TABLE` (gallery_images, audit_logs, settings, pages) | **identik** |
| 90 file upload: digest sha256 folder | **identik** |
| Aplikasi dijalankan dari hasil restore: `/gallery`, thumbnail 200, login dengan password dari dump | OK |
| `uploads:reconcile` pada hasil restore | 0 yatim, 0 hilang |

Belum diuji: backup/restore pada **MySQL 8** (diuji pada MariaDB 12.2; format dump standar) dan `OFFSITE_CMD` (tergantung tujuan Anda).
Targetkan RPO ≤ 24 jam (backup harian) dan RTO ± 30–60 menit untuk server baru (§3A).
