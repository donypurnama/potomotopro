#!/usr/bin/env bash
# Kembali ke rilis sebelumnya (symlink 'previous'). Tidak membatalkan migrasi database:
# migrasi hanya menambah/mengubah skema ke depan; bila skema harus dipulihkan, gunakan restore.sh
# dengan dump yang diambil deploy.sh sebelum migrasi (BACKUP_DIR/db).
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=lib.sh
source "$HERE/lib.sh"
APP_ROOT="${APP_ROOT:-/var/www/potomotopro}"
RESTART_CMD="${RESTART_CMD:-sudo -n systemctl restart potomotopro}"
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:3000/robots.txt}"

PREV="$(readlink "$APP_ROOT/previous" 2>/dev/null || true)"
CUR="$(readlink "$APP_ROOT/current" 2>/dev/null || true)"
[ -n "$PREV" ] && [ -d "$PREV" ] || die "Tidak ada rilis sebelumnya ($APP_ROOT/previous)."
log "Rollback: $CUR -> $PREV"
swap_link "$PREV" "$APP_ROOT/current"
ln -sfn "$CUR" "$APP_ROOT/previous"   # agar rollback bisa dibalik
bash -c "$RESTART_CMD"
for i in $(seq 1 30); do curl -fsS -o /dev/null --max-time 3 "$HEALTH_URL" && { log "Rollback OK."; exit 0; }; sleep 1; done
die "Health check gagal setelah rollback. Periksa: journalctl -u potomotopro -n 100"
