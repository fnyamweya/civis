#!/bin/bash
set -e

echo "Resetting database..."

# Drop and recreate
docker-compose exec -T postgres psql -U juris -d postgres -c "DROP DATABASE IF EXISTS juris_dev;"
docker-compose exec -T postgres psql -U juris -d postgres -c "CREATE DATABASE juris_dev;"

# Run migrations
for file in db/migrations/*.sql; do
    echo "Running $file..."
    docker-compose exec -T postgres psql -U juris -d juris_dev -f "/docker-entrypoint-initdb.d/$(basename $file)"
done

echo "Database reset complete!"
