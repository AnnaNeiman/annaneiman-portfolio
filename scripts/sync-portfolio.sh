#!/usr/bin/env bash
#
# sync-portfolio.sh: build the Eleventy site in sidecar and publish it to this repo.
# One way only: sidecar -> this repo. It builds with BASE_PATH so links work at
# https://annaneiman.github.io/annaneiman-portfolio/, copies the build here, runs the
# checks in tests/, shows what changed, then commits and (after a y) pushes.
#
# Usage:  ./scripts/sync-portfolio.sh
# Source: PORTFOLIO_SRC overrides the site folder. The default is the Eleventy worktree until that branch is merged into sidecar main.
set -euo pipefail
SRC="${PORTFOLIO_SRC:-/Users/Anna/sidecar/.worktrees/portfolio-eleventy-case-template/anna/portfolio/site}"
DST="$HOME/annaneiman-portfolio"
BASE="${BASE_PATH:-/annaneiman-portfolio}"   # use BASE_PATH= (empty) once annaneiman.design points here
OUT="$(mktemp -d)"
[ -f "$SRC/eleventy.config.js" ] || { echo "No Eleventy site at $SRC"; exit 1; }
echo "==> Building $SRC (BASE_PATH=$BASE)"
(cd "$SRC" && BASE_PATH="$BASE" npx eleventy --output="$OUT" >/tmp/eleventy-sync.log 2>&1) || { tail -20 /tmp/eleventy-sync.log; exit 1; }
cd "$DST"
echo "==> Copying the build into $DST"
rsync -a --delete --exclude='.git/' --exclude='.github/' --exclude='.gitignore' --exclude='.nojekyll' \
  --exclude='tests/' --exclude='scripts/' --exclude='README.md' "$OUT/" "$DST/"
echo "==> Checks (axe, links)"
(cd tests && { [ -d node_modules ] || npm install --silent >/dev/null 2>&1; } && node axe.mjs >/tmp/axe-sync.log 2>&1 && node links.mjs >/tmp/links-sync.log 2>&1) \
  || { echo "!! A check failed. Nothing committed. See /tmp/axe-sync.log and /tmp/links-sync.log"; tail -15 /tmp/axe-sync.log; exit 1; }
echo "    axe and links: PASS"
git add -A
if git diff --cached --quiet; then echo "==> Nothing changed. The repo already matches the build."; exit 0; fi
git diff --cached --stat | tail -15
read -r -p "==> Commit message [Sync site update from sidecar]: " msg
git commit -q -m "${msg:-Sync site update from sidecar}"
read -r -p "==> Push to origin/$(git branch --show-current)? [y/N] " ans
case "$ans" in [yY]|[yY][eE][sS]) git push origin "$(git branch --show-current)"; echo "==> Pushed. Live in about a minute." ;; *) echo "==> Skipped push." ;; esac
