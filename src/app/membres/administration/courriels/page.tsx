import { FormulaireAction } from "@/components/admin/formulaire-action";
import { AccesRefuse, EnTeteAdmin, EtatVide, Pastille } from "@/components/admin/ui";
import { sessionAvec } from "@/lib/autorisation";
import { formaterDateHeure } from "@/lib/dates";
import { courrielInterne, smtpConfigure } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { envoyerCourrielTestAction } from "./actions";

const STATUTS: Record<string, { libelle: string; couleur: "vert" | "rouge" | "or" }> = {
  ENVOYE: { libelle: "Envoyé", couleur: "vert" },
  ECHEC: { libelle: "Échec", couleur: "rouge" },
  NON_CONFIGURE: { libelle: "Non envoyé (non configuré)", couleur: "or" },
};

/** Masque une adresse dans l'historique : « co…@laura-ca.com ». */
function masquer(adresse: string) {
  const [nom, domaine] = adresse.split("@");
  return domaine ? `${nom.slice(0, 2)}…@${domaine}` : adresse;
}

export default async function CourrielsPage() {
  if (!(await sessionAvec("journal.voir"))) return <AccesRefuse />;
  const configure = smtpConfigure();
  const [envois, echecs24h] = await Promise.all([
    prisma.courrielEnvoye.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.courrielEnvoye.count({ where: { statut: "ECHEC", createdAt: { gte: new Date(new Date().getTime() - 24 * 60 * 60 * 1000) } } }),
  ]);

  return (
    <div>
      <EnTeteAdmin titre="Courriels" description="Configuration de l'envoi des notifications et historique des derniers envois." />

      <section className="mt-6 rounded-lg border border-black/10 p-5">
        <h2 className="font-semibold text-aura-navy">Configuration</h2>
        <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-[12rem_1fr]">
          <dt className="text-black/60">Envoi</dt>
          <dd>{configure ? <Pastille couleur="vert">Configuré</Pastille> : <Pastille couleur="or">Non configuré : courriels écrits dans les journaux</Pastille>}</dd>
          <dt className="text-black/60">Serveur</dt>
          <dd className="text-aura-navy">{configure ? `${process.env.SMTP_HOST}:${process.env.SMTP_PORT ?? 587}` : "—"}</dd>
          <dt className="text-black/60">Expéditeur</dt>
          <dd className="text-aura-navy">{process.env.SMTP_FROM || "—"}</dd>
          <dt className="text-black/60">Notifications internes</dt>
          <dd className="text-aura-navy">{courrielInterne() ?? "— (non défini)"}</dd>
          <dt className="text-black/60">Tâche quotidienne</dt>
          <dd className="text-aura-navy">{process.env.TACHES_SECRET ? "Clé configurée (rappels et retards)" : "Clé TACHES_SECRET absente : rappels non planifiés"}</dd>
        </dl>
        {echecs24h > 0 && (
          <p role="alert" className="mt-4 border-l-4 border-aura-red bg-aura-red/5 px-3 py-2 text-sm text-aura-red">
            {echecs24h} envoi(s) en échec ces dernières 24 heures : vérifiez la configuration.
          </p>
        )}
        <FormulaireAction action={envoyerCourrielTestAction} libelleBouton="M'envoyer un courriel de test" libelleEnCours="Envoi…" className="mt-4" />
      </section>

      <h2 className="mt-10 font-semibold text-aura-navy">Derniers envois</h2>
      {envois.length === 0 ? (
        <EtatVide titre="Aucun courriel envoyé pour le moment." />
      ) : (
        <div className="mt-4 overflow-x-auto rounded-lg border border-black/10">
          <table className="w-full text-left text-sm">
            <thead className="bg-black/[.03] text-black/60">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Destinataire</th>
                <th className="px-4 py-3">Sujet</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Résultat</th>
              </tr>
            </thead>
            <tbody>
              {envois.map((e) => (
                <tr key={e.id} className="border-t border-black/5 align-top">
                  <td className="whitespace-nowrap px-4 py-2 text-black/60">{formaterDateHeure(e.createdAt)}</td>
                  <td className="px-4 py-2">{masquer(e.destinataire)}</td>
                  <td className="px-4 py-2 text-aura-navy">{e.sujet}</td>
                  <td className="px-4 py-2 text-xs text-black/50">{e.type}</td>
                  <td className="px-4 py-2">
                    <Pastille couleur={STATUTS[e.statut]?.couleur ?? "gris"}>{STATUTS[e.statut]?.libelle ?? e.statut}</Pastille>
                    {e.erreur && <span className="mt-1 block text-xs text-aura-red">{e.erreur}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
