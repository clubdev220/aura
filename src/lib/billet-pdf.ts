// Billet PDF d'une inscription payée : joint au courriel « billet prêt » et téléchargeable depuis la page du billet.

import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import QRCode from "qrcode";
import { urlBillet } from "@/lib/billets";
import { formaterDateHeure } from "@/lib/dates";
import { formaterPrix, LIBELLES_TARIF } from "@/lib/evenements";
import { prisma } from "@/lib/prisma";

const NAVY = rgb(0x14 / 255, 0x21 / 255, 0x3d / 255);
const OR = rgb(0xf4 / 255, 0xb4 / 255, 0x00 / 255);
const GRIS = rgb(0.4, 0.4, 0.4);

/** Les polices standard du PDF n'encodent que le jeu WinAnsi : on remplace les rares caractères hors jeu. */
function winAnsi(texte: string): string {
  return texte.replace(/[  ]/g, " ").replace(/[^\x20-\x7e\xa0-\xff‘’“”–—…€Œœ×]/g, "?");
}

/** Charge l'inscription et ce qu'il faut pour son billet (null si introuvable). */
export function chargerInscriptionPourBillet(code: string) {
  return prisma.inscriptionPubliqueEvenement.findUnique({
    where: { code },
    include: {
      evenement: { select: { id: true, titre: true, dateDebut: true, dateFin: true, lieu: true } },
      lignes: { include: { formule: { select: { libelle: true } } } },
    },
  });
}

type InscriptionBillet = NonNullable<Awaited<ReturnType<typeof chargerInscriptionPourBillet>>>;

export async function genererBilletPdf(i: InscriptionBillet): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Billet ${i.code} — ${i.evenement.titre}`);
  pdf.setAuthor("L'AURA — Transition Partenariale");
  const page = pdf.addPage([612, 792]); // format Lettre
  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const gras = await pdf.embedFont(StandardFonts.HelveticaBold);
  const ecrire = (t: string, x: number, y: number, o: { taille?: number; police?: typeof normal; couleur?: ReturnType<typeof rgb> } = {}) =>
    page.drawText(winAnsi(t), { x, y, size: o.taille ?? 11, font: o.police ?? normal, color: o.couleur ?? rgb(0.1, 0.1, 0.1) });
  // Texte long sur plusieurs lignes (titres d'événement).
  const ecrireLignes = (t: string, x: number, y: number, largeur: number, taille: number, police: typeof normal) => {
    const mots = winAnsi(t).split(" ");
    let ligne = "";
    let yCourant = y;
    for (const mot of mots) {
      const essai = ligne ? `${ligne} ${mot}` : mot;
      if (police.widthOfTextAtSize(essai, taille) > largeur && ligne) {
        page.drawText(ligne, { x, y: yCourant, size: taille, font: police, color: NAVY });
        yCourant -= taille * 1.25;
        ligne = mot;
      } else ligne = essai;
    }
    if (ligne) page.drawText(ligne, { x, y: yCourant, size: taille, font: police, color: NAVY });
    return yCourant;
  };

  // En-tête
  page.drawRectangle({ x: 0, y: 692, width: 612, height: 100, color: NAVY });
  page.drawRectangle({ x: 0, y: 688, width: 612, height: 4, color: OR });
  try {
    const logo = await pdf.embedPng(await readFile(path.join(process.cwd(), "public", "logo-aura-embleme.png")));
    page.drawCircle({ x: 92, y: 742, size: 34, color: rgb(1, 1, 1) });
    page.drawImage(logo, { x: 69, y: 719, width: 46, height: 46 });
  } catch {
    // Logo introuvable : le billet reste valable sans lui.
  }
  ecrire("L'AURA", 140, 750, { taille: 22, police: gras, couleur: rgb(1, 1, 1) });
  ecrire("Billet d'entrée", 140, 728, { taille: 12, couleur: OR });

  // Événement
  let y = ecrireLignes(i.evenement.titre, 60, 640, 492, 22, gras);
  y -= 26;
  ecrire(`Date : ${formaterDateHeure(i.evenement.dateDebut)}${i.evenement.dateFin ? ` au ${formaterDateHeure(i.evenement.dateFin)}` : ""}`, 60, y);
  y -= 18;
  ecrire(`Lieu : ${i.evenement.lieu ?? "à confirmer"}`, 60, y);
  y -= 22;
  page.drawLine({ start: { x: 60, y }, end: { x: 552, y }, thickness: 1, color: rgb(0.85, 0.85, 0.85) });

  // Titulaire et réservation (colonne de gauche), code QR (à droite)
  const qr = await pdf.embedPng(
    await QRCode.toBuffer(urlBillet(i.evenement.id, i.code), { errorCorrectionLevel: "M", margin: 1, width: 600, color: { dark: "#14213d", light: "#ffffff" } }),
  );
  const yQr = y - 230;
  page.drawImage(qr, { x: 352, y: yQr, width: 200, height: 200 });
  ecrire("Présentez ce code à l'entrée", 372, yQr - 16, { taille: 9, couleur: GRIS });

  let yG = y - 30;
  ecrire("Titulaire", 60, yG, { taille: 10, couleur: GRIS });
  yG -= 16;
  ecrire(`${i.prenom} ${i.nom}`, 60, yG, { taille: 14, police: gras });
  yG -= 30;
  ecrire("Réservation", 60, yG, { taille: 10, couleur: GRIS });
  for (const l of i.lignes) {
    yG -= 16;
    ecrire(`${l.quantite} × ${l.formule.libelle} (${l.personnes} pers.)`, 60, yG);
  }
  if (i.placesHorsFormule > 0) {
    yG -= 16;
    ecrire(`Participation (${i.placesHorsFormule} pers.)`, 60, yG);
  }
  yG -= 30;
  ecrire("Tarif", 60, yG, { taille: 10, couleur: GRIS });
  yG -= 16;
  ecrire(`${LIBELLES_TARIF[i.tarif]} — ${formaterPrix(i.montantTotal)}`, 60, yG);
  yG -= 30;
  ecrire("Code du billet", 60, yG, { taille: 10, couleur: GRIS });
  yG -= 22;
  ecrire(i.code, 60, yG, { taille: 20, police: gras, couleur: NAVY });

  // Mentions
  const yBas = Math.min(yG, yQr) - 50;
  page.drawRectangle({ x: 60, y: yBas - 40, width: 492, height: 52, color: rgb(0.98, 0.96, 0.9) });
  ecrire("Billet personnel : il ne peut être scanné qu'une seule fois.", 72, yBas - 8, { taille: 10 });
  ecrire(`Questions : contact@laura-ca.com — billet en ligne : ${urlBillet(i.evenement.id, i.code)}`, 72, yBas - 26, { taille: 8, couleur: GRIS });

  page.drawLine({ start: { x: 60, y: 70 }, end: { x: 552, y: 70 }, thickness: 1, color: rgb(0.85, 0.85, 0.85) });
  ecrire("L'AURA — organisation à but non lucratif · Canada · Québec · Afrique", 60, 54, { taille: 8, couleur: GRIS });

  return pdf.save();
}
