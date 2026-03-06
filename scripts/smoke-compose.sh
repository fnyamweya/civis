#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
cd "$ROOT_DIR"

if [[ ! -f .env ]]; then
  if [[ -f .env.template ]]; then
    cp .env.template .env
    echo "Created .env from .env.template"
  else
    echo "Missing .env and .env.template" >&2
    exit 1
  fi
fi

set -a
source .env
set +a

docker compose down -v

docker compose build --no-cache

docker compose up -d --remove-orphans

for i in {1..60}; do
  if curl -fsS http://localhost:3000/health/ready > /dev/null 2>&1; then
    break
  fi
  sleep 2
  if [[ $i -eq 60 ]]; then
    echo "API not ready after timeout" >&2
    exit 1
  fi
done

curl -fsS http://localhost:3000/health/live > /dev/null 2>&1
curl -fsS http://localhost:3000/health/ready > /dev/null 2>&1
curl -fsS http://localhost:3000/version > /dev/null 2>&1

headers=$(curl -s -D - http://localhost:3000/health/live -o /dev/null)
if ! echo "$headers" | grep -qi "X-Juris-App-Version"; then
  echo "Missing X-Juris-App-Version header" >&2
  exit 1
fi
if ! echo "$headers" | grep -qi "X-Juris-Git-Sha"; then
  echo "Missing X-Juris-Git-Sha header" >&2
  exit 1
fi
if ! echo "$headers" | grep -qi "X-Juris-Contract-Snapshot"; then
  echo "Missing X-Juris-Contract-Snapshot header" >&2
  exit 1
fi

latest_file=$(ls db/migrations | sort | tail -n 1)
latest_db=$(docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -t -c "SELECT id FROM schema_migrations ORDER BY id DESC LIMIT 1;" | tr -d ' ' | tr -d '\n')
count_db=$(docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -t -c "SELECT COUNT(*) FROM schema_migrations;" | tr -d ' ' | tr -d '\n')

if [[ "$latest_db" != "$latest_file" ]]; then
  echo "Latest migration mismatch: expected $latest_file, got $latest_db" >&2
  exit 1
fi

if [[ "$count_db" -lt 1 ]]; then
  echo "No migrations applied" >&2
  exit 1
fi

code=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/api/v1/matters)
if [[ "$code" -ge 500 || "$code" == "000" ]]; then
  echo "API workflow call failed with status $code" >&2
  exit 1
fi

echo "PASS"
