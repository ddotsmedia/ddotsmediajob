#!/usr/bin/env bash
# ───────────────────────────────────────────────────────────────────
# DdotsMediaJobs — production update for THIS server (ddotsmediajobs.com).
# Tailored to the live box: shared host, Node 20, app on port 3050,
# reuses host Postgres/Redis, fronted by existing host nginx.
# The CI workflow does `git pull` first, then runs this. Safe to run by hand:
#   bash /opt/ddotsmediajobs/deploy/deploy-prod.sh
# ───────────────────────────────────────────────────────────────────
set -Eeuo pipefail
# Only GitHub Actions (deploy.yml sets DEPLOY_VIA_ACTIONS=1; inherited by deploy-atomic.sh) may deploy.
[ "${DEPLOY_VIA_ACTIONS:-}" = 1 ] || { echo "Deploys run only via GitHub Actions: Actions > CI / Deploy > Run workflow"; exit 64; }

APP_DIR="${APP_DIR:-/opt/ddotsmediajobs}"
PORT="${PORT:-3200}"
cd "$APP_DIR"

# Load guard (same rule as deploy-atomic.sh): defer before install/migrate when the box is busy.
LOAD="$(cut -d' ' -f1 "${LOADAVG_FILE:-/proc/loadavg}")"
if awk -v l="$LOAD" -v m="${DEPLOY_MAX_LOAD:-12}" 'BEGIN{exit !(l>m)}'; then
  echo "deferred: load $LOAD > ${DEPLOY_MAX_LOAD:-12}, nothing changed"; exit 75
fi

# Env lives at apps/web/.env on the VPS. Load it if present; warn (don't abort)
# if it's missing so a transient state never blocks a deploy.
ENV_FILE="apps/web/.env"
if [ -f "$ENV_FILE" ]; then
  set -a; . "./$ENV_FILE"; set +a
else
  echo "⚠ $ENV_FILE missing — deployment may fail"
fi
export PORT
# Ensure drizzle-kit migrate sees DATABASE_URL even if the sourcing above was skipped.
# TODO rotate and move to env: the DB password currently lives in apps/web/.env in plaintext.
export DATABASE_URL="$(grep -E '^DATABASE_URL=' "$ENV_FILE" 2>/dev/null | head -n1 | cut -d= -f2- | tr -d '\"' || true)"

# ── Migrations run only when this deploy's diff touches the drizzle folder (packages/db/drizzle,
#    per packages/db/drizzle.config.ts `out`). State = last deployed sha. ──
STATE="$APP_DIR/.last-deployed-sha"
NEW_SHA="$(git rev-parse HEAD)"
[ -f "$STATE" ] || { echo "✗ state file missing - nothing changed"; exit 1; }
OLD_SHA="$(cat "$STATE")"
git cat-file -e "$OLD_SHA^{commit}" 2>/dev/null || { echo "✗ state sha $OLD_SHA unknown - nothing changed"; exit 1; }
MIG_DIR="packages/db/drizzle"
MIGRATE=0
if [ "$OLD_SHA" != "$NEW_SHA" ] && [ -n "$(git diff --name-only "$OLD_SHA" "$NEW_SHA" -- "$MIG_DIR")" ]; then MIGRATE=1; fi

if [ "$MIGRATE" = 1 ]; then
  # Backup before any change: need free space >= max(2 GB, 2x the previous dump). Abort if it fails.
  BK_DIR="${BACKUP_DIR:-/opt/backups}"; mkdir -p "$BK_DIR"
  NEED=$((2 * 1024 * 1024 * 1024))
  PREV="$(ls -t "$BK_DIR"/ddotsmediajobs-predeploy-*.dump 2>/dev/null | head -n1 || true)"
  if [ -n "$PREV" ] && [ $(( $(stat -c %s "$PREV") * 2 )) -gt "$NEED" ]; then NEED=$(( $(stat -c %s "$PREV") * 2 )); fi
  FREE="$(df -PB1 "$BK_DIR" | awk 'NR==2{print $4}')"
  [ "$FREE" -ge "$NEED" ] || { echo "✗ backup aborted: free $FREE B < needed $NEED B - nothing changed"; exit 1; }
  BK="$BK_DIR/ddotsmediajobs-predeploy-$(date -u +%Y%m%dT%H%M%SZ).dump"
  # libpq does not parse a URL from the PGDATABASE env var, so split DATABASE_URL into PG* vars inside a
  # subshell (never on argv, so not visible in ps; never echoed). Aborts with nothing changed if it is empty.
  [ -n "$DATABASE_URL" ] || { echo "✗ DATABASE_URL empty - nothing changed"; exit 1; }
  if ! ( eval "$(node -e 'const u=new URL(process.env.DATABASE_URL);const q=s=>"\x27"+String(s).replace(/\x27/g,"\x27\\\x27\x27")+"\x27";console.log("export PGHOST="+q(u.hostname)+" PGPORT="+q(u.port||5432)+" PGUSER="+q(decodeURIComponent(u.username))+" PGPASSWORD="+q(decodeURIComponent(u.password))+" PGDATABASE="+q(u.pathname.slice(1)))')"; pg_dump -Fc -f "$BK" ); then rm -f "$BK"; echo "✗ backup failed - nothing changed"; exit 1; fi
  echo "✓ backup written: $BK"
else
  echo "no new migrations, skipping"
fi

echo "▶ install"; pnpm install --frozen-lockfile
echo "▶ privacy guard"; node scripts/check-public-email.mjs
if [ "$MIGRATE" = 1 ]; then echo "▶ migrate"; pnpm db:migrate; fi

# Atomic build + swap + web restart + health, serialized by flock (kills the .next race).
# A concurrent CI/manual deploy exits 17 ("deploy already in progress") — treat as success.
echo "▶ atomic web deploy"
bash "$APP_DIR/deploy-atomic.sh" || { rc=$?; [ "$rc" = "17" ] && { echo "another deploy is finishing it — ok"; exit 0; }; exit "$rc"; }

echo "▶ (re)start worker"
if pm2 describe ddots-worker >/dev/null 2>&1; then
  pm2 restart ddots-worker --update-env
else
  ( cd packages/api && pm2 start node_modules/.bin/tsx --name ddots-worker --update-env -- src/worker.ts )
fi
echo "$NEW_SHA" > "$STATE"
