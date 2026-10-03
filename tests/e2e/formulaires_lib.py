"""Envoi de formulaires Next.js (server actions) comme un navigateur sans JavaScript."""
import html as html_lib
import re
import uuid
import urllib.error
import urllib.request

import tests_integration_lib as t


def formulaires(page_html):
    """Liste des formulaires de la page : (attributs, contenu)."""
    return re.findall(r"<form([^>]*)>(.*?)</form>", page_html, re.S)


def champs_caches(contenu_form):
    champs = []
    for attrs in re.findall(r"<input([^>]*)>", contenu_form):
        if 'type="hidden"' not in attrs:
            continue
        nom = re.search(r'name="([^"]*)"', attrs)
        valeur = re.search(r'value="([^"]*)"', attrs)
        if nom:
            champs.append((html_lib.unescape(nom.group(1)), html_lib.unescape(valeur.group(1)) if valeur else ""))
    return champs


def envoyer(opener, chemin, page_html, choisir, champs, entetes=None):
    """Envoie le formulaire retenu par `choisir(contenu)` avec ses champs cachés + `champs` (multipart)."""
    cible = next(c for a, c in formulaires(page_html) if choisir(c))
    donnees = champs_caches(cible) + list(champs.items())
    limite = f"----aura{uuid.uuid4().hex}"
    corps = b"".join(
        f'--{limite}\r\nContent-Disposition: form-data; name="{n}"\r\n\r\n{v}\r\n'.encode() for n, v in donnees
    ) + f"--{limite}--\r\n".encode()
    req = urllib.request.Request(
        t.BASE + chemin,
        data=corps,
        headers={"Content-Type": f"multipart/form-data; boundary={limite}", "Origin": t.BASE, **(entetes or {})},
    )
    try:
        r = opener.open(req, timeout=60)
        return r.status, r.headers, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.headers, e.read().decode("utf-8", "replace")
