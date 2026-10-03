-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PosteCA" ADD VALUE 'PRESIDENT_COORDINATEUR';
ALTER TYPE "PosteCA" ADD VALUE 'CHARGE_AFFAIRES_ADMINISTRATIVES';
ALTER TYPE "PosteCA" ADD VALUE 'DIRECTEUR_PARTENARIATS';
ALTER TYPE "PosteCA" ADD VALUE 'DIRECTEUR_COMMUNICATIONS';
ALTER TYPE "PosteCA" ADD VALUE 'CONSEILLER_NUMERIQUE';
ALTER TYPE "PosteCA" ADD VALUE 'DIRECTEUR_AFFAIRES_VISUELLES';
ALTER TYPE "PosteCA" ADD VALUE 'DIRECTEUR_AUDIOVISUEL';

-- AlterTable
ALTER TABLE "Membre" ADD COLUMN     "annuaireCourriel" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "annuaireProfil" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "annuaireTelephone" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "conseilNomPublic" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "InscriptionEvenement" (
    "id" TEXT NOT NULL,
    "evenementId" TEXT NOT NULL,
    "membreId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InscriptionEvenement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "InscriptionEvenement_membreId_idx" ON "InscriptionEvenement"("membreId");

-- CreateIndex
CREATE UNIQUE INDEX "InscriptionEvenement_evenementId_membreId_key" ON "InscriptionEvenement"("evenementId", "membreId");

-- AddForeignKey
ALTER TABLE "InscriptionEvenement" ADD CONSTRAINT "InscriptionEvenement_evenementId_fkey" FOREIGN KEY ("evenementId") REFERENCES "Evenement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InscriptionEvenement" ADD CONSTRAINT "InscriptionEvenement_membreId_fkey" FOREIGN KEY ("membreId") REFERENCES "Membre"("id") ON DELETE CASCADE ON UPDATE CASCADE;

