"""Tests du lot A : rôles, permissions, journal et garde-fous (port 3025, base aura_integration)."""
import re
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tests_integration_lib as t  # noqa: E402


def prisma(code):
    """Dernière ligne de la sortie (dotenv peut afficher un message avant)."""
    return t.prisma(code).splitlines()[-1] if t.prisma else ""

ROLES = ["ADMIN", "SECRETARIAT", "TRESORIER", "COMMUNICATION", "MEMBRE"]
mdp = {r: t.secrets.token_urlsafe(18) for r in ROLES}
email = {r: f"lota-{r.lower()}@aura.test" for r in ROLES}

t.prisma(
    "const bcrypt = (await import('bcryptjs')).default;\n"
    + "".join(
        f"await prisma.user.create({{ data: {{ email: {t.json.dumps(email[r])}, passwordHash: await bcrypt.hash({t.json.dumps(mdp[r])}, 12), role: '{r}',"
        f" membre: {{ create: {{ prenom: 'Test', nom: '{r.capitalize()}' }} }} }} }});\n"
        for r in ROLES
    )
)
ids = t.json.loads(
    prisma(
        f"const u = await prisma.membre.findMany({{ where: {{ user: {{ email: {{ endsWith: '@aura.test', startsWith: 'lota-' }} }} }}, select: {{ id: true, user: {{ select: {{ role: true }} }} }} }});"
        " console.log(JSON.stringify(Object.fromEntries(u.map(m => [m.user.role, m.id]))));"
    )
)

