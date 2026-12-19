#!/usr/bin/env bash
# Deploy rilis baru POTOMOTOPRO (dijalankan di server sebagai user 'potomotopro').
#   ./deploy.sh [GIT_REF]            default: origin/main (dari $REPO_DIR, hasil git clone)
#   ./deploy.sh --from-dir /path     deploy dari folder kerja (tanpa git)
# Alur: salin kode -> npm ci -> build -> BACKUP DB -> migrate -> pindah symlink 'current' -> restart
#       -> health check -> (gagal? kembali ke rilis sebelumnya). Folder UPLOAD_DIR TIDAK PERNAH disentuh.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=lib.sh
source "$HERE/lib.sh"

APP_ROOT="${APP_ROOT:-/var/www/potomotopro}"
REPO_DIR="${REPO_DIR:-$APP_ROOT/repo}"
ENV_FILE="${ENV_FILE:-$APP_ROOT/shared/.env}"
KEEP_RELEASES="${KEEP_RELEASES:-5}"
RESTART_CMD="${RESTART_CMD:-sudo -n systemctl restart potomotopro}"
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:3000/robots.txt}"
HEALTH_TRIES="${HEALTH_TRIES:-30}"

REF="origin/main"; FROM_DIR=""
while [ $# -gt 0 ]; do
  case "$1" in
    --from-dir) FROM_DIR="${2:?--from-dir butuh path}"; shift ;;
    -h|--help) sed -n '2,7p' "$0"; exit 0 ;;
    -*) die "opsi tidak dikenal: $1" ;;
    *) REF="$1" ;;
  esac
  shift
done

[ -f "$ENV_FILE" ] || die "File env tidak ada: $ENV_FILE (salin dari deploy/env.production.example)"
# JANGAN mengekspor isi .env ke shell ini: NODE_ENV=production membuat `npm ci` melewati devDependencies
# (Tailwind/TypeScript) yang diperlukan untuk build. Baca hanya yang dibutuhkan, di subshell.
UPLOAD_DIR="$( load_env "$ENV_FILE"; printf '%s' "${UPLOAD_DIR:-}" )"
[ -n "${UPLOAD_DIR:-}" ] || die "UPLOAD_DIR belum diset di $ENV_FILE"
case "$UPLOAD_DIR" in "$APP_ROOT"/releases/*) die "UPLOAD_DIR tidak boleh berada di dalam folder releases (akan hilang saat deploy)";; esac
mkdir -p "$UPLOAD_DIR" "$APP_ROOT/releases"
[ -w "$UPLOAD_DIR" ] || die "UPLOAD_DIR tidak dapat ditulis: $UPLOAD_DIR"

command -v node >/dev/null || die "node tidak ditemukan"
log "Node $(node -v), npm $(npm -v)"

# --- 1. Siapkan rilis ---
if [ -n "$FROM_DIR" ]; then
  LABEL="dir"
else
  git -C "$REPO_DIR" fetch --prune origin
  LABEL="$(git -C "$REPO_DIR" rev-parse --short "$REF")"
fi
REL="$APP_ROOT/releases/$(date +%Y%m%d-%H%M%S)-$LABEL"
mkdir -p "$REL"
trap 'rc=$?; if [ $rc -ne 0 ] && [ -z "${SWITCHED:-}" ]; then log "Deploy gagal sebelum pergantian; rilis aktif TIDAK berubah. Membersihkan $REL"; rm -rf "$REL"; fi' EXIT
if [ -n "$FROM_DIR" ]; then
  rsync -a --exclude node_modules --exclude .next --exclude .git --exclude '.env*' --exclude 'uploads*' \
        --exclude test-results --exclude playwright-report "$FROM_DIR"/ "$REL"/
else
  git -C "$REPO_DIR" archive "$REF" | tar -x -C "$REL"
fi
ln -s "$ENV_FILE" "$REL/.env"
log "Rilis: $REL"

# --- 2. Install + build (di folder rilis baru; rilis aktif tetap melayani) ---
cd "$REL"
npm ci --include=dev --no-audit --no-fund
npm run build

# --- 3. Backup database sebelum migrasi (migrasi hanya maju; pemulihan = restore dump) ---
log "Backup database sebelum migrasi…"
"$REL/deploy/backup.sh" --db-only

# --- 4. Migrasi ---
log "Migrasi database…"
npm run db:migrate

# --- 5. Ganti rilis + restart + health check ---
PREV="$(readlink "$APP_ROOT/current" 2>/dev/null || true)"
OLD_PREV="$(readlink "$APP_ROOT/previous" 2>/dev/null || true)"   # dipulihkan bila rollback otomatis terjadi
[ -n "$PREV" ] && ln -sfn "$PREV" "$APP_ROOT/previous"
swap_link "$REL" "$APP_ROOT/current"
SWITCHED=1
log "current -> $REL"
bash -c "$RESTART_CMD"

ok=0
for i in $(seq 1 "$HEALTH_TRIES"); do
  if curl -fsS -o /dev/null --max-time 3 "$HEALTH_URL"; then ok=1; break; fi
  sleep 1
done
if [ "$ok" != 1 ]; then
  log "Health check GAGAL ($HEALTH_URL)."
  if [ -n "$PREV" ] && [ -d "$PREV" ]; then
    log "Rollback otomatis ke $PREV"
    swap_link "$PREV" "$APP_ROOT/current"
    if [ -n "$OLD_PREV" ]; then ln -sfn "$OLD_PREV" "$APP_ROOT/previous"; else rm -f "$APP_ROOT/previous"; fi
    bash -c "$RESTART_CMD" || true
    die "Deploy dibatalkan; rilis sebelumnya dipulihkan. Periksa: journalctl -u potomotopro -n 100"
  fi
  die "Health check gagal dan tidak ada rilis sebelumnya untuk rollback."
fi
log "Health check OK."

# --- 6. Bersihkan rilis lama (sisakan KEEP_RELEASES terbaru + current + previous) ---
CUR="$(readlink "$APP_ROOT/current")"; PRV="$(readlink "$APP_ROOT/previous" 2>/dev/null || true)"
find "$APP_ROOT/releases" -mindepth 1 -maxdepth 1 -type d | sort -r | tail -n +$((KEEP_RELEASES + 1)) | while read -r d; do
  if [ "$d" != "$CUR" ] && [ "$d" != "$PRV" ]; then log "Hapus rilis lama: $d"; rm -rf "$d"; fi
done
log "Deploy selesai: $REL"
