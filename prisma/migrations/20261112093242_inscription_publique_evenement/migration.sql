-- AlterTable
ALTER TABLE "Evenement" ADD COLUMN     "capacite" INTEGER,
ADD COLUMN     "dateLimiteInscription" TIMESTAMP(3),
ADD COLUMN     "inscriptionPublique" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "FormuleEvenement" (
    "id" TEXT NOT NULL,
    "evenementId" TEXT NOT NULL,
    "libelle" TEXT NOT NULL,
    "prix" DECIMAL(10,2) NOT NULL,
    "ordre" INTEGER NOT NULL DEFAULT 0,
    "actif" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "FormuleEvenement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InscriptionPubliqueEvenement" (
    "id" TEXT NOT NULL,
    "evenementId" TEXT NOT NULL,
    "prenom" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "courriel" TEXT NOT NULL,
    "telephone" TEXT,
    "message" TEXT,
    "consentementDonnees" BOOLEAN NOT NULL DEFAULT false,
    "ip" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InscriptionPubliqueEvenement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LigneInscriptionPublique" (
    "id" TEXT NOT NULL,
    "inscriptionId" TEXT NOT NULL,
    "formuleId" TEXT NOT NULL,
    "quantite" INTEGER NOT NULL,
    "prixUnitaire" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "LigneInscriptionPublique_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FormuleEvenement_evenementId_ordre_idx" ON "FormuleEvenement"("evenementId", "ordre");

-- CreateIndex
CREATE UNIQUE INDEX "FormuleEvenement_evenementId_libelle_key" ON "FormuleEvenement"("evenementId", "libelle");

-- CreateIndex
CREATE INDEX "InscriptionPubliqueEvenement_evenementId_createdAt_idx" ON "InscriptionPubliqueEvenement"("evenementId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "InscriptionPubliqueEvenement_evenementId_courriel_key" ON "InscriptionPubliqueEvenement"("evenementId", "courriel");

-- CreateIndex
CREATE INDEX "LigneInscriptionPublique_inscriptionId_idx" ON "LigneInscriptionPublique"("inscriptionId");

-- CreateIndex
CREATE INDEX "LigneInscriptionPublique_formuleId_idx" ON "LigneInscriptionPublique"("formuleId");

-- AddForeignKey
ALTER TABLE "FormuleEvenement" ADD CONSTRAINT "FormuleEvenement_evenementId_fkey" FOREIGN KEY ("evenementId") REFERENCES "Evenement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InscriptionPubliqueEvenement" ADD CONSTRAINT "InscriptionPubliqueEvenement_evenementId_fkey" FOREIGN KEY ("evenementId") REFERENCES "Evenement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LigneInscriptionPublique" ADD CONSTRAINT "LigneInscriptionPublique_inscriptionId_fkey" FOREIGN KEY ("inscriptionId") REFERENCES "InscriptionPubliqueEvenement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LigneInscriptionPublique" ADD CONSTRAINT "LigneInscriptionPublique_formuleId_fkey" FOREIGN KEY ("formuleId") REFERENCES "FormuleEvenement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
