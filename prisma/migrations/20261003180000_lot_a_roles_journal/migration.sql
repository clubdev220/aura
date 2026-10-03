-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "Role" ADD VALUE 'SECRETARIAT';
ALTER TYPE "Role" ADD VALUE 'TRESORIER';
ALTER TYPE "Role" ADD VALUE 'COMMUNICATION';

-- CreateTable
CREATE TABLE "JournalAction" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "auteurId" TEXT,
    "auteurNom" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "cibleType" TEXT,
    "cibleId" TEXT,
    "cibleLibelle" TEXT,
    "details" JSONB,

    CONSTRAINT "JournalAction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "JournalAction_createdAt_idx" ON "JournalAction"("createdAt");

-- CreateIndex
CREATE INDEX "JournalAction_action_idx" ON "JournalAction"("action");

-- AddForeignKey
ALTER TABLE "JournalAction" ADD CONSTRAINT "JournalAction_auteurId_fkey" FOREIGN KEY ("auteurId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

