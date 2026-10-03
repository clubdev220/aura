"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigerAdmin } from "@/lib/autorisation";
import type { EtatFormulaire } from "@/lib/contenu";
import { supprimerFichier } from "@/lib/documents";
import { schemaMetaDocument } from "@/lib/schemas";
import { prisma } from "@/lib/prisma";

const schemaId = z.string().trim().min(1).max(50);

function revaliderDocuments() {
  revalidatePath("/membres/documents");
  revalidatePath("/membres/administration/documents");
}

export async function modifierDocumentAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  await exigerAdmin();
  const id = schemaId.safeParse(formData.get("id"));
  if (!id.success) return { erreur: "Document introuvable." };
  const resultat = schemaMetaDocument.safeParse({
    titre: formData.get("titre") ?? "",
    categorie: formData.get("categorie") ?? "",
    description: formData.get("description") ?? "",
    visibilite: formData.get("visibilite"),
  });
  if (!resultat.success) return { erreur: resultat.error.issues[0].message };
  const d = resultat.data;

  const { count } = await prisma.document.updateMany({
    where: { id: id.data },
    data: { titre: d.titre, categorie: d.categorie || null, description: d.description || null, visibilite: d.visibilite },
  });
  if (count === 0) return { erreur: "Document introuvable." };

  revaliderDocuments();
  redirect("/membres/administration/documents?message=document-modifie");
}

export async function supprimerDocumentAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  await exigerAdmin();
  const id = schemaId.safeParse(formData.get("id"));
  if (!id.success) return { erreur: "Document introuvable." };

  const document = await prisma.document.findUnique({ where: { id: id.data }, select: { id: true, cheminFichier: true } });
  if (!document) return { erreur: "Document introuvable (déjà supprimé ?)." };

  await prisma.document.delete({ where: { id: document.id } });
  await supprimerFichier(document.cheminFichier);

  revaliderDocuments();
  redirect("/membres/administration/documents?message=document-supprime");
}
