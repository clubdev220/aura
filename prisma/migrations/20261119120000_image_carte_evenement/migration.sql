-- Photo d'ambiance affichée dans les cartes et sur la page de l'événement.
-- L'affiche officielle reste dans la colonne « image » (en-tête de la liste).
ALTER TABLE "Evenement" ADD COLUMN "imageCarte" TEXT;
