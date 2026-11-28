-- CreateEnum
CREATE TYPE "ModeInscription" AS ENUM ('AUCUNE', 'MEMBRES', 'MEMBRES_ET_PUBLIC', 'PUBLIC');

-- CreateEnum
CREATE TYPE "TarifInscription" AS ENUM ('PUBLIC', 'MEMBRE', 'CONSEIL');

-- AlterTable
ALTER TABLE "Evenement" ADD COLUMN     "modeInscription" "ModeInscription" NOT NULL DEFAULT 'MEMBRES';

-- AlterTable
ALTER TABLE "FormuleEvenement" ADD COLUMN     "prixMembre" DECIMAL(10,2);

-- AlterTable
ALTER TABLE "InscriptionPubliqueEvenement" ADD COLUMN     "membreId" TEXT,
ADD COLUMN     "saisieManuelle" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "tarif" "TarifInscription" NOT NULL DEFAULT 'PUBLIC';

-- CreateIndex
CREATE INDEX "InscriptionPubliqueEvenement_membreId_idx" ON "InscriptionPubliqueEvenement"("membreId");

-- AddForeignKey
ALTER TABLE "InscriptionPubliqueEvenement" ADD CONSTRAINT "InscriptionPubliqueEvenement_membreId_fkey" FOREIGN KEY ("membreId") REFERENCES "Membre"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Reprise des événements existants : les inscriptions publiques ouvertes deviennent « Membres et grand public ».
UPDATE "Evenement" SET "modeInscription" = CASE WHEN "inscriptionPublique" THEN 'MEMBRES_ET_PUBLIC'::"ModeInscription" ELSE 'MEMBRES'::"ModeInscription" END;
