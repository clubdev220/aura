"""Tests du lot B : demande d'adhésion publique, décision, invitation, statuts (port 3025)."""
import html as html_lib
import re
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import formulaires_lib as f  # noqa: E402
import tests_integration_lib as t  # noqa: E402


def prisma(code):
    return t.prisma(code).splitlines()[-1]


SUFFIXE = "@lotb.aura.test"
mdp_admin = t.secrets.token_urlsafe(18)
mdp_secr = t.secrets.token_urlsafe(18)
t.prisma(
    "const bcrypt = (await import('bcryptjs')).default;\n"
    f"await prisma.user.create({{ data: {{ email: 'admin{SUFFIXE}', passwordHash: await bcrypt.hash({t.json.dumps(mdp_admin)}, 12), role: 'ADMIN', membre: {{ create: {{ prenom: 'Admin', nom: 'LotB' }} }} }} }});\n"
    f"await prisma.user.create({{ data: {{ email: 'secr{SUFFIXE}', passwordHash: await bcrypt.hash({t.json.dumps(mdp_secr)}, 12), role: 'SECRETARIAT', membre: {{ create: {{ prenom: 'Secr', nom: 'LotB' }} }} }} }});\n"
)


COMPTEUR_IP = [0]


def demande(opener, valeurs, cocher=True, attendre=True):
    # Une adresse différente par envoi : la limite (3 demandes par heure et par IP) n'est pas l'objet de ces tests.
    COMPTEUR_IP[0] += 1
    _, _, page = t.requete(opener, "/devenir-membre")
    if attendre:
        time.sleep(5.5)  # délai minimal de remplissage
    champs = dict(valeurs)
    if cocher:
        champs.update({"accepte_convention": "oui", "accepte_charte": "oui", "consentement": "oui"})
    return f.envoyer(opener, "/devenir-membre", page, lambda c: 'name="motivation"' in c, champs,
                     {"X-Forwarded-For": f"10.{t.secrets.randbelow(250)}.{t.secrets.randbelow(250)}.{COMPTEUR_IP[0]}"})


BASE_DEMANDE = {
    "prenom": "Awa",
    "nom": "Traoré-Test",
    "courriel": f"awa{SUFFIXE}",
    "telephone": "514 555-0101",
    "ville": "Montréal",
    "pays": "Canada",
    "categorie": "INDIVIDUEL",
    "organisation": "",
    "motivation": "Je souhaite contribuer au mentorat des étudiants internationaux et aux échanges culturels.",
    "signature": "awa traore test",
    "site_web": "",
}

