"use server";

import { AuthError } from "next-auth";
import { z } from "zod";
import { signIn } from "@/lib/auth";
import { cheminInterneSur } from "@/lib/redirection";

const connexionSchema = z.object({
  email: z.string().trim().min(1, "Le courriel est requis.").max(254).pipe(z.email("Courriel invalide.")),
  password: z.string().min(1, "Le mot de passe est requis.").max(200, "Mot de passe trop long."),
  callbackUrl: z.unknown(),
});

export async function connexionAction(
  _prevState: { erreur?: string } | undefined,
  formData: FormData,
) {
  const resultat = connexionSchema.safeParse({
    email: formData.get("email") ?? "",
    password: formData.get("password") ?? "",
    callbackUrl: formData.get("callbackUrl"),
  });
  if (!resultat.success) {
    return { erreur: resultat.error.issues[0]?.message ?? "Courriel ou mot de passe invalide." };
  }

  const { email, password } = resultat.data;
  // Seuls les chemins internes sont acceptés (pas d'URL absolue ni de « //domaine »).
  const callbackUrl = cheminInterneSur(resultat.data.callbackUrl);

  try {
    await signIn("credentials", { email, password, redirectTo: callbackUrl });
  } catch (error) {
    if (error instanceof AuthError) {
      const code = "code" in error ? error.code : undefined;
      if (code === "trop_de_tentatives") {
        return {
          erreur: "Trop de tentatives de connexion. Veuillez patienter 15 minutes avant de réessayer.",
        };
      }
      if (code === "compte_desactive") {
        return { erreur: "Ce compte est désactivé. Contactez un administrateur de L'AURA." };
      }
      return { erreur: "Courriel ou mot de passe invalide." };
    }
    throw error;
  }
}
