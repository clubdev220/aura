"use server";

import { revalidatePath } from "next/cache";
import { exigerPermission, type EtatFormulaire } from "@/lib/autorisation";
import { envoyerCourriel, gabarit } from "@/lib/email";
import { urlSite } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { verifierLimite } from "@/lib/rate-limit";

export async function envoyerCourrielTestAction(): Promise<EtatFormulaire> {
  const session = await exigerPermission("journal.voir");
  if (!verifierLimite(`courriel-test:${session.user.id}`, 5, 10 * 60 * 1000).autorise) {
    return { erreur: "Trop d'essais : patientez quelques minutes." };
  }
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { email: true } });
  if (!user) return { erreur: "Compte introuvable." };

  try {
    const envoye = await envoyerCourriel({
      a: user.email,
      type: "test",
      sujet: "Test d'envoi — L'AURA",
      ...gabarit({
        titre: "La messagerie fonctionne",
        paragraphes: ["Ce courriel de test confirme que le site de L'AURA peut envoyer des notifications.", `Envoyé depuis ${urlSite("/")}.`],
      }),
    });
    revalidatePath("/membres/administration/courriels");
    return envoye
      ? { succes: `Courriel de test envoyé à ${user.email}. Vérifiez votre boîte (et le dossier des indésirables).` }
      : { erreur: "L'envoi n'est pas configuré : le courriel a seulement été écrit dans les journaux du serveur." };
  } catch (e) {
    revalidatePath("/membres/administration/courriels");
    return { erreur: `Échec de l'envoi : ${e instanceof Error ? e.message : String(e)}` };
  }
}

