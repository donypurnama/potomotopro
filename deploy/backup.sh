#!/usr/bin/env bash
# Backup POTOMOTOPRO: dump database (gzip) + snapshot folder upload (rsync hard-link: hemat disk).
#   ./backup.sh              database + uploads
#   ./backup.sh --db-only    hanya database (dipakai deploy.sh sebelum migrasi)
#   ./backup.sh --files-only hanya uploads
# Konfigurasi dari environment atau $APP_ROOT/shared/.env (lihat deploy/env.production.example).
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=lib.sh
source "$HERE/lib.sh"

APP_ROOT="${APP_ROOT:-/var/www/potomotopro}"
load_env "${ENV_FILE:-$APP_ROOT/shared/.env}"

MODE=all
while [ $# -gt 0 ]; do
  case "$1" in
    --db-only) MODE=db ;;
    --files-only) MODE=files ;;
    -h|--help) sed -n '2,8p' "$0"; exit 0 ;;
    *) die "argumen tidak dikenal: $1" ;;
  esac
  shift
done

BACKUP_DIR="${BACKUP_DIR:-/var/backups/potomotopro}"
KEEP="${BACKUP_KEEP:-14}"
STAMP="$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR/db" "$BACKUP_DIR/uploads"
chmod 700 "$BACKUP_DIR"
CNF=""
trap '[ -n "$CNF" ] && rm -f "$CNF"' EXIT

if [ "$MODE" != files ]; then
  URL="${BACKUP_DATABASE_URL:-${DATABASE_URL:-}}"
  [ -n "$URL" ] || die "BACKUP_DATABASE_URL atau DATABASE_URL belum diset"
  DUMP="$(find_bin mariadb-dump mysqldump)" || die "mysqldump/mariadb-dump tidak ditemukan (apt install mysql-client)"
  CNF="$(make_cnf "$URL")"
  DB="$(url_part "$URL" db)"
  OUT="$BACKUP_DIR/db/potomotopro-$STAMP.sql.gz"

  OPTS=(--single-transaction --skip-lock-tables --default-character-set=utf8mb4 --hex-blob)
  # --no-tablespaces menghindari kebutuhan hak PROCESS pada MySQL 8; tidak semua varian mengenalnya.
  if "$DUMP" --help 2>/dev/null | grep -q -- '--no-tablespaces'; then OPTS+=(--no-tablespaces); fi

  log "Dump database '$DB' -> $OUT"
  "$DUMP" --defaults-extra-file="$CNF" "${OPTS[@]}" "$DB" | gzip -9 > "$OUT.tmp"
  gzip -t "$OUT.tmp" || die "arsip dump rusak"
  gzip -dc "$OUT.tmp" | tail -n 5 | grep -q "Dump completed" || die "dump tidak lengkap (penanda 'Dump completed' tidak ada)"
  mv "$OUT.tmp" "$OUT"
  echo "$(sha256_of "$OUT")  $(basename "$OUT")" > "$OUT.sha256"
  log "Database OK ($(du -h "$OUT" | cut -f1))"
fi

if [ "$MODE" != db ]; then
  SRC="${UPLOAD_DIR:-}"
  [ -n "$SRC" ] && [ -d "$SRC" ] || die "UPLOAD_DIR tidak diset atau bukan folder: '$SRC'"
  command -v rsync >/dev/null 2>&1 || die "rsync tidak ditemukan (apt install rsync)"
  DEST="$BACKUP_DIR/uploads/$STAMP"
  LINK=()
  if [ -d "$BACKUP_DIR/uploads/latest" ]; then LINK=(--link-dest="$(cd "$BACKUP_DIR/uploads/latest" && pwd -P)"); fi
  log "Snapshot uploads '$SRC' -> $DEST"
  rsync -a ${LINK[@]+"${LINK[@]}"} "$SRC"/ "$DEST"/
  ln -sfn "$DEST" "$BACKUP_DIR/uploads/latest"
  log "Uploads OK ($(find "$DEST" -type f | wc -l | tr -d ' ') file)"
fi

# Rotasi berbasis jumlah: simpan $KEEP terbaru, tidak pernah menghapus yang terbaru.
# (find, bukan ls: ls pada glob kosong gagal dan `pipefail` akan menghentikan skrip)
find "$BACKUP_DIR/db" -maxdepth 1 -type f -name 'potomotopro-*.sql.gz' | sort -r | tail -n +$((KEEP + 1)) | while read -r f; do rm -f "$f" "$f.sha256"; done
find "$BACKUP_DIR/uploads" -mindepth 1 -maxdepth 1 -type d -name '20*-*' | sort -r | tail -n +$((KEEP + 1)) | while read -r d; do rm -rf "$d"; done

if [ -n "${OFFSITE_CMD:-}" ] && [ "$MODE" = all ]; then
  log "Menjalankan OFFSITE_CMD"
  bash -c "$OFFSITE_CMD" || die "OFFSITE_CMD gagal"
fi

date '+%Y-%m-%dT%H:%M:%S%z' > "$BACKUP_DIR/last-success"
log "Backup selesai."
