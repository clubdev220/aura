-- CreateEnum
CREATE TYPE "CategorieCotisation" AS ENUM ('INDIVIDUEL', 'ENTREPRENEUR', 'PARTENAIRE');

-- CreateEnum
CREATE TYPE "StatutDemande" AS ENUM ('EN_ATTENTE', 'ACCEPTEE', 'REFUSEE');

-- AlterEnum
ALTER TYPE "StatutMembre" ADD VALUE 'SUSPENDU';

-- AlterTable
ALTER TABLE "Membre" ADD COLUMN     "categorieCotisation" "CategorieCotisation",
ADD COLUMN     "organisation" TEXT,
ADD COLUMN     "pays" TEXT,
ADD COLUMN     "ville" TEXT;

-- CreateTable
CREATE TABLE "DemandeAdhesion" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "statut" "StatutDemande" NOT NULL DEFAULT 'EN_ATTENTE',
    "prenom" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "courriel" TEXT NOT NULL,
    "telephone" TEXT,
    "ville" TEXT NOT NULL,
    "pays" TEXT NOT NULL,
    "categorieCotisation" "CategorieCotisation" NOT NULL,
    "organisation" TEXT,
    "motivation" TEXT NOT NULL,
    "signatureNom" TEXT NOT NULL,
    "versionConvention" TEXT NOT NULL,
    "versionCharte" TEXT NOT NULL,
    "consentementDonnees" BOOLEAN NOT NULL,
    "ip" TEXT,
    "compteExistant" BOOLEAN NOT NULL DEFAULT false,
    "traiteeLe" TIMESTAMP(3),
    "traiteeParId" TEXT,
    "motifRefus" TEXT,
    "membreId" TEXT,

    CONSTRAINT "DemandeAdhesion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Parametre" (
    "cle" TEXT NOT NULL,
    "valeur" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Parametre_pkey" PRIMARY KEY ("cle")
);

-- CreateIndex
CREATE UNIQUE INDEX "DemandeAdhesion_membreId_key" ON "DemandeAdhesion"("membreId");

-- CreateIndex
CREATE INDEX "DemandeAdhesion_statut_createdAt_idx" ON "DemandeAdhesion"("statut", "createdAt");

-- CreateIndex
CREATE INDEX "DemandeAdhesion_courriel_idx" ON "DemandeAdhesion"("courriel");

-- AddForeignKey
ALTER TABLE "DemandeAdhesion" ADD CONSTRAINT "DemandeAdhesion_traiteeParId_fkey" FOREIGN KEY ("traiteeParId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DemandeAdhesion" ADD CONSTRAINT "DemandeAdhesion_membreId_fkey" FOREIGN KEY ("membreId") REFERENCES "Membre"("id") ON DELETE SET NULL ON UPDATE CASCADE;

