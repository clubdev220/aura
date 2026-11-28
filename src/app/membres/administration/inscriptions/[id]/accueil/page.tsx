import { notFound } from "next/navigation";
import { AccesRefuse, LienRetour } from "@/components/admin/ui";
import { etatAccueil } from "@/lib/accueil";
import { sessionAvec } from "@/lib/autorisation";
import { formaterDateHeure } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { EcranAccueil } from "./ecran-accueil";

export default async function AccueilEvenementPage({ params }: PageProps<"/membres/administration/inscriptions/[id]/accueil">) {
  if (!(await sessionAvec("evenements.accueil"))) return <AccesRefuse />;
  const { id } = await params;
  const evenement = await prisma.evenement.findUnique({ where: { id }, select: { id: true, titre: true, dateDebut: true, lieu: true } });
  if (!evenement) notFound();

  return (
    <div>
      <LienRetour href={`/membres/administration/inscriptions/${evenement.id}`} libelle="Inscriptions de l’événement" />
      <h1 className="mt-2 text-xl font-bold text-aura-navy sm:text-2xl">Accueil : {evenement.titre}</h1>
      <p className="mt-1 text-sm text-black/60">
        {formaterDateHeure(evenement.dateDebut)}
        {evenement.lieu ? ` · ${evenement.lieu}` : ""}
      </p>
      <EcranAccueil evenementId={evenement.id} etatInitial={await etatAccueil(evenement.id)} />
    </div>
  );
}
