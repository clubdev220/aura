"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function requireAdmin() {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    throw new Error("Accès réservé aux administrateurs.");
  }
}

export async function enregistrerCotisationAction(formData: FormData) {
  await requireAdmin();

  const membreId = String(formData.get("membreId") ?? "");
  const annee = Number(formData.get("annee"));
  const montant = String(formData.get("montant") ?? "0");
  const statut = String(formData.get("statut") ?? "EN_ATTENTE") as
    | "PAYEE"
    | "EN_ATTENTE"
    | "EN_RETARD";

  if (!membreId || !annee) {
    throw new Error("Membre et année requis.");
  }

  await prisma.cotisation.upsert({
    where: { membreId_annee: { membreId, annee } },
    create: {
      membreId,
      annee,
      montant,
      statut,
      datePaiement: statut === "PAYEE" ? new Date() : null,
    },
    update: {
      montant,
      statut,
      datePaiement: statut === "PAYEE" ? new Date() : null,
    },
  });

  revalidatePath("/membres/administration/cotisations");
  revalidatePath("/membres");
}
