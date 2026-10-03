import { notFound } from "next/navigation";
import { FormulaireAction } from "@/components/admin/formulaire-action";
import { AccesRefuse, CLASSE_CHAMP, CLASSE_LIBELLE, LienRetour } from "@/components/admin/ui";
import { sessionAdmin } from "@/lib/autorisation";
import { prisma } from "@/lib/prisma";
import { modifierMembreAction, supprimerMembreAction } from "../actions";

export default async function ModifierMembrePage({ params }: PageProps<"/membres/administration/membres/[id]">) {
  const session = await sessionAdmin();
  if (!session) return <AccesRefuse />;
  const { id } = await params;

  const membre = await prisma.membre.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, email: true, role: true, _count: { select: { articles: true, documents: true } } } },
      _count: { select: { cotisations: true, rolesCA: true } },
    },
  });
  if (!membre) notFound();
  const estSoiMeme = membre.userId === session.user.id;

  return (
    <div>
      <LienRetour href="/membres/administration" libelle="Gestion des membres" />
      <h1 className="mt-2 text-2xl font-bold text-aura-navy">
        {membre.prenom} {membre.nom}
      </h1>

      <FormulaireAction
        action={modifierMembreAction}
        libelleBouton="Enregistrer les modifications"
        className="mt-6 grid gap-4 rounded-lg border border-black/10 p-5 sm:grid-cols-2"
        classeBouton="sm:col-span-2"
      >
        <input type="hidden" name="id" value={membre.id} />
        <div>
          <label htmlFor="prenom" className={CLASSE_LIBELLE}>
            Prénom
          </label>
          <input id="prenom" name="prenom" required maxLength={100} defaultValue={membre.prenom} className={CLASSE_CHAMP} />
        </div>
        <div>
          <label htmlFor="nom" className={CLASSE_LIBELLE}>
            Nom
          </label>
          <input id="nom" name="nom" required maxLength={100} defaultValue={membre.nom} className={CLASSE_CHAMP} />
        </div>
        <div>
          <label htmlFor="email" className={CLASSE_LIBELLE}>
            Courriel (identifiant de connexion)
          </label>
          <input id="email" name="email" type="email" required maxLength={254} defaultValue={membre.user.email} className={CLASSE_CHAMP} />
        </div>
        <div>
          <label htmlFor="telephone" className={CLASSE_LIBELLE}>
            Téléphone <span className="font-normal text-black/50">(facultatif)</span>
          </label>
          <input id="telephone" name="telephone" type="tel" maxLength={30} defaultValue={membre.telephone ?? ""} className={CLASSE_CHAMP} />
        </div>
        <div>
          <label htmlFor="categorie" className={CLASSE_LIBELLE}>
            Catégorie
          </label>
          <select id="categorie" name="categorie" defaultValue={membre.categorie} className={CLASSE_CHAMP}>
            <option value="ACTIF">Membre actif</option>
            <option value="FONDATEUR">Membre fondateur</option>
          </select>
        </div>
        <div>
          <label htmlFor="statut" className={CLASSE_LIBELLE}>
            Statut
          </label>
          <select id="statut" name="statut" defaultValue={membre.statut} className={CLASSE_CHAMP}>
            <option value="ACTIF">Actif</option>
            <option value="INACTIF">Inactif</option>
          </select>
        </div>
        <div>
          <label htmlFor="role" className={CLASSE_LIBELLE}>
            Rôle sur le site
          </label>
          <select id="role" name="role" defaultValue={membre.user.role} className={CLASSE_CHAMP}>
            <option value="MEMBRE">Membre</option>
            <option value="ADMIN">Administrateur</option>
          </select>
          {estSoiMeme && <p className="mt-1 text-xs text-black/50">Vous ne pouvez pas retirer vos propres droits.</p>}
        </div>
      </FormulaireAction>

      <section className="mt-10 rounded-lg border border-aura-red/30 p-5">
        <h2 className="font-semibold text-aura-red">Supprimer ce membre</h2>
        {estSoiMeme ? (
          <p className="mt-1 text-sm text-black/60">Vous ne pouvez pas supprimer votre propre compte.</p>
        ) : (
          <>
            <p className="mt-1 text-sm text-black/60">
              Le compte, le profil, les {membre._count.cotisations} cotisation(s) et les {membre._count.rolesCA} mandat(s) au C.A.
              seront supprimés définitivement.
              {membre.user._count.articles + membre.user._count.documents > 0 &&
                " Ses actualités et documents seront rattachés à votre compte."}{" "}
              Pour simplement suspendre l&rsquo;accès, passez plutôt son statut à « Inactif ».
            </p>
            <FormulaireAction
              action={supprimerMembreAction}
              libelleBouton="Supprimer définitivement"
              libelleEnCours="Suppression…"
              variante="danger"
              confirmation={`Supprimer définitivement ${membre.prenom} ${membre.nom} ?`}
              className="mt-4 space-y-3"
            >
              <input type="hidden" name="id" value={membre.id} />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="confirmation" value="oui" required className="h-4 w-4" />
                Je confirme la suppression de {membre.prenom} {membre.nom}
              </label>
            </FormulaireAction>
          </>
        )}
      </section>
    </div>
  );
}
