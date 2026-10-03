"""Tests des notifications par courriel (sans envoi réel : on vérifie l'historique CourrielEnvoye)."""
import html as html_lib
import os
import re
import sys
import time
import urllib.error
import urllib.request
from datetime import date

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import formulaires_lib as f  # noqa: E402
import tests_integration_lib as t  # noqa: E402

_requete = t.requete


def _requete_texte(*a, **k):
    s, h, c = _requete(*a, **k)
    return s, h, c.replace("<!-- -->", "")


t.requete = _requete_texte


def prisma(code):
    return t.prisma(code).splitlines()[-1]


SUFFIXE = "@notif.aura.test"
ANNEE = date.today().year
debut = prisma("console.log(new Date().toISOString());")
mdp = {k: t.secrets.token_urlsafe(18) for k in ("admin", "m1", "m2")}
roles = {"admin": "ADMIN", "m1": "MEMBRE", "m2": "MEMBRE"}
t.prisma(
    "const bcrypt = (await import('bcryptjs')).default;\n"
    + "".join(
        f"await prisma.user.create({{ data: {{ email: '{k}{SUFFIXE}', passwordHash: await bcrypt.hash({t.json.dumps(mdp[k])}, 12), role: '{roles[k]}',"
        f" membre: {{ create: {{ prenom: 'Notif', nom: '{k.upper()}', categorieCotisation: 'INDIVIDUEL', dateAdhesion: new Date('2025-01-15') }} }} }} }});\n"
        for k in mdp
    )
)
ids = t.json.loads(prisma(f"const m = await prisma.membre.findMany({{ where: {{ user: {{ email: {{ endsWith: '{SUFFIXE}' }} }} }}, select: {{ id: true, user: {{ select: {{ email: true }} }} }} }}); console.log(JSON.stringify(Object.fromEntries(m.map(x => [x.user.email.split('@')[0], x.id]))));"))
evenements = []


def courriels(type_, destinataire=None, attendre=True):
    """Courriels de ce type enregistrés depuis le début du test (les envois partent après la réponse)."""
    filtre = f", destinataire: {t.json.dumps(destinataire)}" if destinataire else ""
    for _ in range(10 if attendre else 1):
        n = int(prisma(f"console.log(await prisma.courrielEnvoye.count({{ where: {{ type: {t.json.dumps(type_)}, createdAt: {{ gte: new Date('{debut}') }}{filtre} }} }}));"))
        if n > 0 or not attendre:
            return n
        time.sleep(0.5)
    return n


