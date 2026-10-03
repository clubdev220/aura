"""Tests du lot C : cotisations (paramètres, génération, retards, validation, reçu PDF, exports)."""
import html as html_lib
import re
import os
import sys
from datetime import date

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import formulaires_lib as f  # noqa: E402
import tests_integration_lib as t  # noqa: E402


def prisma(code):
    return t.prisma(code).splitlines()[-1]


SUFFIXE = "@lotc.aura.test"
ANNEE = date.today().year
PROCHAINE = ANNEE + 1
mdp = {k: t.secrets.token_urlsafe(18) for k in ("tres", "admin", "m1", "m2", "m3")}
roles = {"tres": "TRESORIER", "admin": "ADMIN", "m1": "MEMBRE", "m2": "MEMBRE", "m3": "MEMBRE"}
categories = {"m1": "INDIVIDUEL", "m2": "ENTREPRENEUR", "m3": "PARTENAIRE"}
avant = t.json.loads(prisma("const c = await prisma.cotisation.findMany({ select: { id: true } }); const p = await prisma.parametre.findMany({ select: { cle: true } }); console.log(JSON.stringify({ c: c.map(x => x.id), p: p.map(x => x.cle) }));"))

t.prisma(
    "const bcrypt = (await import('bcryptjs')).default;\n"
    + "".join(
        f"await prisma.user.create({{ data: {{ email: '{k}{SUFFIXE}', passwordHash: await bcrypt.hash({t.json.dumps(mdp[k])}, 12), role: '{roles[k]}',"
        f" membre: {{ create: {{ prenom: 'Test', nom: '{k.upper()}-LotC', dateAdhesion: new Date('2025-03-01'), categorieCotisation: {('null' if k not in categories else repr(categories[k]))} }} }} }} }});\n"
        for k in mdp
    )
)
ids = t.json.loads(prisma(f"const m = await prisma.membre.findMany({{ where: {{ user: {{ email: {{ endsWith: '{SUFFIXE}' }} }} }}, select: {{ id: true, user: {{ select: {{ email: true }} }} }} }}); console.log(JSON.stringify(Object.fromEntries(m.map(x => [x.user.email.split('@')[0], x.id]))));"))

