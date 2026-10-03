"""Tests du lot D : bandeau de cotisation, confidentialité de l'annuaire, accord pour le conseil, « Je participe »."""
import html as html_lib
import os
import sys
from datetime import date

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import formulaires_lib as f  # noqa: E402
import tests_integration_lib as t  # noqa: E402


_requete = t.requete


def _requete_texte(*a, **k):
    # React sépare les morceaux de texte par des commentaires vides : on les retire pour comparer le texte affiché.
    s, h, c = _requete(*a, **k)
    return s, h, c.replace("<!-- -->", "")


t.requete = _requete_texte


def prisma(code):
    return t.prisma(code).splitlines()[-1]


SUFFIXE = "@lotd.aura.test"
ANNEE = date.today().year
mdp = {k: t.secrets.token_urlsafe(18) for k in ("comm", "m1", "m2", "anc")}
roles = {"comm": "COMMUNICATION", "m1": "MEMBRE", "m2": "MEMBRE", "anc": "MEMBRE"}
t.prisma(
    "const bcrypt = (await import('bcryptjs')).default;\n"
    + "".join(
        f"await prisma.user.create({{ data: {{ email: '{k}{SUFFIXE}', passwordHash: await bcrypt.hash({t.json.dumps(mdp[k])}, 12), role: '{roles[k]}',"
        f" membre: {{ create: {{ prenom: 'Test', nom: '{k.upper()}-LotD', telephone: '514 555-0{len(k)}00', ville: 'Laval', organisation: 'Org {k}',"
        f" categorieCotisation: 'ENTREPRENEUR', statut: '{'INACTIF' if k == 'anc' else 'ACTIF'}' }} }} }} }});\n"
        for k in mdp
    )
)
ids = t.json.loads(prisma(f"const m = await prisma.membre.findMany({{ where: {{ user: {{ email: {{ endsWith: '{SUFFIXE}' }} }} }}, select: {{ id: true, user: {{ select: {{ email: true }} }} }} }}); console.log(JSON.stringify(Object.fromEntries(m.map(x => [x.user.email.split('@')[0], x.id]))));"))
evenement_ids = []

