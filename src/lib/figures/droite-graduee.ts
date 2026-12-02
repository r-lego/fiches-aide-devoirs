import type { DroiteGradueeSpec } from './types';
import { fraction, frNum, r, svgWrap, txt, arrowHead } from './util';

export function validateDroiteGraduee(spec: DroiteGradueeSpec): string[] {
  const e: string[] = [];
  if (!Number.isInteger(spec.fin) || spec.fin < 1) e.push('« fin » doit être un entier ≥ 1.');
  if (!Number.isInteger(spec.subdivisions) || spec.subdivisions < 1) e.push('« subdivisions » doit être un entier ≥ 1.');
  if (Number.isInteger(spec.fin) && Number.isInteger(spec.subdivisions) && spec.fin * spec.subdivisions > 24)
    e.push('Trop de graduations pour rester lisible (max. 24).');
  const noms = new Set<string>();
  for (const p of spec.points) {
    const den = p.den ?? 1;
    if (noms.has(p.nom)) e.push(`Nom de point « ${p.nom} » en double.`);
    noms.add(p.nom);
    if (!Number.isInteger(p.num) || !Number.isInteger(den) || den < 1 || p.num < 0) {
      e.push(`Point ${p.nom} : fraction ${p.num}/${den} invalide (entiers, dénominateur ≥ 1).`);
      continue;
    }
    if (p.num / den > spec.fin) e.push(`Point ${p.nom} (${p.num}/${den}) hors de l'intervalle [0 ; ${spec.fin}].`);
    const k = (p.num * spec.subdivisions) / den;
    if (Math.abs(k - Math.round(k)) > 1e-9)
      e.push(`Point ${p.nom} (${p.num}/${den}) ne tombe pas sur une graduation (unité partagée en ${spec.subdivisions}).`);
  }
  return e;
}

export function renderDroiteGraduee(spec: DroiteGradueeSpec): string {
  const W = 320;
  const x0 = 28;
  const unit = 252 / spec.fin;
  const X = (v: number) => x0 + v * unit;
  const y = 66;
  const n = spec.fin * spec.subdivisions;
  let body = '';
  // axe + flèche
  const xEnd = X(spec.fin) + 26;
  body += `<line class="f-trait" x1="${r(x0 - 6)}" y1="${y}" x2="${r(xEnd)}" y2="${y}" stroke-width="2"/>`;
  body += arrowHead(xEnd + 4, y, 0, 11, 'f-fill');
  // graduations
  for (let k = 0; k <= n; k++) {
    const v = k / spec.subdivisions;
    const principal = k % spec.subdivisions === 0;
    const h = principal ? 10 : 5.5;
    body += `<line class="f-trait" x1="${r(X(v))}" y1="${y - h}" x2="${r(X(v))}" y2="${y + h}" stroke-width="${principal ? 2 : 1.4}"/>`;
    if (principal) body += txt(X(v), y + 29, frNum(v), { size: 15, anchor: 'middle' });
  }
  // points : croix, lettre au-dessus, fraction en dessous
  for (const p of spec.points) {
    const den = p.den ?? 1;
    const x = X(p.num / den);
    const d = 6;
    body += `<path class="f-trait f-acc" d="M${r(x - d)},${y - d} L${r(x + d)},${y + d} M${r(x - d)},${y + d} L${r(x + d)},${y - d}" stroke-width="3"/>`;
    body += txt(x, y - 22, p.nom, { size: 18, anchor: 'middle', weight: 'bold', cls: 'f-acc-txt' });
    if (den === 1) body += txt(x, y + 66, String(p.num), { size: 15, anchor: 'middle', cls: 'f-acc-txt' });
    else body += fraction(x, y + 58, p.num, den, 15, 'f-acc-txt');
    body += `<line class="f-trait f-acc" x1="${r(x)}" y1="${y + 36}" x2="${r(x)}" y2="${y + 44}" stroke-width="1.5" stroke-dasharray="2 3"/>`;
  }
  return svgWrap({
    w: W,
    h: 150,
    alt: spec.alt,
    titre: spec.titre ?? 'Demi-droite graduée',
    type: 'droite-graduee',
    body,
    maxWidth: 460,
  });
}
