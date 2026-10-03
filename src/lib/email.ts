import nodemailer, { type Transporter } from "nodemailer";
import { prisma } from "@/lib/prisma";

// Envoi des courriels de L'AURA.
// Si SMTP n'est pas configuré (SMTP_HOST absent), le courriel est écrit dans les
// journaux du serveur au lieu d'être envoyé : tout reste testable sans boîte d'envoi.

export type Courriel = {
  a: string;
  sujet: string;
  texte: string;
  html: string;
  repondreA?: string;
  /** Catégorie enregistrée dans l'historique des envois (ex. « cotisation.recu »). */
  type?: string;
  pieces?: { nom: string; contenu: Uint8Array; mime: string }[];
  /** En-têtes supplémentaires (ex. List-Unsubscribe pour les annonces). */
  entetes?: Record<string, string>;
};

const EXPEDITEUR_PAR_DEFAUT = "L'AURA <no-reply@localhost>";

let transporteur: Transporter | null | undefined;

function obtenirTransporteur(): Transporter | null {
  if (transporteur !== undefined) return transporteur;

  const hote = process.env.SMTP_HOST;
  if (!hote) {
    transporteur = null;
    return transporteur;
  }

  const port = Number(process.env.SMTP_PORT ?? 587);
  const utilisateur = process.env.SMTP_USER;
  // SMTP_PASSWORD_B64 (écrit par scripts/configurer-smtp.sh) évite toute déformation des caractères spéciaux.
  const motDePasse =
    process.env.SMTP_PASSWORD ??
    (process.env.SMTP_PASSWORD_B64 ? Buffer.from(process.env.SMTP_PASSWORD_B64, "base64").toString("utf8") : undefined);

  transporteur = nodemailer.createTransport({
    host: hote,
    port,
    secure: port === 465,
    auth: utilisateur ? { user: utilisateur, pass: motDePasse } : undefined,
  });
  return transporteur;
}

export function smtpConfigure() {
  return Boolean(process.env.SMTP_HOST);
}

/** Boîte qui reçoit les notifications internes (demandes d'adhésion, messages de contact, retards). */
export function courrielInterne(): string | null {
  return process.env.COURRIEL_INTERNE || process.env.CONTACT_TO || process.env.ADHESIONS_TO || null;
}

/** Historique des envois (sans le contenu des messages). Ne doit jamais bloquer l'envoi. */
async function consigner(destinataire: string, sujet: string, type: string | undefined, statut: string, erreur?: string) {
  try {
    await prisma.courrielEnvoye.create({
      data: { destinataire: destinataire.slice(0, 254), sujet: sujet.slice(0, 250), type: type ?? "autre", statut, erreur: erreur?.slice(0, 500) },
    });
  } catch (e) {
    console.error("Historique des courriels : écriture impossible", e);
  }
}

/** Retire les retours à la ligne pour éviter toute injection d'en-têtes. */
function surUneLigne(valeur: string) {
  return valeur.replace(/[\r\n]+/g, " ").trim();
}

/**
 * Envoie un courriel. Renvoie `true` s'il a été remis au serveur SMTP,
 * `false` s'il a seulement été écrit dans les journaux (SMTP non configuré).
 * Lève une erreur si l'envoi SMTP échoue.
 */
export async function envoyerCourriel(courriel: Courriel): Promise<boolean> {
  const de = process.env.SMTP_FROM || EXPEDITEUR_PAR_DEFAUT;
  const sujet = surUneLigne(courriel.sujet);
  const a = surUneLigne(courriel.a);
  const t = obtenirTransporteur();

  if (!t) {
    console.info(
      [
        "──────── Courriel (SMTP non configuré : non envoyé) ────────",
        `De : ${de}`,
        `À : ${a}`,
        courriel.repondreA ? `Répondre à : ${surUneLigne(courriel.repondreA)}` : null,
        `Sujet : ${sujet}`,
        courriel.pieces?.length ? `Pièces jointes : ${courriel.pieces.map((p) => p.nom).join(", ")}` : null,
        "",
        courriel.texte,
        "────────────────────────────────────────────────────────────",
      ]
        .filter((l) => l !== null)
        .join("\n"),
    );
    await consigner(a, sujet, courriel.type, "NON_CONFIGURE");
    return false;
  }

  try {
    await t.sendMail({
      from: de,
      to: a,
      replyTo: courriel.repondreA ? surUneLigne(courriel.repondreA) : undefined,
      subject: sujet,
      text: courriel.texte,
      html: courriel.html,
      attachments: courriel.pieces?.map((p) => ({ filename: p.nom, content: Buffer.from(p.contenu), contentType: p.mime })),
      headers: courriel.entetes,
    });
  } catch (e) {
    await consigner(a, sujet, courriel.type, "ECHEC", e instanceof Error ? e.message : String(e));
    throw e;
  }
  await consigner(a, sujet, courriel.type, "ENVOYE");
  return true;
}

// ───────────────────────── Gabarits ─────────────────────────

const NAVY = "#14213d";
const OR = "#f4b400";

