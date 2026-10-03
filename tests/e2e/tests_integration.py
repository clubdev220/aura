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


mdp = {k: secrets.token_urlsafe(18) for k in ("admin", "membre", "nouveau", "inactif")}
emails = {k: f"{k}-integration@aura.test" for k in mdp}

print("== Préparation des comptes de test")
prisma(
    "const bcrypt = (await import('bcryptjs')).default;\n"
    + "".join(
        f"""await prisma.user.create({{ data: {{ email: {json.dumps(emails[k])}, passwordHash: await bcrypt.hash({json.dumps(mdp[k])}, 12),
        role: {json.dumps('ADMIN' if k == 'admin' else 'MEMBRE')}, doitChangerMotDePasse: {str(k == 'nouveau').lower()},
        membre: {{ create: {{ prenom: "Test", nom: {json.dumps(k.capitalize())}, statut: {json.dumps('INACTIF' if k == 'inactif' else 'ACTIF')} }} }} }} }});\n"""
        for k in mdp
    )
)

try:
    print("== Pages publiques")
    anonyme = client()
    for chemin in ["/", "/a-propos", "/mission", "/plan-action", "/actualites", "/evenements", "/conseil",
                   "/contact", "/connexion", "/connexion/mot-de-passe-oublie", "/robots.txt", "/sitemap.xml"]:
        s, _, _ = requete(anonyme, chemin)
        verifier(f"GET {chemin} → 200", s == 200, s)
    s, h, corps = requete(anonyme, "/")
    verifier("en-tête CSP présent", "content-security-policy" in {k.lower() for k in h.keys()})
    verifier("X-Frame-Options présent", h.get("X-Frame-Options") is not None)
    verifier("X-Powered-By absent", h.get("X-Powered-By") is None)
    verifier("menu : lien Événements", 'href="/evenements"' in corps)
    verifier("pied de page : lien Notre conseil", 'href="/conseil"' in corps)
    s, h, _ = requete(anonyme, "/membres")
    verifier("visiteur sur /membres → redirection connexion", s in (302, 303, 307) and "/connexion" in h.get("Location", ""), (s, h.get("Location")))
    for chemin in ["/api/administration/export/membres", "/api/documents/inexistant"]:
        s, _, _ = requete(anonyme, chemin)
        verifier(f"visiteur sur {chemin} refusé", s in (401, 403, 404), s)

    print("== Administrateur")
    admin, s, loc = connexion(emails["admin"], mdp["admin"])
    verifier("connexion admin", s in (302, 303) and "error" not in loc, loc)
    for chemin in ["/membres", "/membres/administration", "/membres/administration/apercu", "/membres/administration/actualites",
                   "/membres/administration/evenements", "/membres/administration/documents", "/membres/administration/conseil",
                   "/membres/administration/cotisations", "/membres/compte", "/membres/documents"]:
        s, _, _ = requete(admin, chemin)
        verifier(f"admin GET {chemin} → 200", s == 200, s)
    s, h, corps = requete(admin, "/api/administration/export/membres")
    verifier("admin export CSV membres", s == 200 and "csv" in h.get("Content-Type", ""), (s, h.get("Content-Type")))
    _, _, corps = requete(admin, "/membres")
    verifier("menu membres : Mon compte + Documents", 'href="/membres/compte"' in corps and 'href="/membres/documents"' in corps)
    verifier("espace membres en noindex", "noindex" in corps)

    print("== Membre ordinaire")
    membre, s, loc = connexion(emails["membre"], mdp["membre"])
    verifier("connexion membre", s in (302, 303) and "error" not in loc, loc)
    s, _, _ = requete(membre, "/membres")
    verifier("membre GET /membres → 200", s == 200, s)
    s, h, _ = requete(membre, "/membres/administration")
    verifier("membre bloqué hors de l'administration", s in (302, 303, 307) and h.get("Location", "").endswith("/membres"), (s, h.get("Location")))
    s, _, _ = requete(membre, "/api/administration/export/membres")
    verifier("membre : export CSV refusé", s in (401, 403), s)

    print("== Mot de passe temporaire obligatoire")
    nouveau, s, loc = connexion(emails["nouveau"], mdp["nouveau"])
    verifier("connexion compte à mot de passe temporaire", s in (302, 303) and "error" not in loc, loc)
    for chemin in ["/membres", "/membres/annuaire", "/membres/documents"]:
        s, h, _ = requete(nouveau, chemin)
        verifier(f"{chemin} → redirigé vers /membres/compte", s in (302, 303, 307) and h.get("Location", "").endswith("/membres/compte"), (s, h.get("Location")))
    s, _, corps = requete(nouveau, "/membres/compte")
    verifier("/membres/compte accessible (formulaire obligatoire)", s == 200 and "Choisissez votre mot de passe" in corps, s)
    s, _, _ = requete(nouveau, "/api/documents/inexistant")
    verifier("route documents refusée tant que non changé", s in (401, 403), s)

    print("== Membre désactivé")
    _, s, loc = connexion(emails["inactif"], mdp["inactif"])
    verifier("connexion refusée pour un membre désactivé", "error" in loc or "/membres" not in loc, loc)

    print("== Invalidation des sessions après changement de mot de passe")
    prisma(f"await prisma.user.update({{ where: {{ email: {json.dumps(emails['membre'])} }}, data: {{ motDePasseModifieLe: new Date() }} }});")
    s, h, _ = requete(membre, "/membres")
    verifier("ancienne session invalidée → redirection connexion", s in (302, 303, 307) and "/connexion" in h.get("Location", ""), (s, h.get("Location")))
    s, h, _ = requete(admin, "/membres")
    verifier("les autres comptes restent connectés", s == 200, s)

    print("== Désactivation d'un compte connecté")
    prisma(f"await prisma.membre.updateMany({{ where: {{ user: {{ email: {json.dumps(emails['admin'])} }} }}, data: {{ statut: 'INACTIF' }} }});")
    s, h, _ = requete(admin, "/membres")
    verifier("admin désactivé perd l'accès immédiatement", s in (302, 303, 307) and "/connexion" in h.get("Location", ""), (s, h.get("Location")))
finally:
    print("== Nettoyage des comptes de test")
    prisma("const r = await prisma.user.deleteMany({ where: { email: { endsWith: '-integration@aura.test' } } }); console.log(r.count);")

total, ok = len(resultats), sum(1 for _, r in resultats if r)
print(f"\nRÉSULTAT : {ok}/{total} vérifications réussies")
