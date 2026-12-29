#!/bin/sh
set -eu
cd "$(dirname "$0")"
umask 077
if [ ! -f .env ]; then
 printf 'POSTGRES_PASSWORD=%s\nJWT_SECRET=%s\nAI_API_KEY=\n' "$(openssl rand -hex 32)" "$(openssl rand -hex 40)" > .env
fi
docker compose up -d --build --wait
echo "Open http://localhost:8090 (default port)"