export function echapperHtml(valeur: string) {
  return valeur
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

type Gabarit = {
  titre: string;
  /** Paragraphes en texte brut (échappés automatiquement en HTML). */
  paragraphes: string[];
  bouton?: { libelle: string; url: string };
  /** Note en petits caractères sous le contenu. */
  note?: string;
};

/** Produit les versions texte et HTML d'un courriel aux couleurs de L'AURA. */
export function gabarit({ titre, paragraphes, bouton, note }: Gabarit) {
  const texte = [
    titre,
    "",
    ...paragraphes.flatMap((p) => [p, ""]),
    bouton ? `${bouton.libelle} : ${bouton.url}\n` : null,
    note ?? null,
    "—",
    "L'AURA — Association pour le codéveloppement",
  ]
    .filter((l) => l !== null)
    .join("\n");

  const html = `<!doctype html>
<html lang="fr">
<body style="margin:0;padding:0;background:#f5f5f4;font-family:Arial,Helvetica,sans-serif;color:#1c1917;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f4;padding:24px 0;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #e7e5e4;">
        <tr><td style="background:${NAVY};padding:20px 32px;border-bottom:4px solid ${OR};">
          <span style="font-family:Georgia,'Times New Roman',serif;font-size:22px;font-weight:bold;color:#ffffff;">L&rsquo;AURA</span>
        </td></tr>
        <tr><td style="padding:32px;">
          <h1 style="margin:0 0 20px;font-family:Georgia,'Times New Roman',serif;font-size:22px;color:${NAVY};">${echapperHtml(titre)}</h1>
          ${paragraphes
            .map(
              (p) =>
                `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;">${echapperHtml(p).replace(/\n/g, "<br>")}</p>`,
            )
            .join("\n          ")}
          ${
            bouton
              ? `<p style="margin:28px 0;"><a href="${echapperHtml(bouton.url)}" style="display:inline-block;background:${NAVY};color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 24px;border-bottom:3px solid ${OR};">${echapperHtml(bouton.libelle)}</a></p>
          <p style="margin:0 0 16px;font-size:13px;color:#57534e;">Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur :<br><span style="word-break:break-all;">${echapperHtml(bouton.url)}</span></p>`
              : ""
          }
          ${note ? `<p style="margin:24px 0 0;font-size:13px;color:#57534e;">${echapperHtml(note)}</p>` : ""}
        </td></tr>
        <tr><td style="padding:16px 32px;border-top:1px solid #e7e5e4;font-size:12px;color:#78716c;">
          L&rsquo;AURA &mdash; Association pour le codéveloppement &middot; Québec, Canada
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  return { texte, html };
}

// ───────────────────── Courriels de l'application ─────────────────────

export function courrielReinitialisation(url: string, dureeMinutes: number) {
  return {
    sujet: "Réinitialisation de votre mot de passe — L'AURA",
    ...gabarit({
      titre: "Réinitialisation de votre mot de passe",
      paragraphes: [
        "Bonjour,",
        "Nous avons reçu une demande de réinitialisation du mot de passe de votre compte membre de L'AURA.",
        `Pour choisir un nouveau mot de passe, utilisez le lien ci-dessous. Il est valable ${dureeMinutes} minutes et ne peut servir qu'une seule fois.`,
      ],
      bouton: { libelle: "Choisir un nouveau mot de passe", url },
      note: "Si vous n'êtes pas à l'origine de cette demande, ignorez ce courriel : votre mot de passe actuel reste inchangé.",
    }),
  };
}

export function courrielMessageContact(m: {
  nom: string;
  courriel: string;
  sujet: string;
  message: string;
}) {
  return {
    sujet: `[Contact] ${m.sujet}`,
    ...gabarit({
      titre: "Nouveau message reçu par le formulaire de contact",
      paragraphes: [`De : ${m.nom} <${m.courriel}>`, `Sujet : ${m.sujet}`, m.message],
      note: "Répondez directement à ce courriel pour écrire à l'expéditeur.",
    }),
  };
}

export function courrielInvitation(prenom: string, url: string, dureeJours: number) {
  return {
    sujet: "Bienvenue à L'AURA — activez votre espace membre",
    ...gabarit({
      titre: "Bienvenue à L'AURA",
      paragraphes: [
        `Bonjour ${prenom},`,
        "Votre accès à l'espace membres de L'AURA est prêt. Pour l'activer, choisissez votre mot de passe en utilisant le lien ci-dessous.",
        `Ce lien est personnel, valable ${dureeJours} jours et utilisable une seule fois.`,
      ],
      bouton: { libelle: "Choisir mon mot de passe", url },
      note: "Si vous n'attendiez pas ce courriel, ignorez-le simplement.",
    }),
  };
}

export function courrielAccuseAdhesion(prenom: string, categorie: string, instructions: string) {
  return {
    sujet: "Votre demande d'adhésion à L'AURA a bien été reçue",
    ...gabarit({
      titre: "Demande d'adhésion reçue",
      paragraphes: [
        `Bonjour ${prenom},`,
        `Merci pour votre demande d'adhésion à L'AURA (catégorie : ${categorie}). Elle sera étudiée par le conseil d'administration, et nous vous informerons de sa décision.`,
        instructions,
      ],
      note: "Vous avez accepté la Convention d'adhésion et d'engagement ainsi que la Charte de confidentialité de L'AURA.",
    }),
  };
}

export function courrielNouvelleDemande(d: { nom: string; categorie: string; url: string }) {
  return {
    sujet: `[Adhésion] Nouvelle demande : ${d.nom}`,
    ...gabarit({
      titre: "Nouvelle demande d'adhésion",
      paragraphes: [`${d.nom} a envoyé une demande d'adhésion (catégorie : ${d.categorie}).`, "Elle attend la décision du conseil."],
      bouton: { libelle: "Étudier la demande", url: d.url },
    }),
  };
}

export function courrielAdhesionRefusee(prenom: string, motif: string) {
  return {
    sujet: "Votre demande d'adhésion à L'AURA",
    ...gabarit({
      titre: "Réponse à votre demande d'adhésion",
      paragraphes: [
        `Bonjour ${prenom},`,
        "Après étude, le conseil d'administration de L'AURA n'a pas pu donner une suite favorable à votre demande d'adhésion.",
        `Motif : ${motif}`,
        "Nous vous remercions de l'intérêt que vous portez à L'AURA.",
      ],
    }),
  };
}
