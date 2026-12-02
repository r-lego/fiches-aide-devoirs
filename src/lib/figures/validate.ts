/** Validation de cohérence d'une figure (sans rendu). Fonction pure, sans import Astro. */
import type { FigureSpec } from './types';
import { validateTriangle } from './triangle';
import { validateDroiteGraduee } from './droite-graduee';
import { validatePave } from './pave';
import { validateRepere } from './repere';
import { validateFrise } from './frise';
import { validateSchemaPhrase } from './schema-phrase';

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
  }
}

