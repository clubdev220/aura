# L'AURA — site web et espace membres

Site de L'AURA (Transition Partenariale — L'excellence au service du codéveloppement, Canada · Québec · Afrique) :
pages publiques, demande d'adhésion en ligne, espace membres et administration (membres, cotisations, actualités,
événements, documents, conseil d'administration), notifications par courriel.

**Pile technique** : Next.js 16 (App Router, server actions) · React 19 · TypeScript · Tailwind CSS 4 · Prisma 6 ·
PostgreSQL 16 · Auth.js (next-auth v5) · nodemailer · pdf-lib.

---

## Démarrer en local

Prérequis : Node.js 20, Docker (pour PostgreSQL).

```bash
cp .env.example .env              # puis renseigner les valeurs (voir ci-dessous)
docker compose up -d postgres     # base locale sur 127.0.0.1:5433
npm ci
npx prisma migrate deploy         # applique les migrations
npx tsx prisma/seed-admin.ts vous@exemple.org "un-mot-de-passe-solide" Prénom Nom   # premier administrateur
npm run dev                       # http://localhost:3000
```

Sans configuration SMTP, les courriels ne partent pas : ils sont écrits dans la console du serveur (pratique en développement).

### Variables d'environnement

| Variable | Rôle |
|---|---|
| `DATABASE_URL` | Connexion PostgreSQL utilisée par Prisma |
| `POSTGRES_PASSWORD` | Mot de passe de la base locale (docker compose) |
| `AUTH_SECRET` | Clé de signature des sessions (`openssl rand -base64 32`) |
| `AUTH_URL` | Adresse publique du site (liens des courriels, connexion) |
| `AUTH_TRUST_HOST` | `true` derrière un proxy (production) |
| `NEXT_PUBLIC_SITE_URL` | Adresse publique utilisée **à la construction** (robots.txt, sitemap, Open Graph) |
| `ACTIVER_HSTS` | `true` une fois le site servi uniquement en HTTPS (**à la construction**) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD_B64`, `SMTP_FROM` | Envoi des courriels — configurer avec `bash scripts/configurer-smtp.sh` |
| `COURRIEL_INTERNE` | Boîte qui reçoit les notifications internes (adhésions, contact, retards) |
| `TACHES_SECRET` | Clé de la tâche quotidienne `POST /api/taches/quotidiennes` (`openssl rand -hex 32`) |
| `DOCUMENTS_DIR` | Dossier des documents téléversés (par défaut `./storage/documents`) |

Ne jamais committer de fichier `.env` ni de secret : `.gitignore` les exclut.

## Organisation du code

```
src/app/                 pages (App Router) ; /membres = espace membres, /membres/administration = administration
src/app/api/             routes : santé, documents, reçus PDF, exports CSV, tâche quotidienne, désabonnement
src/lib/permissions.ts   rôles (Administrateur, Secrétariat, Trésorier, Communication, Membre) et droits
src/lib/autorisation.ts  contrôle d'accès côté serveur (sessionAvec / exigerPermission)
src/lib/notifications.ts tous les courriels envoyés par le site
src/lib/journal.ts       journal des actions d'administration
prisma/                  schéma et migrations de la base
tests/e2e/               tests de bout en bout (Python, voir tests/e2e/README.md)
scripts/                 configuration SMTP, démarrage du conteneur
```

Règles à respecter :
- **Tout contrôle d'accès se fait côté serveur** (`sessionAvec`/`exigerPermission`) ; masquer un lien ne suffit pas.
- Toute action d'administration est **journalisée** (`journaliser`) et toute donnée saisie **validée avec zod**.
- La liste des membres et leurs coordonnées sont **confidentielles** (Charte de confidentialité de L'AURA).
- Modification du schéma : `npx prisma migrate dev --name description-courte`, et committer le dossier de migration.

## Contribuer

1. Créer une branche depuis `main` : `fonctionnalite/…`, `correctif/…`.
2. Ouvrir une *pull request* : la vérification automatique (lint, typage, construction, vulnérabilités) doit passer,
   et un aperçu du site est déployé automatiquement.
3. Après relecture, fusionner dans `main` : **la production est déployée automatiquement**.

Avant d'ouvrir la PR :

```bash
npx eslint . && npx next typegen && npx tsc --noEmit && npm run build
```

## Déploiement

- Hébergement : VPS avec **Coolify** (déploiement à chaque fusion dans `main`, aperçus par pull request, HTTPS).
- L'image est construite avec le `Dockerfile` ; au démarrage, le conteneur applique les migrations
  (`prisma migrate deploy`) puis lance le serveur. Contrôle de santé : `GET /api/sante`.
- Volume persistant obligatoire : `/app/storage/documents` (documents internes).
- Tâche planifiée quotidienne : `curl -fsS -X POST -H "Authorization: Bearer $TACHES_SECRET" https://laura-ca.com/api/taches/quotidiennes`.
- Les secrets de production sont saisis dans Coolify, jamais dans le dépôt.

<!-- Essai du déploiement d aperçu par pull request. -->
