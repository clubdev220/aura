-- CreateEnum
CREATE TYPE "ModePaiement" AS ENUM ('INTERAC', 'VIREMENT', 'COMPTANT', 'CHEQUE', 'AUTRE');

-- AlterTable
ALTER TABLE "Cotisation" ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "echeance" TIMESTAMP(3),
ADD COLUMN     "modePaiement" "ModePaiement",
ADD COLUMN     "note" TEXT,
ADD COLUMN     "numeroRecu" TEXT,
ADD COLUMN     "reference" TEXT,
ADD COLUMN     "valideeLe" TIMESTAMP(3),
ADD COLUMN     "valideeParId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Cotisation_numeroRecu_key" ON "Cotisation"("numeroRecu");

-- CreateIndex
CREATE INDEX "Cotisation_annee_statut_idx" ON "Cotisation"("annee", "statut");

-- AddForeignKey
ALTER TABLE "Cotisation" ADD CONSTRAINT "Cotisation_valideeParId_fkey" FOREIGN KEY ("valideeParId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

