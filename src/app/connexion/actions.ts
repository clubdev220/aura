"use server";

import { signIn } from "@/lib/auth";
import { AuthError } from "next-auth";

export async function connexionAction(
  _prevState: { erreur?: string } | undefined,
  formData: FormData,
) {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const callbackUrl = String(formData.get("callbackUrl") ?? "/membres");

  try {
    await signIn("credentials", { email, password, redirectTo: callbackUrl });
  } catch (error) {
    if (error instanceof AuthError) {
      return { erreur: "Courriel ou mot de passe invalide." };
    }
    throw error;
  }
}