try:
    sessions = {}
    for r in ROLES:
        o, s, loc = t.connexion(email[r], mdp[r])
        t.verifier(f"connexion {r}", s in (302, 303) and "error" not in loc, loc)
        sessions[r] = o

    A = "/membres/administration"
    # page → rôles autorisés
    matrice = {
        A: {"ADMIN", "SECRETARIAT"},
        f"{A}/apercu": {"ADMIN", "SECRETARIAT", "TRESORIER"},
        f"{A}/cotisations": {"ADMIN", "TRESORIER"},
        f"{A}/actualites": {"ADMIN", "COMMUNICATION"},
        f"{A}/actualites/nouveau": {"ADMIN", "COMMUNICATION"},
        f"{A}/evenements": {"ADMIN", "COMMUNICATION"},
        f"{A}/documents": {"ADMIN", "SECRETARIAT", "COMMUNICATION"},
        f"{A}/conseil": {"ADMIN"},
        f"{A}/journal": {"ADMIN"},
        f"{A}/adhesions": {"ADMIN", "SECRETARIAT"},
        f"{A}/parametres": {"ADMIN", "TRESORIER"},
        f"{A}/courriels": {"ADMIN"},
        f"{A}/membres/{ids['MEMBRE']}": {"ADMIN", "SECRETARIAT"},
        f"{A}/zone-inconnue": {"ADMIN"},
    }
    print("== Accès aux pages d'administration par rôle")
    for chemin, autorises in matrice.items():
        for r in ROLES:
            s, h, _ = t.requete(sessions[r], chemin)
            if r in autorises:
                ok = s == 200 or (chemin.endswith("zone-inconnue") and s == 404)
            else:
                ok = s in (302, 303, 307) and h.get("Location", "").endswith("/membres")
            t.verifier(f"{r:<13} {chemin.replace(ids['MEMBRE'], '<id>'):<45} {'autorisé' if r in autorises else 'refusé'}", ok, (s, h.get("Location")))

    print("== Exports CSV")
    for typ, autorises in {"membres": {"ADMIN", "SECRETARIAT"}, "cotisations": {"ADMIN", "TRESORIER"}}.items():
        for r in ROLES:
            s, _, _ = t.requete(sessions[r], f"/api/administration/export/{typ}")
            t.verifier(f"{r:<13} export {typ:<12} {'autorisé' if r in autorises else 'refusé'}", (s == 200) == (r in autorises), s)

    print("== Journal des exports")
    nb = prisma(
        "const n = await prisma.journalAction.count({ where: { auteur: { email: { startsWith: 'lota-' } }, action: { startsWith: 'export.' } } }); console.log(n);"
    )
    t.verifier("4 exports réussis enregistrés au journal (et aucun refusé)", nb == "4", nb)
    _, _, html = t.requete(sessions["ADMIN"], f"{A}/journal?famille=export")
    t.verifier("page du journal : exports affichés avec l'auteur", "Export de la liste des membres" in html and "Test Secretariat" in html)

    print("== Menu selon le rôle")
    attendus = {"ADMIN": 11, "SECRETARIAT": 4, "TRESORIER": 3, "COMMUNICATION": 3, "MEMBRE": 0}
    for r in ROLES:
        _, _, html = t.requete(sessions[r], "/membres/annuaire")
        nav = re.search(r'<nav aria-label="Espace membres".*?</nav>', html, re.S).group(0)
        nb_admin = len(re.findall(r'href="/membres/administration', nav))
        t.verifier(f"menu {r:<13} : {attendus[r]} entrée(s) d'administration", nb_admin == attendus[r], nb_admin)

    print("== Garde-fous sur les comptes de l'équipe")
    _, _, html = t.requete(sessions["SECRETARIAT"], f"{A}/membres/{ids['ADMIN']}")
    t.verifier("Secrétariat : fiche d'un administrateur non modifiable", "seul un administrateur peut modifier son compte" in html and 'name="email"' not in html)
    _, _, html = t.requete(sessions["SECRETARIAT"], f"{A}/membres/{ids['MEMBRE']}")
    t.verifier("Secrétariat : fiche d'un membre modifiable, sans choix du rôle ni suppression",
               'name="email"' in html and 'name="role"' not in html and "Supprimer ce membre" not in html)
    _, _, html = t.requete(sessions["ADMIN"], f"{A}/membres/{ids['MEMBRE']}")
    t.verifier("Administrateur : choix parmi les 5 rôles et suppression", html.count('name="role"') == 5 and "Supprimer ce membre" in html)
    _, _, html = t.requete(sessions["SECRETARIAT"], A)
    t.verifier("Secrétariat : colonne Rôle et actions limitées aux membres simples", "Réservé aux administrateurs" in html and ">Rôle<" in html)

    print("== Fonctions de contrôle (tsx)")
    sortie = prisma(
        "const { aPermission, peutAcceder, estEquipe } = await import('./src/lib/permissions');\n"
        "const { estDernierAdministrateurActif } = await import('./src/lib/garde-fous');\n"
        f"const admin = await prisma.user.findFirst({{ where: {{ email: {t.json.dumps(email['ADMIN'])} }} }});\n"
        "console.log(JSON.stringify({\n"
        "  tresorierRoles: aPermission('TRESORIER', 'membres.roles'),\n"
        "  secretariatAdhesions: aPermission('SECRETARIAT', 'adhesions.valider'),\n"
        "  membreEquipe: estEquipe('MEMBRE'), communicationEquipe: estEquipe('COMMUNICATION'),\n"
        "  inconnuRefuse: peutAcceder('SECRETARIAT', '/membres/administration/xyz'),\n"
        "  sousPageMembre: peutAcceder('SECRETARIAT', '/membres/administration/membres/abc'),\n"
        "  dernierAdmin: await estDernierAdministrateurActif(admin.id),\n"
        "}));"
    )
    r = t.json.loads(sortie)
    t.verifier("Trésorier ne peut pas attribuer de rôles", r["tresorierRoles"] is False)
    t.verifier("Secrétariat valide les adhésions", r["secretariatAdhesions"] is True)
    t.verifier("Membre hors équipe / Communication dans l'équipe", r["membreEquipe"] is False and r["communicationEquipe"] is True)
    t.verifier("Zone inconnue refusée au Secrétariat", r["inconnuRefuse"] is False)
    t.verifier("Fiche membre ouverte au Secrétariat", r["sousPageMembre"] is True)
    t.verifier("Pas « dernier admin » quand un autre administrateur actif existe", r["dernierAdmin"] is False)
finally:
    t.prisma(
        "await prisma.journalAction.deleteMany({ where: { auteur: { email: { startsWith: 'lota-' } } } });"
        "await prisma.user.deleteMany({ where: { email: { startsWith: 'lota-', endsWith: '@aura.test' } } });"
    )
print(f"RÉSULTAT : {sum(r for _, r in t.resultats)}/{len(t.resultats)}")
