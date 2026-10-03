#!/bin/sh
# Démarrage du conteneur : migrations de la base (idempotentes), puis serveur Next.js.
set -e

if [ -z "$DATABASE_URL" ]; then
  echo "DATABASE_URL n'est pas défini : démarrage impossible." >&2
  exit 1
fi

echo "Migrations de la base de données…"
node /outils/node_modules/prisma/build/index.js migrate deploy --schema=/app/prisma/schema.prisma

echo "Démarrage du site sur le port ${PORT:-3000}…"
exec node /app/server.js
