"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { verifierLimite } from "@/lib/rate-limit";
import { adresseIpClient, delaiEnMinutes } from "@/lib/requete";
import { hacherMotDePasse, premiereErreur, schemaChoixMotDePasse } from "@/lib/mot-de-passe";
import { trouverJetonValide } from "@/lib/jetons";
import { notifierMotDePasseModifie } from "@/lib/notifications";

export type EtatReinitialisation = { erreur?: string; jetonInvalide?: boolean } | undefined;

const QUINZE_MINUTES = 15 * 60 * 1000;

export async function reinitialiserMotDePasseAction(
  _etat: EtatReinitialisation,
  formData: FormData,
): Promise<EtatReinitialisation> {
  const ip = await adresseIpClient();
  const limite = verifierLimite(`mdp-reinitialisation:ip:${ip}`, 10, QUINZE_MINUTES);
  if (!limite.autorise) {
    return { erreur: `Trop de tentatives. Réessayez dans ${delaiEnMinutes(limite.reessayerDansMs)} minute(s).` };
  }

  const jeton = String(formData.get("jeton") ?? "");
  // Le mot de passe est validé avant de consommer le jeton, pour ne pas le « brûler » sur une faute de frappe.
  const resultat = schemaChoixMotDePasse.safeParse({
    nouveau: String(formData.get("nouveau") ?? ""),
    confirmation: String(formData.get("confirmation") ?? ""),
  });
  if (!resultat.success) return { erreur: premiereErreur(resultat.error) };

  const valide = await trouverJetonValide(jeton);
  if (!valide) {
    return { erreur: "Ce lien de réinitialisation est invalide, expiré ou déjà utilisé.", jetonInvalide: true };
  }

  const passwordHash = await hacherMotDePasse(resultat.data.nouveau);
  const maintenant = new Date();

  const reussi = await prisma.$transaction(async (tx) => {
    // Consommation atomique : un seul usage possible, même en cas de requêtes simultanées.
    const { count } = await tx.jetonReinitialisation.updateMany({
      where: { id: valide.id, utiliseLe: null, expireLe: { gt: maintenant } },
      data: { utiliseLe: maintenant },
    });
    if (count !== 1) return false;

    await tx.user.update({
      where: { id: valide.userId },
      data: { passwordHash, doitChangerMotDePasse: false, motDePasseModifieLe: maintenant },
    });
    await tx.jetonReinitialisation.deleteMany({ where: { userId: valide.userId, utiliseLe: null } });
    return true;
  });

  if (!reussi) {
    return { erreur: "Ce lien de réinitialisation est invalide, expiré ou déjà utilisé.", jetonInvalide: true };
  }

  const compte = await prisma.user.findUnique({ where: { id: valide.userId }, select: { email: true, membre: { select: { prenom: true } } } });
  if (compte) notifierMotDePasseModifie(compte.email, compte.membre?.prenom ?? "", true);
  redirect("/connexion?reinitialise=1");
}
