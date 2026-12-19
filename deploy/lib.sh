#!/usr/bin/env bash
# Fungsi bersama untuk backup.sh / restore.sh / deploy.sh / rollback.sh. Di-source, bukan dijalankan.
# Kompatibel bash >= 3.2 (macOS untuk latihan lokal) dan bash 5 (Ubuntu 24.04).

log() { printf '%s %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$*"; }
die() { log "ERROR: $*" >&2; exit 1; }

find_bin() {
  local b
  for b in "$@"; do
    if command -v "$b" >/dev/null 2>&1; then command -v "$b"; return 0; fi
  done
  return 1
}

# Muat KEY=VALUE sederhana dari file env; TIDAK menimpa variabel yang sudah ada di lingkungan.
load_env() {
  local f="${1:-}" line key val
  [ -n "$f" ] && [ -f "$f" ] || return 0
  while IFS= read -r line || [ -n "$line" ]; do
    case "$line" in ''|\#*) continue ;; esac
    key="${line%%=*}"; val="${line#*=}"
    [[ "$key" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]] || continue
    val="${val%\"}"; val="${val#\"}"; val="${val%\'}"; val="${val#\'}"
    if [ -z "${!key+x}" ]; then export "$key=$val"; fi
  done < "$f"
}

# url_part mysql://user:pass@host:3306/db  user|password|host|port|db
url_part() {
  node -e '
    const u = new URL(process.argv[1]);
    const map = { user: decodeURIComponent(u.username), password: decodeURIComponent(u.password),
                  host: u.hostname, port: u.port || "3306", db: u.pathname.replace(/^\//, "") };
    process.stdout.write(map[process.argv[2]] ?? "");
  ' "$1" "$2"
}

# Tulis file kredensial klien sementara (chmod 600) dari URL; cetak path-nya. Kredensial tidak muncul di `ps`.
make_cnf() {
  local f
  f="$(mktemp)"; chmod 600 "$f"
  node -e '
    const u = new URL(process.argv[1]);
    const q = (s) => decodeURIComponent(s).replace(/\\/g, "\\\\").replace(/"/g, "\\\"");
    process.stdout.write(`[client]\nuser="${q(u.username)}"\npassword="${q(u.password)}"\nhost="${u.hostname}"\nport=${u.port || 3306}\n`);
  ' "$1" > "$f"
  printf '%s' "$f"
}

sha256_of() {
  if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1" | awk '{print $1}'; else shasum -a 256 "$1" | awk '{print $1}'; fi
}

# Ganti symlink secara atomik bila `mv -T` tersedia (GNU/Ubuntu); fallback ln -sfn (macOS).
swap_link() {
  local target="$1" link="$2"
  if mv --version >/dev/null 2>&1; then
    ln -sfn "$target" "$link.new" && mv -Tf "$link.new" "$link"
  else
    ln -sfn "$target" "$link"
  fi
}
