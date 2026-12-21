#!/usr/bin/env bash
# ───────────────────────────────────────────────────────────────────
# Atomic web deploy for ddotsmediajobs.com — kills the .next/PM2 race.
#
# Builds into apps/web/.next-staging, then atomically swaps it into place and
# restarts pm2. The LIVE .next is never touched until a build fully succeeds, so a
# failed or concurrent build can't corrupt what's being served. A flock serializes
# deploys: a second concurrent run exits immediately with "deploy already in progress".
#
#   bash /opt/ddotsmediajobs/deploy-atomic.sh
# ───────────────────────────────────────────────────────────────────
set -Eeuo pipefail
# Only GitHub Actions (deploy.yml sets DEPLOY_VIA_ACTIONS=1) may deploy.
[ "${DEPLOY_VIA_ACTIONS:-}" = 1 ] || { echo "Deploys run only via GitHub Actions: Actions > CI / Deploy > Run workflow"; exit 64; }

APP_DIR="${APP_DIR:-/opt/ddotsmediajobs}"
WEB="$APP_DIR/apps/web"
PORT="${PORT:-3200}"
LOCK="/tmp/ddots-deploy.lock"

# ── Load guard: defer before anything is touched when the shared VPS is busy. ──
LOADAVG_FILE="${LOADAVG_FILE:-/proc/loadavg}" # overridable for tests
DEPLOY_MAX_LOAD="${DEPLOY_MAX_LOAD:-12}"
LOAD="$(cut -d' ' -f1 "$LOADAVG_FILE")"
if awk -v l="$LOAD" -v m="$DEPLOY_MAX_LOAD" 'BEGIN{exit !(l>m)}'; then
  echo "deferred: load $LOAD > $DEPLOY_MAX_LOAD, nothing changed"; exit 75
fi
# Build under low CPU/IO priority so the other sites on this box keep running (ionice optional).
PRIO=(nice -n 10)
command -v ionice >/dev/null 2>&1 && PRIO=(ionice -c3 nice -n 10)

# ── Single-flight: CI and manual deploys must never overlap. ──
exec 200>"$LOCK"
if ! flock -n 200; then
  echo "deploy already in progress"
  exit 17
fi

cd "$APP_DIR"
# Load env so the build sees DATABASE_URL etc. (Next reads apps/web/.env at runtime too.)
[ -f apps/web/.env ] && { set -a; . ./apps/web/.env; set +a; }

# ── pm2 helpers: only ddots-web is touched; `pm2 save` runs only when the app is newly started. ──
web_online(){ pm2 jlist 2>/dev/null | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const p=JSON.parse(s||"[]").find(x=>x.name==="ddots-web");process.exit(p&&p.pm2_env.status==="online"?0:1)})'; }
start_web(){ pm2 start ddots-web --update-env >/dev/null 2>&1 || ( cd "$WEB" && pm2 start node_modules/next/dist/bin/next --name ddots-web --update-env -- start -H 127.0.0.1 -p "$PORT" ); pm2 save >/dev/null 2>&1 || true; }
restart_web(){ pm2 restart ddots-web --update-env >/dev/null 2>&1 || start_web; }
# Snapshot of every pm2 app's name+status; other apps must not change state during a deploy.
snapshot(){ pm2 jlist 2>/dev/null | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{JSON.parse(s||"[]").forEach(x=>console.log(x.name,x.pm2_env.status))})' | sort > "$1"; }
check_others(){
  local snap_after changed=0 name st before
  snap_after="$(mktemp)"; snapshot "$snap_after"
  while read -r name st; do
    case "$name" in ddots-web|ddots-worker|"") continue;; esac
    before="$(awk -v n="$name" '$1==n{print $2}' "$SNAP_BEFORE")"
    if [ "$before" != "$st" ]; then echo "✗ other app status changed: $name ${before:-missing} -> $st"; changed=1; fi
  done < "$snap_after"
  rm -f "$snap_after" "$SNAP_BEFORE"
  [ "$changed" = 0 ] || exit 2
}
SNAP_BEFORE="$(mktemp)"; snapshot "$SNAP_BEFORE"; trap check_others EXIT

