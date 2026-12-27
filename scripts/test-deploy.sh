#!/usr/bin/env bash
# Stub tests for the deploy path: guards, no-op, deferral mapping, workflow YAML. No network, no VPS.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
fails=0
expect(){ if [ "$2" = "$3" ]; then echo "ok - $1"; else echo "FAIL - $1 (want $2, got $3)"; fails=$((fails+1)); fi; }

# 1. Guards: refuse (64) without DEPLOY_VIA_ACTIONS=1; with it, reach the load guard (75) or the next step.
echo "99.00 0 0" > "$T/load-high"
for s in deploy-atomic.sh deploy/deploy-prod.sh deploy/deploy.sh; do
  env -u DEPLOY_VIA_ACTIONS APP_DIR="$T" bash "$ROOT/$s" >/dev/null 2>&1; expect "guard refuses $s" 64 $?
done
DEPLOY_VIA_ACTIONS=1 APP_DIR="$T" LOADAVG_FILE="$T/load-high" bash "$ROOT/deploy-atomic.sh" >/dev/null 2>&1; expect "guard passes deploy-atomic (defers on load)" 75 $?
DEPLOY_VIA_ACTIONS=1 APP_DIR="$T" LOADAVG_FILE="$T/load-high" bash "$ROOT/deploy/deploy-prod.sh" >/dev/null 2>&1; expect "guard passes deploy-prod (defers on load)" 75 $?
DEPLOY_VIA_ACTIONS=1 APP_DIR="$T" PATH="$T/empty" bash "$ROOT/deploy/deploy.sh" >/dev/null 2>&1; rc=$?
[ "$rc" != 64 ] && echo "ok - guard passes deploy/deploy.sh (rc $rc, not 64)" || { echo "FAIL - guard blocks deploy/deploy.sh with env set"; fails=$((fails+1)); }

# 2. Workflow: extract the SSH deploy script and the smoke step, parse YAML, check schedule/AUTO_DEPLOY condition.
JS_YAML="$(ls -d "$ROOT"/node_modules/.pnpm/js-yaml@*/node_modules/js-yaml | head -n1)"
WF="$ROOT/.github/workflows/deploy.yml"
JS_YAML="$JS_YAML" WF="$WF" OUT="$T" node -e '
const fs = require("fs"), y = require(process.env.JS_YAML), w = y.load(fs.readFileSync(process.env.WF, "utf8"));
const d = w.jobs.deploy, ssh = d.steps.find(s => (s.uses || "").startsWith("appleboy/ssh-action"));
const smoke = d.steps.find(s => s.name === "Public smoke test (no secrets)");
fs.writeFileSync(process.env.OUT + "/remote.sh", ssh.with.script);
fs.writeFileSync(process.env.OUT + "/smoke.sh", smoke.run);
const cond = String(d.if);
const checks = {
  "schedule cron */30": (w.on.schedule || []).some(s => s.cron === "*/30 * * * *"),
  "deploy if: schedule gated by AUTO_DEPLOY": /schedule.*AUTO_DEPLOY/.test(cond.replace(/\s+/g, " ")),
  "deploy if: manual dispatch kept": cond.includes("workflow_dispatch"),
  "deploy if: main only": cond.includes("refs/heads/main"),
};
for (const [k, v] of Object.entries(checks)) { console.log((v ? "ok - " : "FAIL - ") + "workflow " + k); if (!v) process.exitCode = 1; }
' ; expect "workflow YAML parses and conditions hold" 0 $?
bash -n "$T/remote.sh" && bash -n "$T/smoke.sh"; expect "bash -n workflow scripts" 0 $?

# 3. Remote script: no-op, deferral mapping (75 -> 0), pass-through (64), in a throwaway origin/clone.
git init -q -b main "$T/origin" && git -C "$T/origin" config user.email t@t.t && git -C "$T/origin" config user.name t
echo a > "$T/origin/f" && git -C "$T/origin" add f && git -C "$T/origin" commit -qm one && OLD=$(git -C "$T/origin" rev-parse HEAD)
git clone -q "$T/origin" "$T/app"
echo b > "$T/origin/f" && git -C "$T/origin" commit -qam two && NEW=$(git -C "$T/origin" rev-parse HEAD)
cd "$T/app" && printf '%s\n' deploy/ .last-deployed-sha >> .git/info/exclude && mkdir -p deploy
printf '%s\n' '[ "${DEPLOY_VIA_ACTIONS:-}" = 1 ] || exit 98' 'exit "${STUB_RC:?}"' > deploy/deploy-prod.sh
sed -e "s#/opt/ddotsmediajobs#$T/app#g" -e "s#/proc/loadavg#$T/load-ok#g" "$T/remote.sh" > "$T/remote.run.sh"
echo "1.00 0 0" > "$T/load-ok"

echo "$NEW" > .last-deployed-sha
out=$(bash "$T/remote.run.sh" 2>&1); rc=$?
expect "no-op exit 0 when state == origin/main" 0 $rc
grep -q "up to date, nothing to deploy" <<<"$out"; expect "no-op message" 0 $?

echo "$OLD" > .last-deployed-sha
out=$(STUB_RC=75 bash "$T/remote.run.sh" 2>&1); rc=$?
expect "deferred (75) mapped to exit 0" 0 $rc
grep -q "::notice::deferred (server busy)" <<<"$out"; expect "deferred notice printed" 0 $?

out=$(STUB_RC=64 bash "$T/remote.run.sh" 2>&1); rc=$?
expect "refusal (64) stays a failure" 64 $rc

echo "99.00 0 0" > "$T/load-ok"
out=$(bash "$T/remote.run.sh" 2>&1); rc=$?
expect "load guard deferral mapped to exit 0" 0 $rc

[ "$fails" = 0 ] && echo "ALL PASSED" || { echo "$fails FAILED"; exit 1; }
