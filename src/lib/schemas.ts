// Schémas zod partagés entre server actions et route handlers.

import { z } from "zod";

export const schemaMetaDocument = z.object({
  titre: z.string().trim().min(2, "Le titre doit contenir au moins 2 caractères.").max(200, "Titre trop long (200 caractères max)."),
  categorie: z.string().trim().max(80, "Catégorie trop longue (80 caractères max)."),
  description: z.string().trim().max(1000, "Description trop longue (1000 caractères max)."),
  visibilite: z.enum(["MEMBRES", "ADMIN"], { error: "Visibilité invalide." }),
});
