import type { DroiteGradueeSpec } from './types';
import { fraction, frNum, r, svgWrap, txt, arrowHead } from './util';

type PointSpec = DroiteGradueeSpec['points'][number];

/** Abscisse d'un point : fraction `num/den` ou décimal `valeur` (NaN si la forme est incohérente). */
export function pointValue(p: PointSpec): number {
  const aFrac = p.num !== undefined;
  const aDec = p.valeur !== undefined;
  if (aFrac === aDec) return NaN;
  if (aDec) return p.valeur!;
  return p.num! / (p.den ?? 1);
}

const MAX_GRADUATIONS = 40;

export function validateDroiteGraduee(spec: DroiteGradueeSpec): string[] {
  const e: string[] = [];
  const debut = spec.debut ?? 0;
  if (!Number.isInteger(spec.fin)) e.push('« fin » doit être un entier.');
  else if (!(spec.fin > debut)) e.push(debut === 0 ? '« fin » doit être un entier ≥ 1.' : '« fin » doit être strictement supérieure à « debut ».');
  if (!Number.isInteger(spec.subdivisions) || spec.subdivisions < 1) e.push('« subdivisions » doit être un entier ≥ 1.');
  if (spec.libellesTous !== undefined && (!Number.isInteger(spec.libellesTous) || spec.libellesTous < 1)) e.push('« libellesTous » doit être un entier ≥ 1.');
  const ok = Number.isInteger(spec.fin) && Number.isInteger(spec.subdivisions) && spec.fin > debut && spec.subdivisions >= 1;
  if (ok && (spec.fin - debut) * spec.subdivisions > MAX_GRADUATIONS) e.push(`Trop de graduations pour rester lisible (max. ${MAX_GRADUATIONS}).`);
  const noms = new Set<string>();
  for (const p of spec.points) {
    if (noms.has(p.nom)) e.push(`Nom de point « ${p.nom} » en double.`);
    noms.add(p.nom);
    if ((p.num !== undefined) === (p.valeur !== undefined)) {
      e.push(`Point ${p.nom} : donner soit une fraction (num, den), soit un décimal (valeur).`);
      continue;
    }
    if (p.num !== undefined) {
      const den = p.den ?? 1;
      if (!Number.isInteger(p.num) || !Number.isInteger(den) || den < 1) {
        e.push(`Point ${p.nom} : fraction ${p.num}/${den} invalide (entiers, dénominateur ≥ 1).`);
        continue;
      }
      if (p.num < 0 && debut >= 0) {
        e.push(`Point ${p.nom} : fraction négative sur une droite qui commence à ${debut} (utiliser « debut » négatif).`);
        continue;
      }
    }
    const v = pointValue(p);
    if (!Number.isFinite(v)) {
      e.push(`Point ${p.nom} : valeur invalide.`);
      continue;
    }
    if (ok && (v < debut - 1e-9 || v > spec.fin + 1e-9)) e.push(`Point ${p.nom} (${frNum(v)}) hors de l'intervalle [${frNum(debut)} ; ${frNum(spec.fin)}].`);
    if (ok) {
      const k = v * spec.subdivisions;
      if (Math.abs(k - Math.round(k)) > 1e-9) e.push(`Point ${p.nom} (${frNum(v)}) ne tombe pas sur une graduation (unité partagée en ${spec.subdivisions}).`);
    }
  }
  return e;
}

/** Valeur décimale arrondie pour l'affichage (évite 0,30000000000000004). */
const fmt = (v: number) => frNum(Math.round(v * 1e6) / 1e6);

export function renderDroiteGraduee(spec: DroiteGradueeSpec): string {
  const debut = spec.debut ?? 0;
  const W = 320;
  const x0 = 28;
  const unit = 252 / (spec.fin - debut);
  const X = (v: number) => x0 + (v - debut) * unit;
  const y = 66;
  const sub = spec.subdivisions;
  const n = (spec.fin - debut) * sub;
  const tous = spec.libellesTous ?? sub;
  let body = '';
  // axe + flèche
  const xEnd = X(spec.fin) + 26;
  body += `<line class="f-trait" x1="${r(x0 - 6)}" y1="${y}" x2="${r(xEnd)}" y2="${y}" stroke-width="2"/>`;
  body += arrowHead(xEnd + 4, y, 0, 11, 'f-fill');
  // graduations
  for (let k = 0; k <= n; k++) {
    const v = debut + k / sub;
    const principal = k % sub === 0;
    const h = principal ? 10 : 5.5;
    body += `<line class="f-trait" x1="${r(X(v))}" y1="${y - h}" x2="${r(X(v))}" y2="${y + h}" stroke-width="${principal ? 2 : 1.4}"/>`;
    if (k % tous === 0) body += txt(X(v), y + 29, fmt(v), { size: tous === sub ? 15 : 13, anchor: 'middle' });
  }
  // points : croix, lettre au-dessus, valeur en dessous
  for (const p of spec.points) {
    const v = pointValue(p);
    const x = X(v);
    const d = 6;
    body += `<path class="f-trait f-acc" d="M${r(x - d)},${y - d} L${r(x + d)},${y + d} M${r(x - d)},${y + d} L${r(x + d)},${y - d}" stroke-width="3"/>`;
    body += txt(x, y - 22, p.nom, { size: 18, anchor: 'middle', weight: 'bold', cls: 'f-acc-txt' });
    const den = p.den ?? 1;
    if (p.etiquette) body += txt(x, y + 66, p.etiquette, { size: 15, anchor: 'middle', cls: 'f-acc-txt' });
    else if (p.num !== undefined && den !== 1) body += fraction(x, y + 58, p.num, den, 15, 'f-acc-txt');
    else body += txt(x, y + 66, fmt(v), { size: 15, anchor: 'middle', cls: 'f-acc-txt' });
    body += `<line class="f-trait f-acc" x1="${r(x)}" y1="${y + 36}" x2="${r(x)}" y2="${y + 44}" stroke-width="1.5" stroke-dasharray="2 3"/>`;
  }
  return svgWrap({
    w: W,
    h: 150,
    alt: spec.alt,
    titre: spec.titre ?? (debut === 0 ? 'Demi-droite graduée' : 'Droite graduée'),
    type: 'droite-graduee',
    body,
    maxWidth: 460,
  });
}
