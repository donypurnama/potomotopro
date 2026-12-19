#!/usr/bin/env bash
# Restore POTOMOTOPRO dari backup.sh.
#   ./restore.sh --db FILE.sql.gz [--files SNAPSHOT_DIR] [--yes]
# Opsi untuk LATIHAN restore (tidak menyentuh produksi):
#   --target-db-url mysql://user:pass@host/scratch_db   --target-upload-dir /tmp/uploads-restore
# Database tujuan harus sudah ada (kosong). Butuh user dengan hak DDL (MIGRATE_DATABASE_URL).
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=lib.sh
source "$HERE/lib.sh"

APP_ROOT="${APP_ROOT:-/var/www/potomotopro}"
load_env "${ENV_FILE:-$APP_ROOT/shared/.env}"

DB_FILE=""; FILES_DIR=""; YES=0; TARGET_DB_URL=""; TARGET_UPLOAD_DIR=""
while [ $# -gt 0 ]; do
  case "$1" in
    --db) DB_FILE="${2:?--db butuh path}"; shift ;;
    --files) FILES_DIR="${2:?--files butuh path}"; shift ;;
    --target-db-url) TARGET_DB_URL="${2:?}"; shift ;;
    --target-upload-dir) TARGET_UPLOAD_DIR="${2:?}"; shift ;;
    --yes) YES=1 ;;
    -h|--help) sed -n '2,8p' "$0"; exit 0 ;;
    *) die "argumen tidak dikenal: $1" ;;
  esac
  shift
done
[ -n "$DB_FILE" ] || [ -n "$FILES_DIR" ] || die "Tentukan --db dan/atau --files"

DB_URL="${TARGET_DB_URL:-${MIGRATE_DATABASE_URL:-${DATABASE_URL:-}}}"
UP_DIR="${TARGET_UPLOAD_DIR:-${UPLOAD_DIR:-}}"
IS_DRILL=0; if [ -n "$TARGET_DB_URL" ] || [ -n "$TARGET_UPLOAD_DIR" ]; then IS_DRILL=1; fi

# Produksi: aplikasi harus berhenti agar tidak menulis saat restore.
if [ "$IS_DRILL" = 0 ] && command -v systemctl >/dev/null 2>&1 && systemctl is-active --quiet potomotopro 2>/dev/null; then
  die "Layanan 'potomotopro' masih berjalan. Hentikan dulu: sudo systemctl stop potomotopro"
fi

if [ -n "$DB_FILE" ]; then
  [ -f "$DB_FILE" ] || die "File dump tidak ada: $DB_FILE"
  gzip -t "$DB_FILE" || die "Arsip dump rusak: $DB_FILE"
  if [ -f "$DB_FILE.sha256" ]; then
    expected="$(awk '{print $1}' "$DB_FILE.sha256")"
    [ "$(sha256_of "$DB_FILE")" = "$expected" ] || die "Checksum dump tidak cocok (file berubah/rusak)"
    log "Checksum dump cocok."
  fi
  [ -n "$DB_URL" ] || die "URL database tujuan tidak diketahui"
fi
if [ -n "$FILES_DIR" ]; then
  [ -d "$FILES_DIR" ] || die "Snapshot uploads tidak ada: $FILES_DIR"
  [ -n "$UP_DIR" ] || die "Folder upload tujuan tidak diketahui"
fi

log "RENCANA RESTORE"
[ -n "$DB_FILE" ] && log "  database : $DB_FILE  ->  $(url_part "$DB_URL" db)@$(url_part "$DB_URL" host)  (SEMUA tabel ditimpa)"
[ -n "$FILES_DIR" ] && log "  uploads  : $FILES_DIR  ->  $UP_DIR  (file di tujuan yang tidak ada di snapshot DIHAPUS)"
if [ "$YES" != 1 ]; then
  printf 'Ketik RESTORE untuk melanjutkan: '; read -r answer
  [ "$answer" = "RESTORE" ] || die "Dibatalkan."
fi

if [ -n "$DB_FILE" ]; then
  MYSQL_BIN="$(find_bin mariadb mysql)" || die "klien mysql/mariadb tidak ditemukan"
  CNF="$(make_cnf "$DB_URL")"; trap 'rm -f "$CNF"' EXIT
  log "Memulihkan database…"
  gzip -dc "$DB_FILE" | "$MYSQL_BIN" --defaults-extra-file="$CNF" "$(url_part "$DB_URL" db)"
  log "Database dipulihkan."
fi
if [ -n "$FILES_DIR" ]; then
  command -v rsync >/dev/null 2>&1 || die "rsync tidak ditemukan"
  mkdir -p "$UP_DIR"
  log "Memulihkan uploads…"
  rsync -a --delete "$FILES_DIR"/ "$UP_DIR"/
  log "Uploads dipulihkan."
fi

log "Selesai. Langkah berikut: (1) jalankan aplikasi, (2) 'npm run uploads:reconcile' untuk memeriksa konsistensi DB <-> file, (3) uji login dan gallery."