try:
    sessions = {}
    for k in ("tres", "admin", "m1", "m2"):
        o, s, loc = t.connexion(f"{k}{SUFFIXE}", mdp[k])
        sessions[k] = o
    A = "/membres/administration"

    print("== Paramètres (Trésorier)")
    _, _, page = t.requete(sessions["tres"], f"{A}/parametres")
    s, _, rep = f.envoyer(sessions["tres"], f"{A}/parametres", page, lambda c: 'name="montantEntrepreneur"' in c,
                          {"montantIndividuel": "55", "montantEntrepreneur": "160,50", "montantPartenaire": "75", "delaiGraceJours": "30"})
    t.verifier("montants enregistrés", "ont été enregistrés" in html_lib.unescape(rep), s)
    valeurs = prisma("const p = await prisma.parametre.findMany({ where: { cle: { startsWith: 'cotisation.' } } }); console.log(JSON.stringify(Object.fromEntries(p.map(x => [x.cle, x.valeur]))));")
    t.verifier("valeurs en base (160.50, 30 jours)", '"cotisation.montant.ENTREPRENEUR":"160.50"' in valeurs and '"cotisation.delaiGraceJours":"30"' in valeurs, valeurs)

    print("== Génération des cotisations de l'année suivante")
    _, _, page = t.requete(sessions["tres"], f"{A}/cotisations?annee={PROCHAINE}")
    t.verifier("bouton « Générer les cotisations » affiché", f"Générer les cotisations {PROCHAINE}" in page)
    s, _, rep = f.envoyer(sessions["tres"], f"{A}/cotisations?annee={PROCHAINE}", page, lambda c: "Générer les cotisations" in c, {})
    t.verifier("génération confirmée", "créée(s) « En attente »" in html_lib.unescape(rep), s)
    montants = t.json.loads(prisma(
        f"const c = await prisma.cotisation.findMany({{ where: {{ annee: {PROCHAINE}, membre: {{ user: {{ email: {{ endsWith: '{SUFFIXE}' }} }} }} }}, include: {{ membre: {{ select: {{ nom: true }} }} }} }});"
        " console.log(JSON.stringify(Object.fromEntries(c.map(x => [x.membre.nom, [String(x.montant), x.statut, x.echeance]])))); "
    ))
    t.verifier("montants selon la catégorie (55 / 160,50 / 75 ; sans catégorie → tarif Individuel)",
               montants.get("M1-LotC", [None])[0] == "55" and montants.get("M2-LotC", [None])[0] == "160.5" and montants.get("M3-LotC", [None])[0] == "75"
               and montants.get("TRES-LotC", [None])[0] == "55", montants)
    t.verifier("échéance au 1er janvier", all(str(v[2]).startswith(f"{PROCHAINE}-01-01") for v in montants.values()), montants)

    print("== Passage automatique « En retard »")
    prisma(f"await prisma.cotisation.upsert({{ where: {{ membreId_annee: {{ membreId: '{ids['m1']}', annee: {ANNEE} }} }}, create: {{ membreId: '{ids['m1']}', annee: {ANNEE}, montant: 55, statut: 'EN_ATTENTE', echeance: new Date(Date.now() - 40*86400000) }}, update: {{ statut: 'EN_ATTENTE', echeance: new Date(Date.now() - 40*86400000) }} }}); console.log('ok');")
    prisma(f"await prisma.cotisation.upsert({{ where: {{ membreId_annee: {{ membreId: '{ids['m2']}', annee: {ANNEE} }} }}, create: {{ membreId: '{ids['m2']}', annee: {ANNEE}, montant: 160.5, statut: 'EN_ATTENTE', echeance: new Date(Date.now() - 10*86400000) }}, update: {{ statut: 'EN_ATTENTE', echeance: new Date(Date.now() - 10*86400000) }} }}); console.log('ok');")
    _, _, page = t.requete(sessions["tres"], f"{A}/cotisations?annee={ANNEE}&filtre=EN_RETARD")
    st = prisma(f"const c = await prisma.cotisation.findMany({{ where: {{ annee: {ANNEE}, membreId: {{ in: ['{ids['m1']}', '{ids['m2']}'] }} }}, select: {{ membreId: true, statut: true }} }}); console.log(JSON.stringify(Object.fromEntries(c.map(x => [x.membreId, x.statut]))));")
    st = t.json.loads(st)
    t.verifier("échéance dépassée de 40 j → En retard", st[ids["m1"]] == "EN_RETARD", st)
    t.verifier("échéance dépassée de 10 j (délai de grâce) → reste En attente", st[ids["m2"]] == "EN_ATTENTE", st)
    t.verifier("filtre « En retard » : M1 listé, M2 absent", "M1-LotC" in page and "M2-LotC" not in page)

    print("== Validation d'un paiement")
    choisir_m1 = lambda c: f'value="{ids["m1"]}"' in c and 'name="modePaiement"' in c  # noqa: E731
    s, _, rep = f.envoyer(sessions["tres"], f"{A}/cotisations?annee={ANNEE}", page, choisir_m1,
                          {"montant": "55", "statut": "PAYEE", "modePaiement": "", "datePaiement": date.today().isoformat(), "reference": "", "note": ""})
    t.verifier("« Payée » sans mode de paiement → refus", "Indiquez le mode de paiement" in html_lib.unescape(rep), s)
    s, _, rep = f.envoyer(sessions["tres"], f"{A}/cotisations?annee={ANNEE}", page, choisir_m1,
                          {"montant": "55", "statut": "PAYEE", "modePaiement": "INTERAC", "datePaiement": date.today().isoformat(), "reference": "INT-12345", "note": "test"})
    t.verifier("paiement validé", "Paiement validé" in html_lib.unescape(rep), s)
    c1 = t.json.loads(prisma(f"const c = await prisma.cotisation.findUnique({{ where: {{ membreId_annee: {{ membreId: '{ids['m1']}', annee: {ANNEE} }} }}, include: {{ valideePar: {{ select: {{ email: true }} }} }} }}); console.log(JSON.stringify(c));"))
    t.verifier("Payée + mode + référence + validée par le trésorier",
               c1["statut"] == "PAYEE" and c1["modePaiement"] == "INTERAC" and c1["reference"] == "INT-12345" and c1["valideePar"]["email"] == f"tres{SUFFIXE}")
    t.verifier("numéro de reçu attribué (AURA-AAAA-NNNN)", re.fullmatch(rf"AURA-{ANNEE}-\d{{4}}", c1["numeroRecu"] or "") is not None, c1["numeroRecu"])
    numero = c1["numeroRecu"]
    s, _, rep = f.envoyer(sessions["tres"], f"{A}/cotisations?annee={ANNEE}", page, choisir_m1,
                          {"montant": "55", "statut": "PAYEE", "modePaiement": "INTERAC", "datePaiement": date.today().isoformat(), "reference": "INT-12345", "note": "modifiée"})
    c1b = t.json.loads(prisma(f"const c = await prisma.cotisation.findUnique({{ where: {{ membreId_annee: {{ membreId: '{ids['m1']}', annee: {ANNEE} }} }} }}); console.log(JSON.stringify(c));"))
    t.verifier("nouvel enregistrement : même numéro de reçu, même date de validation", c1b["numeroRecu"] == numero and c1b["valideeLe"] == c1["valideeLe"])

    print("== Reçu PDF")
    s, h, corps = t.requete(sessions["m1"], f"/api/cotisations/{c1['id']}/recu")
    t.verifier("le membre télécharge son reçu (PDF)", s == 200 and h.get("Content-Type") == "application/pdf" and corps.startswith("%PDF"), (s, h.get("Content-Type")))
    s, _, _ = t.requete(sessions["m2"], f"/api/cotisations/{c1['id']}/recu")
    t.verifier("un autre membre ne peut pas l'ouvrir (404)", s == 404, s)
    s, h, _ = t.requete(sessions["tres"], f"/api/cotisations/{c1['id']}/recu")
    t.verifier("le trésorier peut l'ouvrir", s == 200, s)
    c2 = prisma(f"const c = await prisma.cotisation.findUnique({{ where: {{ membreId_annee: {{ membreId: '{ids['m2']}', annee: {ANNEE} }} }} }}); console.log(c.id);")
    s, _, _ = t.requete(sessions["m2"], f"/api/cotisations/{c2}/recu")
    t.verifier("cotisation non payée : pas de reçu (409)", s == 409, s)
    s, _, _ = t.requete(t.client(), f"/api/cotisations/{c1['id']}/recu")
    t.verifier("visiteur non connecté : refus (401)", s == 401, s)

    print("== Côté membre et exports")
    _, _, tdb = t.requete(sessions["m1"], "/membres")
    t.verifier("tableau de bord : montant et lien « Reçu (PDF) »", "55,00 $" in tdb and f"/api/cotisations/{c1['id']}/recu" in tdb)
    s, _, csv = t.requete(sessions["tres"], f"/api/administration/export/cotisations?annee={ANNEE}")
    t.verifier("export CSV : colonnes mode / référence / reçu", s == 200 and "N° de reçu" in csv and numero in csv and "Virement Interac" in csv)
    nb = prisma(f"console.log(await prisma.journalAction.count({{ where: {{ auteur: {{ email: 'tres{SUFFIXE}' }}, action: {{ in: ['cotisation.enregistree', 'cotisation.generees', 'parametre.modifie'] }} }} }}));")
    t.verifier("actions du trésorier journalisées (paramètres, génération, 2 enregistrements)", nb == "4", nb)
finally:
    t.prisma(
        f"await prisma.journalAction.deleteMany({{ where: {{ auteur: {{ email: {{ endsWith: '{SUFFIXE}' }} }} }} }});"
        f"await prisma.cotisation.deleteMany({{ where: {{ id: {{ notIn: {t.json.dumps(avant['c'])} }} }} }});"
        f"await prisma.parametre.deleteMany({{ where: {{ cle: {{ notIn: {t.json.dumps(avant['p'])} }} }} }});"
        f"await prisma.user.deleteMany({{ where: {{ email: {{ endsWith: '{SUFFIXE}' }} }} }});"
    )
print(f"RÉSULTAT : {sum(r for _, r in t.resultats)}/{len(t.resultats)}")
