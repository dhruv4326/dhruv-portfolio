#!/bin/bash
# Updates this server to the latest main on GitHub. GitHub Actions runs it after the tests pass
# (.github/workflows/deploy.yml); you can also run it by hand: bash ~/portfolio/deploy/deploy.sh
set -euo pipefail

main() {
  cd "$(dirname "$(readlink -f "$0")")/.."
  exec 9>/tmp/portfolio-deploy.lock
  flock -w 600 9 # one deploy at a time

  # Edits made on the server would be lost or block the update, so stop and say so.
  if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
    echo "Files were edited on the server. Commit them to GitHub or undo them first:"
    git status --short --untracked-files=no
    exit 1
  fi

  local before
  before=$(git rev-parse HEAD)
  git fetch -q origin main
  git merge -q --ff-only origin/main
  echo "Deploying $(git log -1 --format='%h %s')"

  # If a build fails, the running site is left as it is.
  docker compose up -d --build --quiet-pull
  # The Caddyfile is mounted, not built in, so a change to it needs a new container.
  git diff --quiet "$before" HEAD -- deploy/Caddyfile || docker compose up -d --no-deps --force-recreate web

  local domain
  domain=$(grep '^DOMAIN=' .env | cut -d= -f2)
  for _ in $(seq 20); do
    if curl -fsS -m 5 --resolve "$domain:443:127.0.0.1" "https://$domain/api/health" 2>/dev/null | grep -q '"status":"ok"' &&
      [ "$(docker compose ps --status running -q | wc -l)" = 3 ]; then
      docker image prune -f >/dev/null # old, untagged builds
      echo "Live: https://$domain is healthy at $(git rev-parse --short HEAD)"
      exit 0
    fi
    sleep 3
  done
  echo "The site did not become healthy:"
  docker compose ps
  exit 1
}

main "$@"
