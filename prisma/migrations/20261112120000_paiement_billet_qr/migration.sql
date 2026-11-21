-- CreateEnum
CREATE TYPE "StatutInscriptionPublique" AS ENUM ('EN_ATTENTE', 'PAYEE', 'ANNULEE');

-- AlterTable
ALTER TABLE "InscriptionPubliqueEvenement" ADD COLUMN     "annuleeLe" TIMESTAMP(3),
ADD COLUMN     "billetEnvoyeLe" TIMESTAMP(3),
ADD COLUMN     "code" TEXT NOT NULL,
ADD COLUMN     "montantTotal" DECIMAL(10,2) NOT NULL DEFAULT 0,
ADD COLUMN     "notePaiement" TEXT,
ADD COLUMN     "payeeLe" TIMESTAMP(3),
ADD COLUMN     "statut" "StatutInscriptionPublique" NOT NULL DEFAULT 'EN_ATTENTE',
ADD COLUMN     "utiliseeLe" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "InscriptionPubliqueEvenement_code_key" ON "InscriptionPubliqueEvenement"("code");

-- CreateIndex
CREATE INDEX "InscriptionPubliqueEvenement_evenementId_statut_idx" ON "InscriptionPubliqueEvenement"("evenementId", "statut");