try:
    print("== Page publique")
    visiteur = t.client()
    s, _, page = t.requete(visiteur, "/devenir-membre")
    t.verifier("GET /devenir-membre → 200", s == 200, s)
    t.verifier("3 catégories et montants affichés", all(x in page for x in ["Étudiant ou Individuel", "Entrepreneur ou Professionnel", "Partenaire ou Institution", "150 $"]))
    for pdf in ["/adhesion/convention-adhesion-engagement-aura.pdf", "/adhesion/charte-confidentialite-aura.pdf"]:
        s, h, _ = t.requete(visiteur, pdf)
        t.verifier(f"PDF {pdf.split('/')[-1]} servi", s == 200 and "pdf" in h.get("Content-Type", ""), (s, h.get("Content-Type")))
    _, _, accueil = t.requete(visiteur, "/")
    t.verifier("lien « Devenir membre » sur l'accueil", 'href="/devenir-membre"' in accueil)

    print("== Validations du formulaire")
    s, _, rep = demande(visiteur, BASE_DEMANDE, cocher=False)
    t.verifier("convention non cochée → refus", "accepter la Convention" in html_lib.unescape(rep), s)
    s, _, rep = demande(visiteur, {**BASE_DEMANDE, "signature": "Quelqu'un d'autre"})
    t.verifier("signature différente du nom → refus", "signature doit reprendre" in html_lib.unescape(rep), s)
    s, _, rep = demande(visiteur, {**BASE_DEMANDE, "categorie": "ENTREPRENEUR"})
    t.verifier("entrepreneur sans organisation → refus", "Indiquez votre entreprise" in html_lib.unescape(rep), s)
    s, _, rep = demande(visiteur, BASE_DEMANDE, attendre=False)
    t.verifier("envoi trop rapide → refus", "trop rapide" in html_lib.unescape(rep), s)

    print("== Demande valide")
    visiteur2 = t.client()
    s, _, rep = demande(visiteur2, BASE_DEMANDE)
    t.verifier("demande valide → remerciement + instructions", "demande a bien été reçue" in html_lib.unescape(rep) and "trésorerie vous contactera" in html_lib.unescape(rep), s)
    d = t.json.loads(prisma(f"const d = await prisma.demandeAdhesion.findFirst({{ where: {{ courriel: 'awa{SUFFIXE}' }} }}); console.log(JSON.stringify(d));"))
    t.verifier("demande enregistrée « En attente » avec preuve d'engagement",
               d and d["statut"] == "EN_ATTENTE" and d["consentementDonnees"] and "2026" in d["versionConvention"] and d["signatureNom"] == "awa traore test")
    visiteur3 = t.client()
    s, _, rep = demande(visiteur3, BASE_DEMANDE)
    t.verifier("2e demande avec le même courriel → déjà en cours", "déjà en cours" in html_lib.unescape(rep), s)

    print("== Décision par le Secrétariat")
    secr, s, loc = t.connexion(f"secr{SUFFIXE}", mdp_secr)
    t.verifier("connexion Secrétariat", s in (302, 303) and "error" not in loc, loc)
    _, _, liste = t.requete(secr, "/membres/administration/adhesions")
    t.verifier("demande listée « En attente »", "Traoré-Test" in liste)
    chemin = f"/membres/administration/adhesions/{d['id']}"
    _, _, fiche = t.requete(secr, chemin)
    t.verifier("fiche : preuve d'engagement affichée", "awa traore test" in fiche and "CHARTE-INTERNE-2026" in fiche)
    s, _, rep = f.envoyer(secr, chemin, fiche, lambda c: "Accepter la demande" in c, {})
    rep = html_lib.unescape(rep)
    lien = re.search(r'(http[^"\s<]*/connexion/reinitialiser\?invitation=1&(?:amp;)?jeton=[A-Za-z0-9_\-%]+)', rep)
    t.verifier("acceptation → membre créé + lien d'invitation affiché", "est maintenant membre" in rep and lien is not None, s)
    m = t.json.loads(prisma(
        f"const u = await prisma.user.findUnique({{ where: {{ email: 'awa{SUFFIXE}' }}, include: {{ membre: {{ include: {{ cotisations: true }} }} }} }});"
        " console.log(JSON.stringify(u));"
    ))
    t.verifier("compte MEMBRE, mot de passe à choisir, ville/pays/catégorie repris",
               m["role"] == "MEMBRE" and m["doitChangerMotDePasse"] and m["membre"]["ville"] == "Montréal" and m["membre"]["categorieCotisation"] == "INDIVIDUEL")
    t.verifier("cotisation de l'année ouverte « En attente » à 50 $",
               len(m["membre"]["cotisations"]) == 1 and m["membre"]["cotisations"][0]["statut"] == "EN_ATTENTE" and float(m["membre"]["cotisations"][0]["montant"]) == 50)
    s, _, rep = f.envoyer(secr, chemin, fiche, lambda c: "Accepter la demande" in c, {})
    t.verifier("double acceptation refusée", "déjà été traitée" in html_lib.unescape(rep) or "existe déjà" in html_lib.unescape(rep), s)

    print("== Activation du compte par le lien d'invitation")
    nouveau = t.client()
    url = lien.group(1).replace("&amp;", "&")
    chemin_lien = url[url.index("/connexion"):]
    s, _, page_lien = t.requete(nouveau, chemin_lien)
    t.verifier("page d'invitation : « Bienvenue à L’AURA »", s == 200 and "Bienvenue à L’AURA" in html_lib.unescape(page_lien), s)
    nouveau_mdp = t.secrets.token_urlsafe(16)
    s, h, rep = f.envoyer(nouveau, chemin_lien, page_lien, lambda c: 'name="confirmation"' in c or 'name="nouveau"' in c,
                          {"nouveau": nouveau_mdp, "confirmation": nouveau_mdp})
    _, s2, loc2 = t.connexion(f"awa{SUFFIXE}", nouveau_mdp)
    t.verifier("le nouveau membre se connecte avec son mot de passe", s2 in (302, 303) and "error" not in loc2, (s, s2, loc2))
    s, _, _ = t.requete(nouveau, chemin_lien)

    print("== Refus d'une demande")
    visiteur4 = t.client()
    demande(visiteur4, {**BASE_DEMANDE, "prenom": "Kofi", "nom": "Mensah-Test", "courriel": f"kofi{SUFFIXE}", "signature": "Kofi Mensah-Test",
                        "categorie": "PARTENAIRE", "organisation": "Institut Test"})
    k = t.json.loads(prisma(f"const d = await prisma.demandeAdhesion.findFirst({{ where: {{ courriel: 'kofi{SUFFIXE}' }} }}); console.log(JSON.stringify(d));"))
    chemin_k = f"/membres/administration/adhesions/{k['id']}"
    _, _, fiche_k = t.requete(secr, chemin_k)
    s, _, rep = f.envoyer(secr, chemin_k, fiche_k, lambda c: "Refuser la demande" in c, {"motif": "Dossier incomplet (test)", "informer": "oui"})
    t.verifier("refus enregistré avec motif", "a été refusée" in html_lib.unescape(rep), s)
    k2 = t.json.loads(prisma(f"const d = await prisma.demandeAdhesion.findUnique({{ where: {{ id: '{k['id']}' }} }}); console.log(JSON.stringify(d));"))
    t.verifier("statut REFUSEE + motif + traité par", k2["statut"] == "REFUSEE" and k2["motifRefus"] == "Dossier incomplet (test)" and k2["traiteeParId"])
    existe = prisma(f"console.log(await prisma.user.count({{ where: {{ email: 'kofi{SUFFIXE}' }} }}));")
    t.verifier("aucun compte créé pour une demande refusée", existe == "0", existe)

    print("== Statut Suspendu")
    prisma(f"await prisma.membre.updateMany({{ where: {{ user: {{ email: 'awa{SUFFIXE}' }} }}, data: {{ statut: 'SUSPENDU' }} }}); console.log('ok');")
    _, s, loc = t.connexion(f"awa{SUFFIXE}", nouveau_mdp)
    t.verifier("membre suspendu : connexion refusée", "error" in loc or "/membres" not in loc, loc)

    print("== Journal")
    nb = prisma("console.log(await prisma.journalAction.count({ where: { action: { in: ['adhesion.acceptee', 'adhesion.refusee'] }, auteur: { email: 'secr@lotb.aura.test' } } }));")
    t.verifier("acceptation et refus journalisés", nb == "2", nb)
finally:
    t.prisma(
        f"await prisma.journalAction.deleteMany({{ where: {{ auteur: {{ email: {{ endsWith: '{SUFFIXE}' }} }} }} }});"
        f"await prisma.demandeAdhesion.deleteMany({{ where: {{ courriel: {{ endsWith: '{SUFFIXE}' }} }} }});"
        f"await prisma.user.deleteMany({{ where: {{ email: {{ endsWith: '{SUFFIXE}' }} }} }});"
    )
print(f"RÉSULTAT : {sum(r for _, r in t.resultats)}/{len(t.resultats)}")
