import { notFound } from "next/navigation";
import { FormulaireAction } from "@/components/admin/formulaire-action";
import { AccesRefuse, CLASSE_CHAMP, CLASSE_LIBELLE, LienRetour } from "@/components/admin/ui";
import { sessionAvec } from "@/lib/autorisation";
import { peutGererCompte } from "@/lib/garde-fous";
import { aPermission, DESCRIPTIONS_ROLE, LIBELLES_ROLE, ROLES } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { BoutonInvitation } from "../../adhesions/formulaires";
import { modifierMembreAction, supprimerMembreAction } from "../actions";

export default async function ModifierMembrePage({ params }: PageProps<"/membres/administration/membres/[id]">) {
  const session = await sessionAvec("membres.modifier");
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
  const peutChangerRole = aPermission(session.user.role, "membres.roles");
  const peutSupprimer = aPermission(session.user.role, "membres.supprimer");

  if (!peutGererCompte(session, membre.user.role)) {
    return (
      <div>
        <LienRetour href="/membres/administration" libelle="Gestion des membres" />
        <h1 className="mt-2 text-2xl font-bold text-aura-navy">
          {membre.prenom} {membre.nom}
        </h1>
        <p className="mt-4 text-black/60">
          Ce membre fait partie de l&rsquo;équipe ({LIBELLES_ROLE[membre.user.role]}) : seul un administrateur peut modifier son compte.
        </p>
      </div>
    );
  }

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
            <option value="SUSPENDU">Suspendu (accès bloqué)</option>
            <option value="INACTIF">Ancien membre (accès bloqué)</option>
          </select>
        </div>
        <div>
          <label htmlFor="ville" className={CLASSE_LIBELLE}>
            Ville <span className="font-normal text-black/50">(facultatif)</span>
          </label>
          <input id="ville" name="ville" maxLength={100} defaultValue={membre.ville ?? ""} className={CLASSE_CHAMP} />
        </div>
        <div>
          <label htmlFor="pays" className={CLASSE_LIBELLE}>
            Pays <span className="font-normal text-black/50">(facultatif)</span>
          </label>
          <input id="pays" name="pays" maxLength={100} defaultValue={membre.pays ?? ""} className={CLASSE_CHAMP} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="organisation" className={CLASSE_LIBELLE}>
            Entreprise, profession ou organisation <span className="font-normal text-black/50">(facultatif)</span>
          </label>
          <input id="organisation" name="organisation" maxLength={150} defaultValue={membre.organisation ?? ""} className={CLASSE_CHAMP} />
        </div>
        {peutChangerRole ? (
          <fieldset className="sm:col-span-2">
            <legend className={CLASSE_LIBELLE}>Rôle sur le site</legend>
            {estSoiMeme && <p className="mt-1 text-xs text-black/50">Vous ne pouvez pas modifier votre propre rôle.</p>}
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {ROLES.map((role) => (
                <label
                  key={role}
                  className="flex cursor-pointer gap-3 rounded-md border border-black/15 p-3 has-[:checked]:border-aura-navy has-[:checked]:bg-aura-navy/5"
                >
                  <input
                    type="radio"
                    name="role"
                    value={role}
                    defaultChecked={membre.user.role === role}
                    disabled={estSoiMeme && membre.user.role !== role}
                    className="mt-1 h-4 w-4 shrink-0 accent-aura-navy"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-aura-navy">{LIBELLES_ROLE[role]}</span>
                    <span className="block text-xs text-black/60">{DESCRIPTIONS_ROLE[role]}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : (
          <p className="text-sm text-black/60 sm:col-span-2">
            Rôle sur le site : <strong className="text-aura-navy">{LIBELLES_ROLE[membre.user.role]}</strong> (modifiable par un administrateur).
          </p>
        )}
      </FormulaireAction>

      {membre.statut === "ACTIF" && (
        <section className="mt-10 rounded-lg border border-black/10 p-5">
          <h2 className="font-semibold text-aura-navy">Accès à l&rsquo;espace membres</h2>
          <p className="mt-1 mb-4 text-sm text-black/60">
            Génère un lien personnel (valable 7 jours, usage unique) pour que le membre choisisse un nouveau mot de passe : utile pour un
            nouveau membre ou un mot de passe oublié. Il est envoyé par courriel, ou affiché ici si l&rsquo;envoi n&rsquo;est pas configuré.
          </p>
          <BoutonInvitation membreId={membre.id} />
        </section>
      )}

      {peutSupprimer && (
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
                Pour simplement bloquer l&rsquo;accès, passez plutôt son statut à « Suspendu » ou « Ancien membre ».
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
      )}
    </div>
  );
}