try:
    admin = t.connexion(f"admin{SUFFIXE}", mdp["admin"])[0]
    m1 = t.connexion(f"m1{SUFFIXE}", mdp["m1"])[0]
    A = "/membres/administration"

    print("== Page « Courriels » et courriel de test")
    _, _, page = t.requete(admin, f"{A}/courriels")
    t.verifier("page Courriels : état de la configuration affiché", "Configuration" in page and "Non configuré" in page)
    s, _, rep = f.envoyer(admin, f"{A}/courriels", page, lambda c: "courriel de test" in c, {})
    t.verifier("courriel de test : non configuré signalé", "seulement été écrit dans les journaux" in html_lib.unescape(rep), s)
    t.verifier("historique : courriel de test enregistré (NON_CONFIGURE)", courriels("test", f"admin{SUFFIXE}") == 1)
    s, h, _ = t.requete(m1, f"{A}/courriels")
    t.verifier("page Courriels refusée à un membre", s in (302, 303, 307), s)

    print("== Statut, rôle et courriel modifiés par un admin")
    _, _, fiche = t.requete(admin, f"{A}/membres/{ids['m2']}")
    f.envoyer(admin, f"{A}/membres/{ids['m2']}", fiche, lambda c: 'name="telephone"' in c,
              {"prenom": "Notif", "nom": "M2", "email": f"m2b{SUFFIXE}", "telephone": "", "categorie": "ACTIF", "statut": "SUSPENDU",
               "role": "COMMUNICATION", "ville": "", "pays": "", "organisation": ""})
    t.verifier("courriel modifié : ancienne et nouvelle adresse averties",
               courriels("compte.courriel", f"m2{SUFFIXE}") == 1 and courriels("compte.courriel", f"m2b{SUFFIXE}") == 1)
    t.verifier("rôle modifié : membre averti", courriels("compte.role", f"m2b{SUFFIXE}") == 1)
    t.verifier("suspension : membre averti", courriels("compte.statut", f"m2b{SUFFIXE}") == 1)

    print("== Mot de passe modifié")
    _, _, compte = t.requete(m1, "/membres/compte")
    nouveau = t.secrets.token_urlsafe(16)
    f.envoyer(m1, "/membres/compte", compte, lambda c: 'name="ancien"' in c, {"ancien": mdp["m1"], "nouveau": nouveau, "confirmation": nouveau})
    t.verifier("confirmation de sécurité envoyée", courriels("compte.mot-de-passe", f"m1{SUFFIXE}") == 1)
    m1 = t.connexion(f"m1{SUFFIXE}", nouveau)[0]

    print("== Cotisations")
    _, _, page = t.requete(admin, f"{A}/cotisations?annee={ANNEE + 1}")
    f.envoyer(admin, f"{A}/cotisations?annee={ANNEE + 1}", page, lambda c: "Générer les cotisations" in c, {})
    t.verifier("génération : avis de cotisation au membre", courriels("cotisation.avis", f"m1{SUFFIXE}") >= 1)
    prisma(f"await prisma.cotisation.create({{ data: {{ membreId: '{ids['m1']}', annee: {ANNEE}, montant: 50, statut: 'EN_ATTENTE', echeance: new Date(Date.now() - 40*86400000) }} }}); console.log('ok');")
    _, _, page = t.requete(admin, f"{A}/cotisations?annee={ANNEE}")
    f.envoyer(admin, f"{A}/cotisations?annee={ANNEE}", page, lambda c: f'value="{ids["m1"]}"' in c and 'name="modePaiement"' in c,
              {"montant": "50", "statut": "PAYEE", "modePaiement": "INTERAC", "datePaiement": date.today().isoformat(), "reference": "X1", "note": ""})
    t.verifier("paiement validé : reçu envoyé au membre", courriels("cotisation.recu", f"m1{SUFFIXE}") == 1)

    print("== Tâche quotidienne")
    secret = next(l.split("=", 1)[1].strip() for l in open(".env") if l.startswith("TACHES_SECRET="))
    def tache(jeton):
        req = urllib.request.Request(t.BASE + "/api/taches/quotidiennes", method="POST", headers={"Authorization": f"Bearer {jeton}"}, data=b"")
        try:
            r = urllib.request.urlopen(req, timeout=120)
            return r.status, t.json.loads(r.read())
        except urllib.error.HTTPError as e:
            return e.code, None
    s, _ = tache("mauvais")
    t.verifier("tâche : clé invalide refusée (401)", s == 401, s)
    prisma(f"await prisma.cotisation.updateMany({{ where: {{ membreId: '{ids['m1']}', annee: {ANNEE + 1} }}, data: {{ echeance: new Date(Date.now() - 25*86400000) }} }}); console.log('ok');")
    retard = prisma(f"const c = await prisma.cotisation.create({{ data: {{ membreId: '{ids['admin']}', annee: {ANNEE}, montant: 50, statut: 'EN_ATTENTE', echeance: new Date(Date.now() - 45*86400000) }} }}); console.log(c.id);")
    eid = prisma("const e = await prisma.evenement.create({ data: { titre: 'Notif demain', description: 'Test', dateDebut: new Date(Date.now() + 20*3600000), visibilite: 'MEMBRES' } }); console.log(e.id);")
    evenements.append(eid)
    prisma(f"await prisma.inscriptionEvenement.create({{ data: {{ evenementId: '{eid}', membreId: '{ids['m1']}' }} }}); console.log('ok');")
    s, bilan = tache(secret)
    t.verifier("tâche exécutée", s == 200 and bilan is not None, (s, bilan))
    t.verifier("avis de retard au membre (45 j)", courriels("cotisation.retard", f"admin{SUFFIXE}") == 1)
    interne = any(l.startswith("COURRIEL_INTERNE=") and l.strip() != "COURRIEL_INTERNE=" for l in open(".env"))
    t.verifier("résumé des retards à la boîte interne" + ("" if interne else " (non envoyé : COURRIEL_INTERNE absent)"),
               (courriels("interne.retards") >= 1) == interne)
    t.verifier("rappel avant la fin du délai de grâce (25 j)", courriels("cotisation.rappel", f"m1{SUFFIXE}") == 1)
    t.verifier("rappel de l'événement du lendemain", courriels("evenement.rappel", f"m1{SUFFIXE}") == 1)
    s, bilan2 = tache(secret)
    t.verifier("2e exécution : rien n'est renvoyé en double", s == 200 and bilan2 and bilan2["avisRetard"] == 0 and bilan2["rappelsEvenement"] == 0
               and courriels("cotisation.retard", f"admin{SUFFIXE}", attendre=False) == 1, bilan2)

    print("== Événements")
    _, _, nouveau_ev = t.requete(admin, f"{A}/evenements/nouveau")
    dans10 = date.fromordinal(date.today().toordinal() + 10).isoformat()
    f.envoyer(admin, f"{A}/evenements/nouveau", nouveau_ev, lambda c: 'name="titre"' in c,
              {"titre": "Gala annonce notif", "description": "Grand gala de test.", "dateDebut": f"{dans10}T18:00", "dateFin": "", "lieu": "Montréal",
               "anneePlan": "", "visibilite": "MEMBRES", "notifier": "oui"})
    t.verifier("nouvel événement annoncé aux membres", courriels("annonce.evenements", f"m1{SUFFIXE}") == 1)
    ev = prisma("const e = await prisma.evenement.findFirst({ where: { titre: 'Gala annonce notif' } }); console.log(e.id);")
    evenements.append(ev)
    _, _, liste = t.requete(m1, "/membres/evenements")
    f.envoyer(m1, "/membres/evenements", liste, lambda c: f'value="{ev}"' in c, {})
    t.verifier("inscription : confirmation envoyée", courriels("evenement.inscription", f"m1{SUFFIXE}") == 1)
    _, _, modif = t.requete(admin, f"{A}/evenements/{ev}")
    f.envoyer(admin, f"{A}/evenements/{ev}", modif, lambda c: 'name="titre"' in c,
              {"titre": "Gala annonce notif", "description": "Grand gala de test.", "dateDebut": f"{dans10}T19:30", "dateFin": "", "lieu": "Laval",
               "anneePlan": "", "visibilite": "MEMBRES"})
    t.verifier("changement d'heure et de lieu : inscrits prévenus", courriels("evenement.modifie", f"m1{SUFFIXE}") == 1)
    _, _, modif = t.requete(admin, f"{A}/evenements/{ev}")
    f.envoyer(admin, f"{A}/evenements/{ev}", modif, lambda c: "Supprimer l" in c, {})
    t.verifier("suppression : inscrits prévenus de l'annulation", courriels("evenement.annule", f"m1{SUFFIXE}") == 1)

    print("== Désabonnement")
    lien = prisma(f"const n = await import('./src/lib/notifications'); console.log(n.lienDesabonnement('{ids['m1']}', 'evenements').unClic);")
    chemin = lien[lien.index("/api/"):]
    s, h, _ = t.requete(t.client(), chemin)
    t.verifier("GET (aperçu de lien) : redirection vers la confirmation, sans désabonner", s == 303 and "/desabonnement?" in h.get("Location", ""), s)
    s, _, page = t.requete(t.client(), chemin.replace("/api/desabonnement", "/desabonnement"))
    t.verifier("page de confirmation affichée", "Confirmer le désabonnement" in page)
    req = urllib.request.Request(t.BASE + chemin, method="POST", data=b"List-Unsubscribe=One-Click")
    s = urllib.request.urlopen(req, timeout=30).status
    pref = prisma(f"const m = await prisma.membre.findUnique({{ where: {{ id: '{ids['m1']}' }} }}); console.log(m.notifEvenements);")
    t.verifier("désabonnement en un clic (POST) enregistré", s == 200 and pref == "false", (s, pref))
    try:
        urllib.request.urlopen(urllib.request.Request(t.BASE + re.sub(r"s=[^&]+", "s=faux", chemin), method="POST", data=b""), timeout=30)
        code = 200
    except urllib.error.HTTPError as e:
        code = e.code
    t.verifier("signature falsifiée refusée (400)", code == 400, code)

    print("== Formulaires publics")
    visiteur = t.client()
    _, _, contact = t.requete(visiteur, "/contact")
    time.sleep(3.5)
    f.envoyer(visiteur, "/contact", contact, lambda c: 'name="sujet"' in c,
              {"nom": "Visiteur Test", "courriel": f"visiteur{SUFFIXE}", "sujet": "Partenariat", "message": "Bonjour, ceci est un message de test.", "site_web": ""},
              {"X-Forwarded-For": f"10.{t.secrets.randbelow(250)}.{t.secrets.randbelow(250)}.9"})
    t.verifier("contact : message à l'équipe + accusé au visiteur", courriels("interne.contact") >= 1 and courriels("contact.accuse", f"visiteur{SUFFIXE}") == 1)
