#!/usr/bin/env bash
# Regenerates api/openapi.json from the Laravel code, then web/src/api/generated
# from it. Needs the api and web containers to be running. Never edit either
# output by hand.
set -euo pipefail

cd "$(dirname "$0")/.."

# Stop Git Bash on Windows from rewriting container paths.
export MSYS_NO_PATHCONV=1

echo "==> api/openapi.json"
# The overrides keep the run away from the dev database and Redis.
docker compose exec -T \
    -e OPENAPI_UPDATE=1 \
    -e APP_ENV=testing \
    -e DB_CONNECTION=sqlite \
    -e DB_DATABASE=:memory: \
    -e CACHE_STORE=array \
    -e SESSION_DRIVER=array \
    -e QUEUE_CONNECTION=sync \
    -e MAIL_MAILER=array \
    api php -d opcache.enable_cli=0 artisan test --filter=OpenApiSpecTest

echo "==> web/src/api/generated"
# The web container only mounts ./web, so the spec is piped into it.
tr -d '\r' < api/openapi.json | docker compose exec -T web sh -c 'cat > /tmp/openapi.json'
docker compose exec -T -e OPENAPI_INPUT=/tmp/openapi.json web npm run generate:api

echo "Done. Commit api/openapi.json and web/src/api/generated."
