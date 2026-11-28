import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { analyserDateHeure } from "../src/lib/dates";

const prisma = new PrismaClient();

const TITRE = "Réveillon 2026 de L'AURA";

function dateOuErreur(valeur: string): Date {
  const date = analyserDateHeure(valeur);
  if (!date) throw new Error(`Date invalide : ${valeur}`);
  return date;
}

const dateDebut = dateOuErreur("2026-12-31T21:00");
const dateFin = dateOuErreur("2027-01-01T03:00");
const dateLimiteInscription = dateOuErreur("2026-12-20T23:59");

const description = `L'AURA vous invite à son grand réveillon pour célébrer la fin de l'année et accueillir 2027 dans une ambiance chaleureuse et conviviale.

Une soirée de rencontre, de musique et de partage, ouverte à toutes et à tous : membres, familles et amis. Que vous veniez en solo, en couple, en famille ou entre amis, il y a une place pour vous.

Réservez votre place avant le 20 décembre 2026 : nous avons hâte de célébrer avec vous.`;

const formules = [
  { libelle: "Forfait solo", prix: 60, placesParFormule: 1 },
  { libelle: "Forfait couple", prix: 100, placesParFormule: 2 },
  { libelle: "Tarif jeunesse (12 à 16 ans)", prix: 30, placesParFormule: 1 },
  { libelle: "Enfant (0 à 11 ans)", prix: 0, placesParFormule: 1 },
];

async function main() {
  const existant = await prisma.evenement.findFirst({
    where: { titre: TITRE },
    select: { id: true },
  });

  const donnees = {
    titre: TITRE,
    description,
    dateDebut,
    dateFin,
    lieu: "Montréal",
    image: "/images/evenements/reveillon-2026-poster.jpg",
    imageCarte: "/images/evenements/reveillon-2026-table.jpg",
    anneePlan: null,
    visibilite: "PUBLIC" as const,
    modeInscription: "MEMBRES_ET_PUBLIC" as const,
    inscriptionPublique: true,
    capacite: null,
    dateLimiteInscription,
  };

  let evenementId: string;
  if (existant) {
    await prisma.evenement.update({ where: { id: existant.id }, data: donnees });
    evenementId = existant.id;
    console.log(`Événement mis à jour : ${TITRE}`);
  } else {
    const evenement = await prisma.evenement.create({ data: donnees });
    evenementId = evenement.id;
    console.log(`Événement créé : ${TITRE}`);
  }

  for (const [ordre, formule] of formules.entries()) {
    await prisma.formuleEvenement.upsert({
      where: { evenementId_libelle: { evenementId, libelle: formule.libelle } },
      create: { evenementId, ...formule, ordre, actif: true },
      update: { ...formule, ordre, actif: true },
    });
  }

  console.log("Formules :", formules.map((f) => `${f.libelle} — ${f.prix} $`).join(" · "));
  console.log(`Page publique : /evenements/${evenementId}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
