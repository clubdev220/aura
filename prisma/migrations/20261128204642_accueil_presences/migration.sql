-- AlterTable
ALTER TABLE "InscriptionPubliqueEvenement" ADD COLUMN     "placesHorsFormule" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "rappelEnvoyeLe" TIMESTAMP(3),
ADD COLUMN     "valideeParId" TEXT;

-- AddForeignKey
ALTER TABLE "InscriptionPubliqueEvenement" ADD CONSTRAINT "InscriptionPubliqueEvenement_valideeParId_fkey" FOREIGN KEY ("valideeParId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Reprise des participations « Je participe » : chacune devient un billet gratuit (1 place, payé),
-- avec un code unique, pour pouvoir être scannée à l'entrée. L'ancienne table reste pour l'historique.
INSERT INTO "InscriptionPubliqueEvenement" (
  "id", "evenementId", "prenom", "nom", "courriel", "telephone", "consentementDonnees", "createdAt",
  "code", "statut", "montantTotal", "payeeLe", "membreId", "tarif", "placesHorsFormule", "rappelEnvoyeLe"
)
SELECT
  'mig' || substr(md5(ie."id"), 1, 22),
  ie."evenementId",
  m."prenom",
  m."nom",
  lower(u."email"),
  m."telephone",
  true,
  ie."createdAt",
  upper(substr(md5(ie."id" || 'a'), 1, 4) || '-' || substr(md5(ie."id" || 'b'), 1, 4)),
  'PAYEE',
  0,
  ie."createdAt",
  m."id",
  CASE WHEN EXISTS (
    SELECT 1 FROM "RoleCA" r
    WHERE r."membreId" = m."id" AND r."mandatDebut" <= now() AND (r."mandatFin" IS NULL OR r."mandatFin" >= now())
  ) THEN 'CONSEIL'::"TarifInscription" ELSE 'MEMBRE'::"TarifInscription" END,
  1,
  ie."rappelEnvoyeLe"
FROM "InscriptionEvenement" ie
JOIN "Membre" m ON m."id" = ie."membreId"
JOIN "User" u ON u."id" = m."userId"
ON CONFLICT DO NOTHING;

DELETE FROM "InscriptionEvenement";
