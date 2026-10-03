# syntax=docker/dockerfile:1

# ─── Étape 1 : construction ───────────────────────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /app
RUN apk add --no-cache openssl

COPY package*.json ./
RUN npm ci --no-audit --no-fund

COPY . .

# Valeurs lues au moment de la construction (intégrées au site) :
# - NEXT_PUBLIC_SITE_URL : adresse publique (robots.txt, sitemap, Open Graph) ;
# - ACTIVER_HSTS : « true » une fois le site servi uniquement en HTTPS (en-têtes HSTS).
ARG NEXT_PUBLIC_SITE_URL=http://localhost:3000
ARG ACTIVER_HSTS=false
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    ACTIVER_HSTS=$ACTIVER_HSTS \
    NEXT_TELEMETRY_DISABLED=1

# Prisma exige une adresse de base pour générer le client ; aucune connexion n'est faite ici.
RUN DATABASE_URL="postgresql://construction:construction@localhost:5432/construction" npx prisma generate
RUN npm run build

# ─── Étape 2 : outil de migration de la base (Prisma CLI seul) ────────────────
FROM node:20-alpine AS migrations
WORKDIR /outils
COPY scripts/docker/package.migrations.json ./package.json
RUN npm install --omit=dev --no-audit --no-fund

# ─── Étape 3 : exécution ──────────────────────────────────────────────────────
FROM node:20-alpine AS runner
WORKDIR /app
RUN apk add --no-cache openssl

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    DOCUMENTS_DIR=/app/storage/documents

COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/src/generated/prisma ./src/generated/prisma
COPY --from=builder --chown=node:node /app/prisma ./prisma
COPY --from=migrations --chown=node:node /outils /outils
COPY --chown=node:node scripts/docker/demarrage.sh /usr/local/bin/demarrage.sh

# Documents internes téléversés : à monter sur un volume persistant en production.
RUN mkdir -p /app/storage/documents && chown -R node:node /app/storage && chmod +x /usr/local/bin/demarrage.sh
VOLUME ["/app/storage/documents"]

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD wget -q -O /dev/null "http://127.0.0.1:${PORT}/api/sante" || exit 1

# Applique les migrations de la base puis lance le serveur.
CMD ["/usr/local/bin/demarrage.sh"]