echo "▶ build → .next-staging"
rm -rf "$WEB/.next-staging"
# Run next directly (packages export raw TS via transpilePackages — no ^build needed) so
# turbo can't cache-replay or mis-key the distDir override. On failure `set -e` aborts here,
# BEFORE the swap, leaving the live .next untouched and the lock released on exit.
# One retry for transient network failures (e.g. the Google Fonts download during build).
BUILD=( env NODE_OPTIONS=--max-old-space-size=4096 NEXT_BUILD_DIR=.next-staging "${PRIO[@]}" pnpm exec next build )
if ! ( cd "$WEB" && "${BUILD[@]}" ); then
  echo "⚠ build failed — retrying once in 30s"
  sleep 30
  rm -rf "$WEB/.next-staging"
  ( cd "$WEB" && "${BUILD[@]}" )
fi

# A complete build must have these manifests; bail (non-zero) if the build was partial.
test -f "$WEB/.next-staging/prerender-manifest.json" || { echo "✗ staging build incomplete"; exit 1; }

# next start reads its config (incl. distDir + a files[] list) from required-server-files.json.
# The staging build baked ".next-staging" into every path there; rewrite to ".next" so the
# runtime (distDir defaults to .next) resolves correctly after the swap.
sed -i 's#\.next-staging#.next#g' "$WEB/.next-staging/required-server-files.json"

echo "▶ swap .next atomically"
# .next-old is kept (moved to .next-old.prev) until the new build is verified healthy.
rm -rf "$WEB/.next-old.prev"
[ -d "$WEB/.next-old" ] && mv "$WEB/.next-old" "$WEB/.next-old.prev"
[ -d "$WEB/.next" ] && mv "$WEB/.next" "$WEB/.next-old"
mv "$WEB/.next-staging" "$WEB/.next"

echo "▶ restart ddots-web"
restart_web
web_online || { echo "▶ ddots-web not online — pm2 start once"; start_web; }

# Health: / and /jobs must be 200; the first /jobs/<slug> link (if any) must be 200 with a <title>.
wait_code(){ for _ in $(seq 1 15); do [ "$(curl -s -o /dev/null -w '%{http_code}' -m 10 "$1" || true)" = 200 ] && return 0; sleep 2; done; return 1; }
healthy(){
  local base="http://127.0.0.1:${PORT}" slug page
  echo "▶ health check :$PORT"
  wait_code "$base/" && wait_code "$base/jobs" || return 1
  # Skip landing pages (directories under src/app/jobs, e.g. blue-visa, remote) so the check hits a real job.
  landing="$(find "$WEB/src/app/jobs" -mindepth 1 -maxdepth 1 -type d -printf '%f\n' 2>/dev/null | grep -v '^\[' || true)"
  slug="$(curl -s -m 10 "$base/jobs" | grep -oE 'href="/jobs/[^"?#]+"' | sed -E 's#href="/jobs/##; s#"$##' | grep -vxF -e "$landing" | head -n1 || true)"
  if [ -z "$slug" ]; then echo "· no job link on /jobs — job-page check skipped"; return 0; fi
  page="$(mktemp)"
  [ "$(curl -s -o "$page" -w '%{http_code}' -m 10 "$base/jobs/$slug")" = 200 ] || { rm -f "$page"; return 1; }
  grep -qE '<title>[^<]+</title>' "$page"; local rc=$?; rm -f "$page"; return $rc
}

if healthy; then
  rm -rf "$WEB/.next-old.prev"
  echo "✓ healthy — $(git rev-parse --short HEAD)"; exit 0
fi

# Unhealthy after swap → roll back to the previous build so the site never stays down.
echo "✗ unhealthy — rolling back to .next-old"
if [ -d "$WEB/.next-old" ]; then
  rm -rf "$WEB/.next"
  mv "$WEB/.next-old" "$WEB/.next"
  restart_web
  web_online || { echo "▶ rollback: not online — pm2 start once"; start_web; }
fi
exit 1
