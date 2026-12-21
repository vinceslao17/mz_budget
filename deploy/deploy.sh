#!/usr/bin/env bash
# Build the MZ Budget image from the current checkout and (re)start it.
# Usage: deploy/deploy.sh            build + start
#        deploy/deploy.sh --no-build restart with the existing image
set -euo pipefail

REPO="$(cd "$(dirname "$0")/.." && pwd)"
export MZ_BUDGET_DATA="${MZ_BUDGET_DATA:-$HOME/mz-budget-data}"
export MZ_BUDGET_UID="$(id -u)" MZ_BUDGET_GID="$(id -g)"

if [[ -n "$(git -C "$REPO" status --porcelain --untracked-files=no -- packages)" ]]; then
  echo "Uncommitted changes in packages/: commit or stash them first." >&2
  exit 1
fi

TAG="$(git -C "$REPO" rev-parse --short HEAD)"
export MZ_BUDGET_TAG="$TAG"

mkdir -p "$MZ_BUDGET_DATA"
chmod 700 "$MZ_BUDGET_DATA"

if [[ "${1:-}" != "--no-build" ]]; then
  echo "Building mz-budget:$TAG from $(git -C "$REPO" branch --show-current)…"
  docker build -f "$REPO/sync-server.Dockerfile" -t "mz-budget:$TAG" -t mz-budget:latest "$REPO"
fi

docker compose -f "$REPO/deploy/docker-compose.yml" up -d
echo "Waiting for the health check…"
for _ in $(seq 1 30); do
  status="$(docker inspect -f '{{.State.Health.Status}}' mz-budget 2>/dev/null || true)"
  [[ "$status" == "healthy" ]] && { echo "mz-budget:$TAG is healthy."; exit 0; }
  sleep 5
done
echo "mz-budget did not become healthy; see: docker logs mz-budget" >&2
exit 1
