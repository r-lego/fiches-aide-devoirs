import type { RepereFonctionSpec } from './types';
import { arrowHead, frNum, r, svgWrap, textWidth, txt } from './util';

type Pt = [number, number];

export function validateRepere(spec: RepereFonctionSpec): string[] {
  const e: string[] = [];
  const [x0, x1] = spec.fenetre.x;
  const [y0, y1] = spec.fenetre.y;
  if (!(x0 < x1 && y0 < y1)) e.push('Fenêtre invalide : il faut xmin < xmax et ymin < ymax.');
  if (![spec.a, spec.b].every(Number.isFinite)) e.push('Coefficients a et b invalides.');
  if ((spec.graduation ?? 1) <= 0) e.push('« graduation » doit être > 0.');
  else if ((x1 - x0) / (spec.graduation ?? 1) > 24 || (y1 - y0) / (spec.graduation ?? 1) > 24) e.push('Trop de graduations.');
  if (x0 < x1 && y0 < y1 && Number.isFinite(spec.a + spec.b)) {
    const seg = clipLine(spec);
    if (!seg || Math.hypot(seg[1][0] - seg[0][0], seg[1][1] - seg[0][1]) < 1e-6) e.push('La droite ne traverse pas la fenêtre.');
  }
  if (spec.points.length > 4) e.push('Au plus 4 points marqués.');
  for (const p of spec.points) {
    const y = spec.a * p.x + spec.b;
    if (p.y !== undefined && Math.abs(p.y - y) > 1e-9) e.push(`Le point (${p.x} ; ${p.y}) n'est pas sur la droite : y = ${r(y)} pour x = ${p.x}.`);
    if (p.x < x0 || p.x > x1 || y < y0 || y > y1) e.push(`Le point (${p.x} ; ${r(y)}) est hors de la fenêtre.`);
  }
  return e;
}

/** Segment de la droite y = ax + b contenu dans la fenêtre (coordonnées mathématiques). */
export function clipLine(spec: RepereFonctionSpec): [Pt, Pt] | null {
  const [x0, x1] = spec.fenetre.x;
  const [y0, y1] = spec.fenetre.y;
  let lo = x0;
  let hi = x1;
  if (spec.a === 0) {
    if (spec.b < y0 || spec.b > y1) return null;
  } else {
    const t1 = (y0 - spec.b) / spec.a;
    const t2 = (y1 - spec.b) / spec.a;
    lo = Math.max(lo, Math.min(t1, t2));
    hi = Math.min(hi, Math.max(t1, t2));
  }
  if (lo > hi) return null;
  return [[lo, spec.a * lo + spec.b], [hi, spec.a * hi + spec.b]];
}

export function equation(spec: RepereFonctionSpec): string {
  const { a, b } = spec;
  let t = '';
  if (a === 1) t = 'x';
  else if (a === -1) t = '−x';
  else if (a !== 0) t = `${frNum(a)}x`;
  if (b !== 0 || a === 0) {
    if (t === '') t = frNum(b);
    else t += ` ${b < 0 ? '−' : '+'} ${frNum(Math.abs(b))}`;
  }
  return spec.forme === 'droite' ? `(${spec.nom}) : y = ${t}` : `${spec.nom}(x) = ${t}`;
}

