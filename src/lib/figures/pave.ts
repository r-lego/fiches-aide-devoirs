import type { PaveSpec } from './types';
import { frNum, r, svgWrap, txt } from './util';

type Pt = [number, number];

export function validatePave(spec: PaveSpec): string[] {
  const e: string[] = [];
  for (const k of ['longueur', 'largeur', 'hauteur'] as const)
    if (!(Number.isFinite(spec[k]) && spec[k] > 0)) e.push(`« ${k} » doit être un nombre > 0.`);
  const a = spec.angle ?? 45;
  if (!(a > 0 && a < 90)) e.push('« angle » doit être strictement compris entre 0 et 90 degrés.');
  const c = spec.coefficient ?? 0.5;
  if (!(c > 0 && c <= 1)) e.push('« coefficient » doit être dans ]0 ; 1].');
  return e;
}

export interface PaveGeometry {
  /** Sommets en px : F = face avant (bas-gauche, bas-droit, haut-droit, haut-gauche), B = face arrière. */
  F: Pt[];
  B: Pt[];
  /** Pixels par unité de longueur. */
  echelle: number;
  /** Vecteur de profondeur (px). */
  fuite: Pt;
  width: number;
  height: number;
}

export function paveGeometry(spec: PaveSpec, boxW = 190, boxH = 130): PaveGeometry {
  const a = ((spec.angle ?? 45) * Math.PI) / 180;
  const k = spec.coefficient ?? 0.5;
  const dx = k * spec.largeur * Math.cos(a);
  const dy = k * spec.largeur * Math.sin(a);
  const totalW = spec.longueur + dx;
  const totalH = spec.hauteur + dy;
  const s = Math.min(boxW / totalW, boxH / totalH);
  const L = spec.longueur * s;
  const H = spec.hauteur * s;
  const d: Pt = [dx * s, -dy * s];
  const F: Pt[] = [[0, 0], [L, 0], [L, -H], [0, -H]];
  const B: Pt[] = F.map(([x, y]) => [x + d[0], y + d[1]] as Pt);
  return { F, B, echelle: s, fuite: d, width: totalW * s, height: totalH * s };
}

export function renderPave(spec: PaveSpec): string {
  const g = paveGeometry(spec);
  const ML = 62;
  const MT = 30;
  const W = Math.round(g.width + ML + 56);
  const H = Math.round(g.height + MT + 46);
  const ox = ML;
  const oy = MT + g.height; // coin avant bas-gauche
  const T = (p: Pt): Pt => [ox + p[0], oy + p[1]];
  const F = g.F.map(T);
  const B = g.B.map(T);
  const poly = (ps: Pt[]) => ps.map(([x, y]) => `${r(x)},${r(y)}`).join(' ');
  const seg = (a: Pt, b: Pt, dash = false) =>
    `<line class="f-trait" x1="${r(a[0])}" y1="${r(a[1])}" x2="${r(b[0])}" y2="${r(b[1])}" stroke-width="2"${dash ? ' stroke-dasharray="5 4"' : ''}/>`;

  let body = '';
  // faces visibles légèrement teintées (aide à lire le volume)
  body += `<polygon class="f-fill-acc" fill-opacity="0.10" points="${poly([F[3], F[2], B[2], B[3]])}"/>`;
  body += `<polygon class="f-fill-acc" fill-opacity="0.2" points="${poly([F[1], B[1], B[2], F[2]])}"/>`;
  // arêtes cachées (pointillés) : celles qui partent du sommet arrière-bas-gauche
  body += seg(B[0], B[1], true) + seg(B[0], B[3], true) + seg(F[0], B[0], true);
  // arêtes visibles
  body += `<polygon class="f-trait" points="${poly(F)}" stroke-width="2"/>`;
  body += seg(F[3], B[3]) + seg(F[2], B[2]) + seg(F[1], B[1]) + seg(B[3], B[2]) + seg(B[2], B[1]);

  const u = spec.unite ?? 'cm';
  // dimensions
  body += txt((F[0][0] + F[1][0]) / 2, F[0][1] + 22, `${frNum(spec.longueur)} ${u}`, { size: 15, anchor: 'middle', weight: 'bold' });
  body += txt(F[0][0] - 9, (F[0][1] + F[3][1]) / 2 + 5, `${frNum(spec.hauteur)} ${u}`, { size: 15, anchor: 'end', weight: 'bold' });
  const mid: Pt = [(F[1][0] + B[1][0]) / 2, (F[1][1] + B[1][1]) / 2];
  body += txt(mid[0] + 10, mid[1] + 18, `${frNum(spec.largeur)} ${u}`, { size: 15, anchor: 'start', weight: 'bold' });
  return svgWrap({
    w: W,
    h: H,
    alt: spec.alt,
    titre: spec.titre ?? 'Pavé droit en perspective cavalière',
    type: 'solide-pave',
    body,
    maxWidth: Math.round(W * 1.4),
  });
}
