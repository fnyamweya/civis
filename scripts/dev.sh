#!/bin/bash
set -e

echo "Starting development environment..."

# Start infrastructure
docker-compose up -d postgres redis

# Wait for services
echo "Waiting for Postgres..."
until docker-compose exec -T postgres pg_isready -U civis -d civis_dev; do
  sleep 1
done

echo "Waiting for Redis..."
until docker-compose exec -T redis redis-cli ping; do
  sleep 1
done

# Run migrations
echo "Running migrations..."
for file in db/migrations/*.sql; do
    docker-compose exec -T postgres psql -U civis -d civis_dev -f "/docker-entrypoint-initdb.d/$(basename $file)" 2>/dev/null || true
done

# Start dev server
echo "Starting API server..."
pnpm run dev
