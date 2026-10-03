"""Tests de bout en bout du site réuni (port 3025, base aura_integration).

Lancé sur studio depuis le dossier d'intégration. Les comptes de test (@aura.test)
sont créés au début et supprimés à la fin ; les mots de passe ne sont jamais affichés.
"""
import json
import os
import secrets
import subprocess
import urllib.error
import urllib.parse
import urllib.request
from http.cookiejar import CookieJar

BASE = os.environ.get("AURA_BASE", "http://localhost:3025")


def _smtp_configure():
    try:
        return any(l.startswith("SMTP_HOST=") and l.strip() != "SMTP_HOST=" for l in open(".env"))
    except OSError:
        return False


# Les tests créent des comptes aux adresses fictives (@…aura.test) et déclenchent des notifications :
# avec un envoi réel configuré, ils enverraient de vrais courriels (y compris aux comptes réels de la base).
if _smtp_configure() and os.environ.get("AURA_TESTS_SMTP") != "1":
    raise SystemExit("Envoi réel configuré dans .env (SMTP_HOST) : tests interrompus. Lancez-les sur une base sans SMTP, ou AURA_TESTS_SMTP=1 en connaissance de cause.")
resultats = []


def verifier(nom, condition, detail=""):
    resultats.append((nom, bool(condition)))
    print(("OK   " if condition else "ÉCHEC") + f" {nom}" + (f"  [{detail}]" if detail and not condition else ""))


class SansRedirection(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def client():
    jar = CookieJar()
    opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar), SansRedirection())
    return opener


def requete(opener, chemin, donnees=None, entetes=None):
    corps = urllib.parse.urlencode(donnees).encode() if donnees is not None else None
    req = urllib.request.Request(BASE + chemin, data=corps, headers=entetes or {})
    try:
        r = opener.open(req, timeout=30)
        return r.status, r.headers, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.headers, e.read().decode("utf-8", "replace")


def connexion(email, mot_de_passe):
    o = client()
    _, _, corps = requete(o, "/api/auth/csrf")
    jeton = json.loads(corps)["csrfToken"]
    statut, entetes, _ = requete(
        o,
        "/api/auth/callback/credentials",
        {"email": email, "password": mot_de_passe, "csrfToken": jeton, "callbackUrl": "/membres"},
        # Adresse distincte par connexion : la limite par IP (20 / 15 min) n'est pas l'objet de ces tests.
        {"X-Forwarded-For": f"10.{secrets.randbelow(250)}.{secrets.randbelow(250)}.{secrets.randbelow(250)}"},
    )
    return o, statut, entetes.get("Location", "")


def prisma(script):
    """Exécute du code Prisma (TypeScript) dans le dossier d'intégration."""
    code = 'import "dotenv/config";\nimport { PrismaClient } from "./src/generated/prisma/client";\n' \
           "const prisma = new PrismaClient();\n(async () => {\n" + script + "\n})().finally(() => prisma.$disconnect());\n"
    with open("/tmp/aura_test_prisma.ts", "w") as f:
        f.write(code)
    subprocess.run(["cp", "/tmp/aura_test_prisma.ts", "./aura_test_prisma.ts"], check=True)
    try:
        sortie = subprocess.run(["npx", "tsx", "aura_test_prisma.ts"], capture_output=True, text=True, timeout=120)
        if sortie.returncode != 0:
            raise RuntimeError(sortie.stderr[-800:])
        return sortie.stdout.strip()
    finally:
        subprocess.run(["rm", "-f", "./aura_test_prisma.ts", "/tmp/aura_test_prisma.ts"])


