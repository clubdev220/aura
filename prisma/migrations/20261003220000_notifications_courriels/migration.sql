-- AlterTable
ALTER TABLE "Cotisation" ADD COLUMN     "avisRetardEnvoyeLe" TIMESTAMP(3),
ADD COLUMN     "rappelEnvoyeLe" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "InscriptionEvenement" ADD COLUMN     "rappelEnvoyeLe" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Membre" ADD COLUMN     "notifActualites" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "notifDocuments" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "notifEvenements" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "CourrielEnvoye" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "destinataire" TEXT NOT NULL,
    "sujet" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "statut" TEXT NOT NULL,
    "erreur" TEXT,

    CONSTRAINT "CourrielEnvoye_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CourrielEnvoye_createdAt_idx" ON "CourrielEnvoye"("createdAt");

