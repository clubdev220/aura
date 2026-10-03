// Génération de fichiers CSV compatibles Excel (séparateur « ; », UTF-8 avec BOM).

type Cellule = string | number | Date | null | undefined;

function echapper(valeur: Cellule): string {
  if (valeur === null || valeur === undefined) return "";
  let texte = valeur instanceof Date ? valeur.toISOString() : String(valeur);
  // Neutralise l'injection de formules dans les tableurs.
  if (typeof valeur === "string" && /^[=+\-@\t\r]/.test(texte)) texte = `'${texte}`;
  if (/[";\r\n]/.test(texte)) texte = `"${texte.replace(/"/g, '""')}"`;
  return texte;
}

export function genererCsv(entetes: string[], lignes: Cellule[][]): string {
  const contenu = [entetes, ...lignes].map((ligne) => ligne.map(echapper).join(";")).join("\r\n");
  return `﻿${contenu}\r\n`;
}

export function reponseCsv(nomFichier: string, csv: string): Response {
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${nomFichier}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
