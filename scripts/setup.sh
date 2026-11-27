#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

echo "==> Checking Docker"
docker info >/dev/null 2>&1 || { echo "Docker not running"; exit 1; }

echo "==> Starting Postgres + Redis"
docker compose up -d

echo "==> Waiting for Postgres healthy"
for i in $(seq 1 40); do
  s=$(docker inspect -f '{{.State.Health.Status}}' ms-postgres 2>/dev/null || echo "starting")
  echo "   postgres: $s"
  [ "$s" = "healthy" ] && break
  sleep 3
done
[ "$(docker inspect -f '{{.State.Health.Status}}' ms-postgres)" = "healthy" ] || { echo "Postgres not healthy"; exit 1; }

echo "==> Running migrations"
cd apps/api
npx prisma migrate deploy
npx prisma db seed
cd ../..

echo "==> Setup complete"