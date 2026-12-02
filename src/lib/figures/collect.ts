/** Collecte les figures d'une fiche avec leur emplacement (fonction pure). */
import type { Fiche } from '../../schemas/fiche';
import type { FigureSpec } from './types';

export interface FigureRef {
  /** Emplacement dans la fiche, ex. `figures[0]`, `exemples[1].figure`, `methode.figure`. */
  path: string;
  /** Emplacement lisible, pour les galeries. */
  bloc: string;
  spec: FigureSpec;
}

export function collectFigures(fiche: Pick<Fiche, 'figures' | 'methode' | 'exemples' | 'contreExemples' | 'questions'>): FigureRef[] {
  const out: FigureRef[] = [];
  fiche.figures?.forEach((spec, i) => out.push({ path: `figures[${i}]`, bloc: 'Comprendre', spec }));
  if (fiche.methode?.figure) out.push({ path: 'methode.figure', bloc: 'Méthode', spec: fiche.methode.figure });
  fiche.exemples.forEach((e, i) => e.figure && out.push({ path: `exemples[${i}].figure`, bloc: `Exemple ${i + 1}`, spec: e.figure }));
  fiche.contreExemples.forEach((e, i) => e.figure && out.push({ path: `contreExemples[${i}].figure`, bloc: `Contre-exemple ${i + 1}`, spec: e.figure }));
  fiche.questions.forEach((q, i) => q.figure && out.push({ path: `questions[${i}].figure`, bloc: `Question ${i + 1}`, spec: q.figure }));
  return out;
}