export function renderRepere(spec: RepereFonctionSpec): string {
  const [x0, x1] = spec.fenetre.x;
  const [y0, y1] = spec.fenetre.y;
  const step = spec.graduation ?? 1;
  const u = Math.min(236 / (x1 - x0), 290 / (y1 - y0)); // même échelle sur les deux axes : repère orthonormé
  const ML = 28;
  const MT = 22;
  const pw = u * (x1 - x0);
  const ph = u * (y1 - y0);
  const W = Math.round(pw + ML + 34);
  const H = Math.round(ph + MT + 30);
  const X = (x: number) => ML + (x - x0) * u;
  const Y = (y: number) => MT + (y1 - y) * u;
  const ax = Math.min(Math.max(0, x0), x1); // abscisse de l'axe vertical
  const ay = Math.min(Math.max(0, y0), y1);
  let body = '';
  // quadrillage léger
  const ticksX: number[] = [];
  for (let t = Math.ceil(x0 / step) * step; t <= x1 + 1e-9; t += step) ticksX.push(Math.round(t / step) * step);
  const ticksY: number[] = [];
  for (let t = Math.ceil(y0 / step) * step; t <= y1 + 1e-9; t += step) ticksY.push(Math.round(t / step) * step);
  for (const t of ticksX) body += `<line class="f-grille" x1="${r(X(t))}" y1="${r(Y(y0))}" x2="${r(X(t))}" y2="${r(Y(y1))}"/>`;
  for (const t of ticksY) body += `<line class="f-grille" x1="${r(X(x0))}" y1="${r(Y(t))}" x2="${r(X(x1))}" y2="${r(Y(t))}"/>`;
  // axes + flèches
  body += `<line class="f-trait" x1="${r(X(x0))}" y1="${r(Y(ay))}" x2="${r(X(x1) + 8)}" y2="${r(Y(ay))}" stroke-width="1.8"/>`;
  body += arrowHead(X(x1) + 14, Y(ay), 0, 9);
  body += `<line class="f-trait" x1="${r(X(ax))}" y1="${r(Y(y0))}" x2="${r(X(ax))}" y2="${r(Y(y1) - 8)}" stroke-width="1.8"/>`;
  body += arrowHead(X(ax), Y(y1) - 14, -Math.PI / 2, 9);
  body += txt(X(x1) + 14, Y(ay) + 16, 'x', { size: 14, anchor: 'middle', italic: true });
  body += txt(X(ax) + 11, Y(y1) - 8, 'y', { size: 14, anchor: 'start', italic: true });
  // graduations
  for (const t of ticksX) {
    if (t === 0) continue;
    body += `<line class="f-trait" x1="${r(X(t))}" y1="${r(Y(ay) - 3.5)}" x2="${r(X(t))}" y2="${r(Y(ay) + 3.5)}" stroke-width="1.4"/>`;
    body += txt(X(t), Y(ay) + 17, frNum(t), { size: 13, anchor: 'middle', cls: 'f-halo' });
  }
  for (const t of ticksY) {
    if (t === 0) continue;
    body += `<line class="f-trait" x1="${r(X(ax) - 3.5)}" y1="${r(Y(t))}" x2="${r(X(ax) + 3.5)}" y2="${r(Y(t))}" stroke-width="1.4"/>`;
    body += txt(X(ax) - 7, Y(t) + 4.5, frNum(t), { size: 13, anchor: 'end', cls: 'f-halo' });
  }
  if (ax === 0 && ay === 0 || (x0 <= 0 && 0 <= x1 && y0 <= 0 && 0 <= y1))
    body += txt(X(ax) + 7, Y(ay) + 16, 'O', { size: 14, anchor: 'start', italic: true, cls: 'f-halo' });
  // droite
  const seg = clipLine(spec)!;
  body += `<line class="f-trait f-acc" x1="${r(X(seg[0][0]))}" y1="${r(Y(seg[0][1]))}" x2="${r(X(seg[1][0]))}" y2="${r(Y(seg[1][1]))}" stroke-width="3"/>`;
  // points
  type Rect = [number, number, number, number];
  const obstacles: Rect[] = [
    [X(x0) - 2, Y(ay) + 2, X(x1) + 4, Y(ay) + 24], // graduations de l'axe des x
    [X(ax) - 42, Y(y1) - 6, X(ax) - 2, Y(y0) + 6], // graduations de l'axe des y
    [X(ax) + 2, Y(ay) + 2, X(ax) + 22, Y(ay) + 22], // « O »
  ];
  const segs: [Pt, Pt][] = [[[X(seg[0][0]), Y(seg[0][1])], [X(seg[1][0]), Y(seg[1][1])]]];
  for (const p of spec.points) {
    const y = spec.a * p.x + spec.b;
    const px = X(p.x);
    const py = Y(y);
    body += `<line class="f-trait" x1="${r(px)}" y1="${r(py)}" x2="${r(px)}" y2="${r(Y(ay))}" stroke-width="1.3" stroke-dasharray="3 3"/>`;
    body += `<line class="f-trait" x1="${r(px)}" y1="${r(py)}" x2="${r(X(ax))}" y2="${r(py)}" stroke-width="1.3" stroke-dasharray="3 3"/>`;
    segs.push([[px, py], [px, Y(ay)]], [[px, py], [X(ax), py]]);
    body += `<circle class="f-pt" cx="${r(px)}" cy="${r(py)}" r="4.5" stroke-width="1.6"/>`;
    const lab = `(${frNum(p.x)} ; ${frNum(Math.round(y * 1e6) / 1e6)})`;
    const down = spec.a >= 0;
    const lx = px + 9;
    const ly = down ? py + 19 : py - 9;
    body += txt(lx, ly, lab, { size: 14, anchor: 'start', weight: 'bold', cls: 'f-halo' });
    obstacles.push([lx - 2, ly - 15, lx + textWidth(lab, 14) + 4, ly + 5], [px - 7, py - 7, px + 7, py + 7]);
  }
  // nom de la droite : cherche un emplacement libre (hors droite, axes, graduations, autres libellés), proche du haut de la droite
  const eq = equation(spec);
  const ew = textWidth(eq, 15) + 4;
  const touche = (b: Rect) => {
    if (obstacles.some((o) => b[0] < o[2] && o[0] < b[2] && b[1] < o[3] && o[1] < b[3])) return true;
    if (X(ax) >= b[0] - 3 && X(ax) <= b[2] + 3) return true;
    if (Y(ay) >= b[1] - 3 && Y(ay) <= b[3] + 3) return true;
    for (const [p, q] of segs)
      for (let k = 0; k <= 80; k++) {
        const x = p[0] + ((q[0] - p[0]) * k) / 80;
        const y = p[1] + ((q[1] - p[1]) * k) / 80;
        if (x > b[0] - 3 && x < b[2] + 3 && y > b[1] - 3 && y < b[3] + 3) return true;
      }
    return false;
  };
  const top = seg[1][1] >= seg[0][1] ? seg[1] : seg[0];
  const target: Pt = [X(top[0]), Y(top[1])];
  let best: { x: number; y: number; d: number } | null = null;
  for (let x = X(x0) + 4; x + ew <= X(x1) + 20; x += 6)
    for (let y = Y(y1) + 16; y <= Y(y0) - 6; y += 6) {
      const box: Rect = [x - 2, y - 16, x + ew, y + 6];
      if (touche(box)) continue;
      const d = Math.hypot(x + ew / 2 - target[0], y - 6 - target[1]);
      if (!best || d < best.d) best = { x, y, d };
    }
  // dans tous les cas, l'étiquette reste dans le cadre (marges de 4 px)
  const lx = Math.max(4, Math.min(best ? best.x : target[0] - ew - 8, W - 4 - ew));
  const ly = Math.max(18, Math.min(best ? best.y : target[1] + 16, H - 6));
  body += txt(lx, ly, eq, { size: 15, anchor: 'start', weight: 'bold', cls: 'f-acc-txt f-halo' });
  return svgWrap({
    w: W,
    h: H,
    alt: spec.alt,
    titre: spec.titre ?? `Représentation graphique de ${equation(spec)}`,
    type: 'repere-fonction',
    body,
    maxWidth: Math.round(W * 1.35),
  });
}
