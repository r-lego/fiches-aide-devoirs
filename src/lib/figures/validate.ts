/** Validation de cohérence d'une figure (sans rendu). Fonction pure, sans import Astro. */
import type { FigureSpec } from './types';
import { validateTriangle } from './triangle';
import { validateDroiteGraduee } from './droite-graduee';
import { validatePave } from './pave';
import { validateRepere } from './repere';
import { friseDebordements, validateFrise } from './frise';
import { validateSchemaPhrase } from './schema-phrase';
import { validateGeometrie } from './geometrie';
import { validateSolide } from './solide';
import { validateFractionParts } from './fraction-parts';
import { validateDiagramme } from './diagramme';
import { validateRepereGeneral } from './repere-general';
import { validateTableau } from './tableau';
import { validateArbre } from './arbre';
import { carteAvertissements, validateCarte } from './carte';

export function validateFigure(spec: FigureSpec): string[] {
  const e: string[] = [];
  if (!spec.alt || !spec.alt.trim()) e.push('Texte alternatif (« alt ») obligatoire.');
  switch (spec.type) {
    case 'geometrie-triangle':
      return [...e, ...validateTriangle(spec)];
    case 'droite-graduee':
      return [...e, ...validateDroiteGraduee(spec)];
    case 'solide-pave':
      return [...e, ...validatePave(spec)];
    case 'repere-fonction':
      return [...e, ...validateRepere(spec)];
    case 'frise':
      return [...e, ...validateFrise(spec)];
    case 'schema-phrase':
      return [...e, ...validateSchemaPhrase(spec)];
    case 'geometrie':
      return [...e, ...validateGeometrie(spec)];
    case 'solide':
      return [...e, ...validateSolide(spec)];
    case 'fraction-parts':
      return [...e, ...validateFractionParts(spec)];
    case 'diagramme':
      return [...e, ...validateDiagramme(spec)];
    case 'repere':
      return [...e, ...validateRepereGeneral(spec)];
    case 'tableau':
      return [...e, ...validateTableau(spec)];
    case 'arbre':
      return [...e, ...validateArbre(spec)];
    case 'carte':
      return [...e, ...validateCarte(spec)];
  }
}


/**
 * Contrôles de rendu non bloquants (sur une figure valide) : éléments qui sortent du cadre, etc.
 * Renvoie des avertissements (vide = rien à signaler). Plus coûteux que `validateFigure` (calcule la mise en page).
 */
export function figureAvertissements(spec: FigureSpec): string[] {
  switch (spec.type) {
    case 'frise':
      return friseDebordements(spec);
    case 'carte':
      return carteAvertissements(spec);
    default:
      return [];
  }
}
