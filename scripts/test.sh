#!/bin/bash
set -e

echo "Starting test environment..."

# Start test infrastructure
docker-compose up -d postgres-test redis-test

# Wait for services
echo "Waiting for test Postgres..."
until docker-compose exec -T postgres-test pg_isready -U civis -d civis_test; do
  sleep 1
done

# Run tests
echo "Running tests..."
pnpm test "$@"
