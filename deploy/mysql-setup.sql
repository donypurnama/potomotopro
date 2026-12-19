-- Jalankan sebagai root: sudo mysql < deploy/mysql-setup.sql   (GANTI semua password!)
-- Tiga user dengan hak minimum (PRD §10: least-privilege database user).

CREATE DATABASE IF NOT EXISTS potomotopro CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 1) Aplikasi (runtime): hanya DML. Tidak bisa DROP/ALTER/CREATE.
CREATE USER IF NOT EXISTS 'potomotopro_app'@'127.0.0.1' IDENTIFIED BY 'GANTI_PASSWORD_APP';
GRANT SELECT, INSERT, UPDATE, DELETE ON potomotopro.* TO 'potomotopro_app'@'127.0.0.1';

-- 2) Migrasi (hanya dipakai saat deploy/restore): DDL + DML.
CREATE USER IF NOT EXISTS 'potomotopro_migrate'@'127.0.0.1' IDENTIFIED BY 'GANTI_PASSWORD_MIGRATE';
GRANT ALL PRIVILEGES ON potomotopro.* TO 'potomotopro_migrate'@'127.0.0.1';

-- 3) Backup: baca-saja (mysqldump --single-transaction --no-tablespaces cukup dengan SELECT).
CREATE USER IF NOT EXISTS 'potomotopro_backup'@'127.0.0.1' IDENTIFIED BY 'GANTI_PASSWORD_BACKUP';
GRANT SELECT, LOCK TABLES, SHOW VIEW ON potomotopro.* TO 'potomotopro_backup'@'127.0.0.1';

FLUSH PRIVILEGES;
