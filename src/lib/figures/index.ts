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
import { renderGeometrie } from './geometrie';
import { renderSolide } from './solide';
import { renderFractionParts } from './fraction-parts';
import { renderDiagramme } from './diagramme';
import { renderRepereGeneral } from './repere-general';
import { renderTableau } from './tableau';
import { renderArbre } from './arbre';
import { renderCarte } from './carte';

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
    case 'geometrie':
      return renderGeometrie(spec);
    case 'solide':
      return renderSolide(spec);
    case 'fraction-parts':
      return renderFractionParts(spec);
    case 'diagramme':
      return renderDiagramme(spec);
    case 'repere':
      return renderRepereGeneral(spec);
    case 'tableau':
      return renderTableau(spec);
    case 'arbre':
      return renderArbre(spec);
    case 'carte':
      return renderCarte(spec);
  }
}
