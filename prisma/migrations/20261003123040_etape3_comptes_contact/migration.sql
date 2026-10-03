-- AlterTable
ALTER TABLE "User" ADD COLUMN     "doitChangerMotDePasse" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "motDePasseModifieLe" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "JetonReinitialisation" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "hashJeton" TEXT NOT NULL,
    "expireLe" TIMESTAMP(3) NOT NULL,
    "utiliseLe" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JetonReinitialisation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MessageContact" (
    "id" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "courriel" TEXT NOT NULL,
    "sujet" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "ip" TEXT,
    "courrielEnvoye" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MessageContact_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "JetonReinitialisation_hashJeton_key" ON "JetonReinitialisation"("hashJeton");

-- CreateIndex
CREATE INDEX "JetonReinitialisation_userId_idx" ON "JetonReinitialisation"("userId");

-- CreateIndex
CREATE INDEX "MessageContact_createdAt_idx" ON "MessageContact"("createdAt");

-- AddForeignKey
ALTER TABLE "JetonReinitialisation" ADD CONSTRAINT "JetonReinitialisation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
