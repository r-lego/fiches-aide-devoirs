/**
 * Figures SVG générées à partir de spécifications déclaratives (prototype).
 * `renderFigure(spec)` renvoie du SVG (ou un <div class="fig-duo"> avec deux variantes SVG, large et étroite,
 * à basculer en CSS) ; `validateFigure(spec)` renvoie la liste des erreurs de cohérence (vide = OK).
 */
import type { FigureSpec } from './types';
import { renderTriangle } from './triangle';
import { renderDroiteGraduee } from './droite-graduee';
import { renderPave } from './pave';
import { renderRepere } from './repere';
import { renderFrise } from './frise';
import { renderSchemaPhrase } from './schema-phrase';

export type { FigureSpec } from './types';
export { validateFigure } from './validate';
import { validateFigure } from './validate';

/** Rend la figure ; lève une erreur si la spécification est incohérente. */
export function renderFigure(spec: FigureSpec): string {
  const errors = validateFigure(spec);
  if (errors.length) throw new Error(`Figure « ${spec.type} » invalide :\n- ${errors.join('\n- ')}`);
  switch (spec.type) {
    case 'geometrie-triangle':
      return renderTriangle(spec);
    case 'droite-graduee':
      return renderDroiteGraduee(spec);
    case 'solide-pave':
      return renderPave(spec);
    case 'repere-fonction':
      return renderRepere(spec);
    case 'frise':
      return renderFrise(spec);
    case 'schema-phrase':
      return renderSchemaPhrase(spec);
  }
}
