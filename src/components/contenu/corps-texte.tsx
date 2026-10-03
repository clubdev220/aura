import { paragraphes } from "@/lib/contenu";

/** Affiche un texte brut saisi par un administrateur : paragraphes et retours à la ligne, sans HTML. */
export function CorpsTexte({ texte, className = "" }: { texte: string; className?: string }) {
  return (
    <div className={`space-y-5 leading-relaxed ${className}`}>
      {paragraphes(texte).map((p, i) => (
        <p key={i} className="whitespace-pre-line">
          {p}
        </p>
      ))}
    </div>
  );
}
