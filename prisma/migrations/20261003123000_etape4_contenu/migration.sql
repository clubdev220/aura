-- CreateEnum
CREATE TYPE "StatutPublication" AS ENUM ('BROUILLON', 'PUBLIE');

-- AlterTable
ALTER TABLE "Article" ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "resume" TEXT,
ADD COLUMN     "slug" TEXT,
ADD COLUMN     "statut" "StatutPublication" NOT NULL DEFAULT 'PUBLIE',
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "Document" ADD COLUMN     "description" TEXT,
ADD COLUMN     "nomOriginal" TEXT,
ADD COLUMN     "taille" INTEGER,
ADD COLUMN     "typeMime" TEXT;

-- AlterTable
ALTER TABLE "Evenement" ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE UNIQUE INDEX "Article_slug_key" ON "Article"("slug");

-- CreateIndex
CREATE INDEX "RoleCA_membreId_idx" ON "RoleCA"("membreId");

