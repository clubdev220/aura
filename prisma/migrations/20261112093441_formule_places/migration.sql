-- AlterTable
ALTER TABLE "FormuleEvenement" ADD COLUMN     "placesParFormule" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "LigneInscriptionPublique" ADD COLUMN     "personnes" INTEGER NOT NULL DEFAULT 1;