finally:
    t.prisma(
        f"await prisma.evenement.deleteMany({{ where: {{ id: {{ in: {t.json.dumps(evenements)} }} }} }});"
        "await prisma.evenement.deleteMany({ where: { titre: 'Gala annonce notif' } });"
        f"await prisma.messageContact.deleteMany({{ where: {{ courriel: 'visiteur{SUFFIXE}' }} }});"
        f"await prisma.cotisation.deleteMany({{ where: {{ membre: {{ user: {{ email: {{ endsWith: '{SUFFIXE}' }} }} }} }} }});"
        f"await prisma.cotisation.deleteMany({{ where: {{ annee: {ANNEE + 1}, createdAt: {{ gte: new Date('{debut}') }} }} }});"
        f"await prisma.journalAction.deleteMany({{ where: {{ auteur: {{ email: {{ endsWith: '{SUFFIXE}' }} }} }} }});"
        f"await prisma.user.deleteMany({{ where: {{ email: {{ endsWith: '{SUFFIXE}' }} }} }});"
        f"await prisma.courrielEnvoye.deleteMany({{ where: {{ createdAt: {{ gte: new Date('{debut}') }} }} }});"
    )
print(f"RÉSULTAT : {sum(r for _, r in t.resultats)}/{len(t.resultats)}")