try:
    s1 = t.connexion(f"m1{SUFFIXE}", mdp["m1"])[0]
    s2 = t.connexion(f"m2{SUFFIXE}", mdp["m2"])[0]
    comm = t.connexion(f"comm{SUFFIXE}", mdp["comm"])[0]

    print("== Bandeau de cotisation")
    prisma(f"await prisma.cotisation.create({{ data: {{ membreId: '{ids['m1']}', annee: {ANNEE}, montant: 150, statut: 'EN_ATTENTE', echeance: new Date() }} }}); console.log('ok');")
    _, _, tdb = t.requete(s1, "/membres")
    tdb = html_lib.unescape(tdb)
    t.verifier("en attente : bandeau + montant + instructions", f"Votre cotisation {ANNEE} (150,00 $) est en attente" in tdb and "trésorerie vous contactera" in tdb)
    t.verifier("catégorie et avantages affichés", "Entrepreneur ou Professionnel" in tdb and "missions commerciales B2B" in tdb)
    prisma(f"await prisma.cotisation.updateMany({{ where: {{ membreId: '{ids['m1']}' }}, data: {{ statut: 'EN_RETARD' }} }}); console.log('ok');")
    _, _, tdb = t.requete(s1, "/membres")
    t.verifier("en retard : bandeau rouge et rappel de la Convention", "est en retard" in html_lib.unescape(tdb) and "suspension des avantages" in html_lib.unescape(tdb))
    prisma(f"await prisma.cotisation.updateMany({{ where: {{ membreId: '{ids['m1']}' }}, data: {{ statut: 'PAYEE', numeroRecu: 'AURA-{ANNEE}-8888', modePaiement: 'COMPTANT', datePaiement: new Date() }} }}); console.log('ok');")
    _, _, tdb = t.requete(s1, "/membres")
    t.verifier("payée : remerciement + lien vers le reçu", "est réglée" in html_lib.unescape(tdb) and "Télécharger le reçu" in html_lib.unescape(tdb))

    print("== Confidentialité de l'annuaire")
    _, _, annu = t.requete(s2, "/membres/annuaire")
    t.verifier("par défaut : courriel, téléphone et organisation masqués", f"m1{SUFFIXE}" not in annu and "Org m1" not in annu and "Non partagées" in annu)
    t.verifier("ancien membre absent de l'annuaire", "ANC-LotD" not in annu)
    _, _, compte = t.requete(s1, "/membres/compte")
    t.verifier("Mon compte : section Confidentialité, sans case « conseil » pour un non-dirigeant", "Confidentialité" in compte and 'name="conseilNomPublic"' not in compte)
    s, _, rep = f.envoyer(s1, "/membres/compte", compte, lambda c: 'name="annuaireCourriel"' in c, {"annuaireCourriel": "oui", "annuaireProfil": "oui", "conseilNomPublic": "oui"})
    t.verifier("choix enregistrés", "ont été enregistrés" in html_lib.unescape(rep), s)
    _, _, annu = t.requete(s2, "/membres/annuaire")
    t.verifier("courriel et organisation désormais visibles, téléphone toujours masqué", f"m1{SUFFIXE}" in annu and "Org m1" in annu and "514 555-0200" not in annu)
    nom_public = prisma(f"const m = await prisma.membre.findUnique({{ where: {{ id: '{ids['m1']}' }} }}); console.log(m.conseilNomPublic);")
    t.verifier("non-dirigeant : l'accord « conseil » est ignoré", nom_public == "false", nom_public)

    print("== Accord pour la page publique du conseil")
    prisma(f"await prisma.roleCA.create({{ data: {{ membreId: '{ids['m2']}', poste: 'PRESIDENT_COORDINATEUR', mandatDebut: new Date(Date.now() - 86400000) }} }}); console.log('ok');")
    _, _, conseil = t.requete(t.client(), "/conseil")
    conseil = html_lib.unescape(conseil)
    t.verifier("sans accord : poste affiché, nom masqué", "Président(e) / Coordinateur(trice) général(e)" in conseil and "M2-LotD" not in conseil and "Poste pourvu" in conseil)
    _, _, compte2 = t.requete(s2, "/membres/compte")
    t.verifier("dirigeant : case « page publique du conseil » proposée", 'name="conseilNomPublic"' in compte2)
    f.envoyer(s2, "/membres/compte", compte2, lambda c: 'name="annuaireCourriel"' in c, {"conseilNomPublic": "oui"})
    _, _, conseil = t.requete(t.client(), "/conseil")
    t.verifier("avec accord : nom affiché publiquement", "Test M2-LotD" in html_lib.unescape(conseil))
    _, _, admin_c = t.requete(comm, "/membres/administration/conseil")
    t.verifier("Communication n'accède pas à la gestion du conseil", "Nom public" not in admin_c)

    print("== « Je participe »")
    eid = prisma("const e = await prisma.evenement.create({ data: { titre: 'Gala test LotD', description: 'Description de test.', dateDebut: new Date(Date.now() + 7*86400000), visibilite: 'MEMBRES' } }); console.log(e.id);")
    passe = prisma("const e = await prisma.evenement.create({ data: { titre: 'Atelier passé LotD', description: 'Test.', dateDebut: new Date(Date.now() - 7*86400000), visibilite: 'PUBLIC' } }); console.log(e.id);")
    evenement_ids += [eid, passe]
    _, _, ev = t.requete(s1, "/membres/evenements")
    t.verifier("bouton « Je participe » sur l'événement à venir", "Gala test LotD" in ev and "Je participe" in ev)
    choisir = lambda c: f'value="{eid}"' in c  # noqa: E731
    s, _, rep = f.envoyer(s1, "/membres/evenements", ev, choisir, {})
    nb = prisma(f"console.log(await prisma.inscriptionEvenement.count({{ where: {{ evenementId: '{eid}' }} }}));")
    t.verifier("inscription enregistrée", nb == "1", nb)
    _, _, ev = t.requete(s1, "/membres/evenements")
    t.verifier("« Vous participez » et compteur à 1", "Vous participez" in ev and "1 participant(s)" in ev)
    _, _, adm = t.requete(comm, f"/membres/administration/evenements/{eid}")
    t.verifier("Communication voit la liste des inscrits", "Participants inscrits (1)" in adm and "M1-LotD" in adm)
    _, _, liste = t.requete(comm, "/membres/administration/evenements")
    t.verifier("liste des événements : nombre d'inscrits", "1 inscrit(s)" in liste)
    f.envoyer(s1, "/membres/evenements", ev, choisir, {})
    nb = prisma(f"console.log(await prisma.inscriptionEvenement.count({{ where: {{ evenementId: '{eid}' }} }}));")
    t.verifier("annulation de la participation", nb == "0", nb)
    s, _, rep = f.envoyer(s1, "/membres/evenements", ev.replace(eid, passe), lambda c: f'value="{passe}"' in c, {})
    nb = prisma(f"console.log(await prisma.inscriptionEvenement.count({{ where: {{ evenementId: '{passe}' }} }}));")
    t.verifier("événement passé : inscription refusée", nb == "0" and "plus ouvert" in html_lib.unescape(rep), (nb, s))
finally:
    t.prisma(
        f"await prisma.evenement.deleteMany({{ where: {{ id: {{ in: {t.json.dumps(evenement_ids)} }} }} }});"
        f"await prisma.user.deleteMany({{ where: {{ email: {{ endsWith: '{SUFFIXE}' }} }} }});"
    )
print(f"RÉSULTAT : {sum(r for _, r in t.resultats)}/{len(t.resultats)}")
