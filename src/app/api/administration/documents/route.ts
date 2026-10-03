// Téléversement d'un document interne (administrateurs seulement).
// Route handler plutôt que server action : les server actions sont limitées à 1 Mo par défaut.

import { revalidatePath } from "next/cache";
import type { NextRequest } from "next/server";
import { sessionAvec } from "@/lib/autorisation";
import { journaliser } from "@/lib/journal";
import { TAILLE_MAX_DOCUMENT, enregistrerFichier, supprimerFichier, validerFichier } from "@/lib/documents";
import { prisma } from "@/lib/prisma";
import { verifierLimite } from "@/lib/rate-limit";
import { schemaMetaDocument } from "@/lib/schemas";
import { notifierAnnonce } from "@/lib/notifications";

const MARGE_MULTIPART = 64 * 1024;

function reponse(request: NextRequest, statut: number, corps: { erreur?: string; succes?: string }) {
  // Sans JavaScript, le formulaire est envoyé nativement : on redirige vers la page d'administration.
  const veutJson = request.headers.get("accept")?.includes("application/json");
  if (!veutJson) {
    const url = new URL("/membres/administration/documents", request.url);
    if (corps.succes) url.searchParams.set("message", "document-televerse");
    else url.searchParams.set("erreur", "televersement");
    return Response.redirect(url, 303);
  }
  return Response.json(corps, { status: statut, headers: { "Cache-Control": "no-store" } });
}

/** Refuse les requêtes provenant d'un autre site (protection CSRF en plus du cookie SameSite=Lax). */
function origineValide(request: NextRequest): boolean {
  const origine = request.headers.get("origin");
  if (!origine) return false;
  const hote = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origine).host === hote;
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  if (!origineValide(request)) {
    return Response.json({ erreur: "Origine de la requête refusée." }, { status: 403 });
  }

  const session = await sessionAvec("documents.gerer");
  if (!session) return Response.json({ erreur: "Vous n'avez pas les droits nécessaires pour téléverser des documents." }, { status: 403 });

  if (!verifierLimite(`televersement:${session.user.id}`, 30, 10 * 60 * 1000).autorise) {
    return reponse(request, 429, { erreur: "Trop de téléversements, réessayez dans quelques minutes." });
  }

  const longueur = Number(request.headers.get("content-length"));
  if (!longueur) return reponse(request, 411, { erreur: "Taille de la requête inconnue." });
  if (longueur > TAILLE_MAX_DOCUMENT + MARGE_MULTIPART) {
    return reponse(request, 413, { erreur: "Le fichier dépasse la taille maximale de 10 Mo." });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return reponse(request, 400, { erreur: "Formulaire invalide." });
  }

  const fichier = formData.get("fichier");
  if (!(fichier instanceof File) || fichier.size === 0) {
    return reponse(request, 400, { erreur: "Veuillez choisir un fichier." });
  }

  const meta = schemaMetaDocument.safeParse({
    titre: String(formData.get("titre") ?? "").trim() || fichier.name.replace(/\.[^.]*$/, ""),
    categorie: formData.get("categorie") ?? "",
    description: formData.get("description") ?? "",
    visibilite: formData.get("visibilite") ?? "MEMBRES",
  });
  if (!meta.success) return reponse(request, 400, { erreur: meta.error.issues[0].message });

  const contenu = Buffer.from(await fichier.arrayBuffer());
  const validation = validerFichier(fichier.name, contenu);
  if (!validation.ok) return reponse(request, 400, { erreur: validation.erreur });

  const nomStocke = await enregistrerFichier(contenu, validation.extension);
  try {
    const document = await prisma.document.create({
      data: {
        titre: meta.data.titre,
        categorie: meta.data.categorie || null,
        description: meta.data.description || null,
        visibilite: meta.data.visibilite,
        cheminFichier: nomStocke,
        nomOriginal: (fichier.name.split(/[\/]/).pop() ?? "").slice(0, 255) || null,
        typeMime: validation.mime,
        taille: contenu.length,
        uploadedById: session.user.id,
      },
    });
    if (formData.get("notifier") === "oui" && document.visibilite === "MEMBRES") {
      notifierAnnonce("documents", {
        titre: document.titre,
        resume: document.description || "Un nouveau document est disponible dans l'espace membres.",
        chemin: "/membres/documents",
      });
    }
    await journaliser(session, "document.televerse", { type: "document", id: document.id, libelle: document.titre }, { visibilite: document.visibilite });
  } catch (e) {
    await supprimerFichier(nomStocke);
    throw e;
  }

  revalidatePath("/membres/documents");
  revalidatePath("/membres/administration/documents");
  return reponse(request, 201, { succes: "Le document a été téléversé." });
}
