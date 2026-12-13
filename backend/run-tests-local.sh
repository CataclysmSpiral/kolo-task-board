#!/bin/bash
# Runs the backend tests against an isolated database inside the Docker Postgres
# (kolo-postgres, published on port 5433), so that any other Postgres on port 5432
# can never interfere. GitHub Actions does not use this script.
set -eo pipefail

cd "$(dirname "$0")"

if ! docker ps --format '{{.Names}}' | grep -q '^kolo-postgres$'; then
  echo "kolo-postgres is not running. Start it with: docker compose up -d postgres" >&2
  exit 1
fi

# Create the test database on first use; do nothing if it already exists.
docker exec kolo-postgres psql -U taskboard_user -d postgres -tc \
  "SELECT 1 FROM pg_database WHERE datname = 'taskboard_test'" | grep -q 1 \
  || docker exec kolo-postgres psql -U taskboard_user -d postgres -c "CREATE DATABASE taskboard_test;"

SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5433/taskboard_test \
SPRING_DATASOURCE_USERNAME=taskboard_user \
SPRING_DATASOURCE_PASSWORD=taskboard_password \
./mvnw test "$@"
