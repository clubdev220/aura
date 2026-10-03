"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth, signOut } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { reinitialiserLimite, verifierLimite } from "@/lib/rate-limit";
import { delaiEnMinutes } from "@/lib/requete";
import {
  hacherMotDePasse,
  premiereErreur,
  schemaChoixMotDePasse,
  verifierMotDePasse,
} from "@/lib/mot-de-passe";
import { notifierMotDePasseModifie } from "@/lib/notifications";

export type EtatFormulaire = { erreur?: string; succes?: string } | undefined;
export type EtatProfil =
  | { erreur?: string; succes?: string; valeurs?: { prenom: string; nom: string; telephone: string } }
  | undefined;

const QUINZE_MINUTES = 15 * 60 * 1000;

async function utilisateurConnecte() {
  const session = await auth();
  if (!session?.user?.id) redirect("/connexion?callbackUrl=/membres/compte");
  return session.user.id;
}

export async function changerMotDePasseAction(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const userId = await utilisateurConnecte();

  const cleLimite = `mot-de-passe:changement:${userId}`;
  const limite = verifierLimite(cleLimite, 5, QUINZE_MINUTES);
  if (!limite.autorise) {
    return {
      erreur: `Trop de tentatives. Réessayez dans ${delaiEnMinutes(limite.reessayerDansMs)} minute(s).`,
    };
  }

  const ancien = String(formData.get("ancien") ?? "");
  const resultat = schemaChoixMotDePasse.safeParse({
    nouveau: String(formData.get("nouveau") ?? ""),
    confirmation: String(formData.get("confirmation") ?? ""),
  });
  if (!ancien) return { erreur: "Saisissez votre mot de passe actuel." };
  if (!resultat.success) return { erreur: premiereErreur(resultat.error) };
  const { nouveau } = resultat.data;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true, doitChangerMotDePasse: true, email: true, membre: { select: { prenom: true } } },
  });
  if (!user) redirect("/connexion");

  if (!(await verifierMotDePasse(ancien, user.passwordHash))) {
    return { erreur: "Le mot de passe actuel est incorrect." };
  }
  if (nouveau === ancien) {
    return { erreur: "Le nouveau mot de passe doit être différent de l’actuel." };
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash: await hacherMotDePasse(nouveau),
        doitChangerMotDePasse: false,
        motDePasseModifieLe: new Date(),
      },
    }),
    // Un changement de mot de passe annule les liens de réinitialisation en cours.
    prisma.jetonReinitialisation.deleteMany({ where: { userId, utiliseLe: null } }),
  ]);
  reinitialiserLimite(cleLimite);

  // Toutes les sessions ouvertes avec l'ancien mot de passe (y compris celle-ci) sont invalidées :
  // le membre se reconnecte avec son nouveau mot de passe.
  notifierMotDePasseModifie(user.email, user.membre?.prenom ?? "", false);
  await signOut({ redirectTo: "/connexion?reinitialise=1&callbackUrl=/membres" });
  return { succes: "Votre mot de passe a été modifié." };
}

const schemaProfil = z.object({
  prenom: z.string().trim().min(1, "Le prénom est requis.").max(80, "Le prénom est trop long."),
  nom: z.string().trim().min(1, "Le nom est requis.").max(80, "Le nom est trop long."),
  telephone: z
    .string()
    .trim()
    .max(30, "Le numéro de téléphone est trop long.")
    .regex(/^[0-9+().\-\s]*$/, "Le numéro de téléphone contient des caractères invalides.")
    .transform((v) => (v === "" ? null : v)),
});

export async function modifierProfilAction(
  _etat: EtatProfil,
  formData: FormData,
): Promise<EtatProfil> {
  const userId = await utilisateurConnecte();

  const limite = verifierLimite(`profil:${userId}`, 20, QUINZE_MINUTES);
  if (!limite.autorise) {
    return {
      erreur: `Trop de modifications. Réessayez dans ${delaiEnMinutes(limite.reessayerDansMs)} minute(s).`,
    };
  }

  // Valeurs saisies renvoyées au formulaire pour ne pas les perdre en cas d'erreur.
  const valeurs = {
    prenom: String(formData.get("prenom") ?? ""),
    nom: String(formData.get("nom") ?? ""),
    telephone: String(formData.get("telephone") ?? ""),
  };
  const resultat = schemaProfil.safeParse(valeurs);
  if (!resultat.success) return { erreur: premiereErreur(resultat.error), valeurs };

  const { count } = await prisma.membre.updateMany({
    where: { userId },
    data: resultat.data,
  });
  if (count === 0) {
    return { erreur: "Aucun profil de membre n’est associé à ce compte. Contactez un administrateur." };
  }

  revalidatePath("/membres", "layout");
  return { succes: "Votre profil a été mis à jour." };
}

export async function modifierConfidentialiteAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const userId = await utilisateurConnecte();
  const coche = (nom: string) => formData.get(nom) === "oui";
  const membre = await prisma.membre.findUnique({
    where: { userId },
    select: { id: true, rolesCA: { where: { OR: [{ mandatFin: null }, { mandatFin: { gte: new Date() } }] }, select: { id: true } } },
  });
  if (!membre) return { erreur: "Aucun profil de membre n’est associé à ce compte." };

  await prisma.membre.update({
    where: { id: membre.id },
    data: {
      annuaireCourriel: coche("annuaireCourriel"),
      annuaireTelephone: coche("annuaireTelephone"),
      annuaireProfil: coche("annuaireProfil"),
      // L'accord pour la page publique ne concerne que les membres du conseil.
      conseilNomPublic: membre.rolesCA.length > 0 && coche("conseilNomPublic"),
    },
  });
  revalidatePath("/membres/annuaire");
  revalidatePath("/conseil");
  revalidatePath("/membres/compte");
  return { succes: "Vos choix de confidentialité ont été enregistrés." };
}

export async function modifierPreferencesNotificationAction(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const userId = await utilisateurConnecte();
  const { count } = await prisma.membre.updateMany({
    where: { userId },
    data: {
      notifEvenements: formData.get("notifEvenements") === "oui",
      notifActualites: formData.get("notifActualites") === "oui",
      notifDocuments: formData.get("notifDocuments") === "oui",
    },
  });
  if (count === 0) return { erreur: "Aucun profil de membre n’est associé à ce compte." };
  revalidatePath("/membres/compte");
  return { succes: "Vos préférences de courriel ont été enregistrées." };
}
