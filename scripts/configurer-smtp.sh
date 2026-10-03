#!/usr/bin/env bash
# Configure l'envoi des courriels (SMTP Hostinger) dans le fichier .env du site, puis teste la connexion.
#
# Utilisation, depuis le dossier du site :   bash scripts/configurer-smtp.sh [fichier .env]
#
# Le mot de passe est demandé sans être affiché ; il n'apparaît ni à l'écran, ni dans l'historique,
# ni dans la liste des processus. Il est enregistré encodé en base64 (SMTP_PASSWORD_B64) pour qu'aucun
# caractère spécial ($, ', ", espace…) ne soit déformé par les fichiers .env ou par Docker Compose.
set -euo pipefail

FICHIER_ENV="${1:-.env}"
if [ ! -f "$FICHIER_ENV" ]; then
  echo "Fichier $FICHIER_ENV introuvable : lancez ce script depuis le dossier du site."
  exit 1
fi

ADRESSE="contact@laura-ca.com"
read -r -p "Adresse d'envoi [$ADRESSE] : " SAISIE
ADRESSE="${SAISIE:-$ADRESSE}"
read -r -s -p "Mot de passe de $ADRESSE (rien ne s'affiche pendant la saisie) : " MOT_DE_PASSE
echo
if [ -z "$MOT_DE_PASSE" ]; then
  echo "Mot de passe vide : rien n'a été modifié."
  exit 1
fi

SMTP_B64="$(printf '%s' "$MOT_DE_PASSE" | base64 -w0)"
unset MOT_DE_PASSE

cp -p "$FICHIER_ENV" "$FICHIER_ENV.avant-smtp"
chmod 600 "$FICHIER_ENV.avant-smtp"

FICHIER_ENV="$FICHIER_ENV" ADRESSE="$ADRESSE" SMTP_B64="$SMTP_B64" python3 - <<'PYTHON'
import os, re

fichier, adresse, b64 = os.environ["FICHIER_ENV"], os.environ["ADRESSE"], os.environ["SMTP_B64"]
valeurs = {
    "SMTP_HOST": "smtp.hostinger.com",
    "SMTP_PORT": "465",
    "SMTP_USER": adresse,
    "SMTP_PASSWORD_B64": b64,
    "SMTP_FROM": f"\"L'AURA <{adresse}>\"",
    # Toutes les notifications internes (demandes d'adhésion, messages de contact, retards).
    "COURRIEL_INTERNE": adresse,
}
anciennes = r"^(SMTP_[A-Z0-9_]+|COURRIEL_INTERNE|CONTACT_TO|ADHESIONS_TO)="
lignes = [l for l in open(fichier).read().splitlines() if not re.match(anciennes, l)]
lignes += ["", "# Envoi des courriels (configuré par scripts/configurer-smtp.sh)"] + [f"{k}={v}" for k, v in valeurs.items()]
open(fichier, "w").write("\n".join(lignes).replace("\n\n\n", "\n\n") + "\n")
PYTHON
unset SMTP_B64
chmod 600 "$FICHIER_ENV"

echo "Configuration enregistrée dans $FICHIER_ENV (copie de l'ancien fichier : $FICHIER_ENV.avant-smtp)."
echo "Test de connexion au serveur d'envoi…"
DOTENV_CONFIG_PATH="$FICHIER_ENV" DOTENV_CONFIG_QUIET=true node -r dotenv/config -e '
const nodemailer = require("nodemailer");
const t = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: Number(process.env.SMTP_PORT) === 465,
  auth: { user: process.env.SMTP_USER, pass: Buffer.from(process.env.SMTP_PASSWORD_B64, "base64").toString("utf8") },
});
t.verify()
  .then(() => console.log("✔ Connexion réussie : le site peut envoyer des courriels depuis " + process.env.SMTP_USER + "."))
  .catch((e) => {
    console.error("✘ Échec de la connexion : " + (e.response || e.message));
    console.error("  Vérifiez le mot de passe de la boîte (hPanel → Courriels) puis relancez le script.");
    process.exit(1);
  });
'
echo "Redémarrez le site pour qu'il prenne en compte la nouvelle configuration."
