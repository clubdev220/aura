"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function requireAdmin() {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    throw new Error("Accès réservé aux administrateurs.");
  }
}

export async function creerMembreAction(formData: FormData) {
  await requireAdmin();

  const email = String(formData.get("email") ?? "").trim();
  const prenom = String(formData.get("prenom") ?? "").trim();
  const nom = String(formData.get("nom") ?? "").trim();
  const categorie = String(formData.get("categorie") ?? "ACTIF") as "FONDATEUR" | "ACTIF";
  const motDePasseTemp = String(formData.get("motDePasse") ?? "");

  if (!email || !prenom || !nom || motDePasseTemp.length < 8) {
    throw new Error("Champs invalides : courriel, prénom, nom requis, mot de passe d'au moins 8 caractères.");
  }

  const passwordHash = await bcrypt.hash(motDePasseTemp, 12);

  await prisma.user.create({
    data: {
      email,
      passwordHash,
      role: "MEMBRE",
      membre: {
        create: { prenom, nom, categorie },
      },
    },
  });

  revalidatePath("/membres/administration");
  revalidatePath("/membres/annuaire");
}

export async function changerStatutMembreAction(membreId: string, statut: "ACTIF" | "INACTIF") {
  await requireAdmin();
  await prisma.membre.update({ where: { id: membreId }, data: { statut } });
  revalidatePath("/membres/administration");
  revalidatePath("/membres/annuaire");
}
