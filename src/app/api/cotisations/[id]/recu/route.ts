// Reçu PDF d'une cotisation payée : pour le membre concerné ou pour la trésorerie.

import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { CATEGORIES_COTISATION, NUMERO_ENTREPRISE } from "@/lib/adhesion";
import { sessionMembre } from "@/lib/autorisation";
import { formaterMontant, LIBELLES_MODE_PAIEMENT } from "@/lib/cotisations";
import { formaterDate } from "@/lib/dates";
import { aPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

const NAVY = rgb(0x14 / 255, 0x21 / 255, 0x3d / 255);
const OR = rgb(0xf4 / 255, 0xb4 / 255, 0x00 / 255);
const GRIS = rgb(0.4, 0.4, 0.4);

function refus(statut: number, message: string) {
  return new Response(message, { status: statut, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store" } });
}

/** Les polices standard du PDF n'encodent que le jeu WinAnsi : on remplace les rares caractères hors jeu. */
function winAnsi(texte: string): string {
  return texte.replace(/[  ]/g, " ").replace(/[^\x20-\x7e\xa0-\xff‘’“”–—…€Œœ]/g, "?");
}

export async function GET(_request: Request, ctx: RouteContext<"/api/cotisations/[id]/recu">) {
  const session = await sessionMembre();
  if (!session) return refus(401, "Connexion requise.");
  const { id } = await ctx.params;
  if (!/^[a-z0-9]{10,40}$/i.test(id)) return refus(404, "Reçu introuvable.");

  const c = await prisma.cotisation.findUnique({
    where: { id },
    include: { membre: { select: { userId: true, prenom: true, nom: true, organisation: true, categorieCotisation: true, ville: true, pays: true } } },
  });
  // Même réponse si la cotisation n'existe pas ou appartient à quelqu'un d'autre.
  const autorise = c && (c.membre.userId === session.user.id || aPermission(session.user.role, "cotisations.gerer"));
  if (!c || !autorise) return refus(404, "Reçu introuvable.");
  if (c.statut !== "PAYEE" || !c.numeroRecu) return refus(409, "Ce reçu n'est disponible qu'une fois la cotisation payée.");

  const pdf = await PDFDocument.create();
  pdf.setTitle(`Reçu ${c.numeroRecu} — L'AURA`);
  pdf.setAuthor("L'AURA — Transition Partenariale");
  const page = pdf.addPage([612, 792]); // format Lettre
  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const gras = await pdf.embedFont(StandardFonts.HelveticaBold);
  const ecrire = (t: string, x: number, y: number, o: { taille?: number; police?: typeof normal; couleur?: ReturnType<typeof rgb> } = {}) =>
    page.drawText(winAnsi(t), { x, y, size: o.taille ?? 11, font: o.police ?? normal, color: o.couleur ?? rgb(0.1, 0.1, 0.1) });

  // En-tête
  page.drawRectangle({ x: 0, y: 692, width: 612, height: 100, color: NAVY });
  page.drawRectangle({ x: 0, y: 688, width: 612, height: 4, color: OR });
  try {
    const logo = await pdf.embedPng(await readFile(path.join(process.cwd(), "public", "logo-aura-embleme.png")));
    page.drawCircle({ x: 92, y: 742, size: 34, color: rgb(1, 1, 1) });
    page.drawImage(logo, { x: 69, y: 719, width: 46, height: 46 }); // diagonale < diamètre du cercle
  } catch {
    // Logo introuvable : le reçu reste valable sans lui.
  }
  ecrire("L'AURA", 140, 750, { taille: 22, police: gras, couleur: rgb(1, 1, 1) });
  ecrire("Transition Partenariale · L'excellence au service du codéveloppement", 140, 730, { taille: 10, couleur: rgb(1, 1, 1) });
  ecrire("Canada · Québec · Afrique", 140, 715, { taille: 10, couleur: OR });

  // Titre
  ecrire("REÇU DE COTISATION ANNUELLE", 60, 640, { taille: 18, police: gras, couleur: NAVY });
  ecrire(`N° ${c.numeroRecu}`, 60, 618, { taille: 12, police: gras });
  ecrire(`Émis le ${formaterDate(c.valideeLe ?? c.datePaiement ?? new Date())}`, 400, 618, { taille: 11, couleur: GRIS });
  page.drawLine({ start: { x: 60, y: 605 }, end: { x: 552, y: 605 }, thickness: 1, color: rgb(0.85, 0.85, 0.85) });

  // Détails
  const lignes: [string, string][] = [
    ["Reçu de", `${c.membre.prenom} ${c.membre.nom}`],
    ...(c.membre.organisation ? ([["Organisation", c.membre.organisation]] as [string, string][]) : []),
    ...(c.membre.ville ? ([["Lieu", [c.membre.ville, c.membre.pays].filter(Boolean).join(", ")]] as [string, string][]) : []),
    ["Objet", `Cotisation annuelle ${c.annee}`],
    ...(c.membre.categorieCotisation ? ([["Catégorie", CATEGORIES_COTISATION[c.membre.categorieCotisation].libelle]] as [string, string][]) : []),
    ["Mode de paiement", c.modePaiement ? LIBELLES_MODE_PAIEMENT[c.modePaiement] : "—"],
    ["Date du paiement", c.datePaiement ? formaterDate(c.datePaiement) : "—"],
    ...(c.reference ? ([["Référence", c.reference]] as [string, string][]) : []),
  ];
  let y = 575;
  for (const [libelle, valeur] of lignes) {
    ecrire(libelle, 60, y, { taille: 11, couleur: GRIS });
    ecrire(valeur, 220, y, { taille: 11, police: gras });
    y -= 24;
  }

  // Montant
  y -= 10;
  page.drawRectangle({ x: 60, y: y - 22, width: 492, height: 46, color: rgb(0.96, 0.96, 0.95), borderColor: NAVY, borderWidth: 1 });
  ecrire("MONTANT REÇU", 76, y - 5, { taille: 11, police: gras, couleur: NAVY });
  ecrire(formaterMontant(c.montant), 400, y - 7, { taille: 18, police: gras, couleur: NAVY });

  // Mentions
  y -= 70;
  ecrire("La Trésorerie de L'AURA confirme avoir reçu ce paiement. Merci pour votre engagement.", 60, y, { taille: 10 });
  ecrire("Ce reçu atteste du paiement de la cotisation. Il ne constitue pas un reçu officiel de don aux fins de l'impôt.", 60, y - 16, { taille: 9, couleur: GRIS });

  page.drawLine({ start: { x: 60, y: 70 }, end: { x: 552, y: 70 }, thickness: 1, color: rgb(0.85, 0.85, 0.85) });
  ecrire(`L'AURA — organisation à but non lucratif (Loi canadienne sur les organisations à but non lucratif) · N° d'entreprise ${NUMERO_ENTREPRISE}`, 60, 54, { taille: 8, couleur: GRIS });
  ecrire("Québec, Canada", 60, 42, { taille: 8, couleur: GRIS });

  const octets = await pdf.save();
  return new Response(new Uint8Array(octets), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="recu-${c.numeroRecu}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
