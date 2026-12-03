/**
 * Repère général (type `repere`) : droites y = ax + b, points nommés, lignes brisées, segments de lecture.
 * Généralise `repere-fonction` (qui reste disponible) ; échelles indépendantes possibles pour les grandeurs.
 */
import type { RepereFonctionSpec, RepereSpec } from './types';
import { arrowHead, frNumRond, overlap, r, svgWrap, textWidth, txt } from './util';
import type { Rect } from './util';
import { equation } from './repere';
import { pasAgreable } from './diagramme';

type P = [number, number];

const eps = 1e-9;

function clip(a: number, b: number, [x0, x1]: [number, number], [y0, y1]: [number, number]): [P, P] | null {
  let lo = x0;
  let hi = x1;
  if (a === 0) {
    if (b < y0 - eps || b > y1 + eps) return null;
  } else {
    const t1 = (y0 - b) / a;
    const t2 = (y1 - b) / a;
    lo = Math.max(lo, Math.min(t1, t2));
    hi = Math.min(hi, Math.max(t1, t2));
  }
  if (lo > hi) return null;
  return [[lo, a * lo + b], [hi, a * hi + b]];
}

/** Distance d'un point à une ligne brisée (unités du repère). */
export function distanceLigne(pt: P, ligne: P[]): number {
  let best = Infinity;
  for (let i = 0; i + 1 < ligne.length; i++) {
    const [a, b] = [ligne[i]!, ligne[i + 1]!];
    const d: P = [b[0] - a[0], b[1] - a[1]];
    const L2 = d[0] * d[0] + d[1] * d[1];
    const t = L2 === 0 ? 0 : Math.max(0, Math.min(1, ((pt[0] - a[0]) * d[0] + (pt[1] - a[1]) * d[1]) / L2));
    best = Math.min(best, Math.hypot(pt[0] - a[0] - t * d[0], pt[1] - a[1] - t * d[1]));
  }
  return best;
}

function pasAxe(spec: RepereSpec, axe: 'x' | 'y'): number {
  const [a, b] = spec.fenetre[axe];
  return spec.axes?.[axe]?.graduation ?? pasAgreable(b - a, 8);
}

export function validateRepereGeneral(spec: RepereSpec): string[] {
  const e: string[] = [];
  const [x0, x1] = spec.fenetre.x;
  const [y0, y1] = spec.fenetre.y;
  if (!(x0 < x1 && y0 < y1)) {
    e.push('Fenêtre invalide : il faut xmin < xmax et ymin < ymax.');
    return e;
  }
  for (const ax of ['x', 'y'] as const) {
    const g = spec.axes?.[ax]?.graduation;
    if (g !== undefined && !(g > 0)) e.push(`« axes.${ax}.graduation » doit être > 0.`);
    else if ((spec.fenetre[ax][1] - spec.fenetre[ax][0]) / pasAxe(spec, ax) > 24) e.push(`Trop de graduations sur l'axe ${ax} (max. 24).`);
  }
  const dr = spec.droites ?? [];
  const li = spec.lignes ?? [];
  const pt = spec.points ?? [];
  const le = spec.lectures ?? [];
  if (dr.length > 4) e.push('Au plus 4 droites.');
  if (li.length > 3) e.push('Au plus 3 lignes.');
  if (pt.length > 20) e.push('Au plus 20 points.');
  if (le.length > 4) e.push('Au plus 4 lectures.');
  const dansFenetre = (x: number, y: number) => x >= x0 - eps && x <= x1 + eps && y >= y0 - eps && y <= y1 + eps;
  const noms = new Map<string, 'droite' | 'ligne'>();
  const nom = (n: string | undefined, genre: 'droite' | 'ligne') => {
    if (!n) return;
    if (noms.has(n)) e.push(`Le nom « ${n} » est utilisé deux fois (droites et lignes).`);
    noms.set(n, genre);
  };
  dr.forEach((d, i) => {
    nom(d.nom, 'droite');
    if (!Number.isFinite(d.a + d.b)) e.push(`Droite ${i + 1} : coefficients invalides.`);
    else if (!clip(d.a, d.b, spec.fenetre.x, spec.fenetre.y) || Math.hypot(...(([p, q]) => [q[0] - p[0], q[1] - p[1]] as P)(clip(d.a, d.b, spec.fenetre.x, spec.fenetre.y)!)) < 1e-6)
      e.push(`Droite ${i + 1} (y = ${frNumRond(d.a)}x + ${frNumRond(d.b)}) : elle ne traverse pas la fenêtre.`);
  });
  li.forEach((l, i) => {
    nom(l.nom, 'ligne');
    if (l.points.length < 2) e.push(`Ligne ${i + 1} : au moins 2 points.`);
    l.points.forEach(([x, y]) => {
      if (!dansFenetre(x, y)) e.push(`Ligne ${i + 1} : le point (${frNumRond(x)} ; ${frNumRond(y)}) est hors de la fenêtre.`);
    });
  });
  const surTolerance = 1e-6 * (x1 - x0 + (y1 - y0));
  const surOk = (x: number, y: number, sur: string | undefined): boolean | 'inconnu' => {
    if (sur !== undefined) {
      const g = noms.get(sur);
      if (!g) return 'inconnu';
      if (g === 'droite') {
        const d = dr.find((q) => q.nom === sur)!;
        return Math.abs(y - (d.a * x + d.b)) <= 1e-6 * Math.max(1, Math.abs(y));
      }
      return distanceLigne([x, y], li.find((q) => q.nom === sur)!.points as P[]) <= surTolerance;
    }
    return dr.some((d) => Math.abs(y - (d.a * x + d.b)) <= 1e-6 * Math.max(1, Math.abs(y))) || li.some((l) => distanceLigne([x, y], l.points as P[]) <= surTolerance);
  };
  pt.forEach((p, i) => {
    const ou = `Point ${p.nom ?? i + 1}`;
    if (!dansFenetre(p.x, p.y)) e.push(`${ou} (${frNumRond(p.x)} ; ${frNumRond(p.y)}) : hors de la fenêtre.`);
    if (p.sur !== undefined) {
      const ok = surOk(p.x, p.y, p.sur);
      if (ok === 'inconnu') e.push(`${ou} : « sur: ${p.sur} » ne correspond à aucune droite ni ligne nommée.`);
      else if (!ok) e.push(`${ou} (${frNumRond(p.x)} ; ${frNumRond(p.y)}) n'est pas sur « ${p.sur} ».`);
    }
  });
  le.forEach((l, i) => {
    const ou = `Lecture ${i + 1} (${frNumRond(l.x)} ; ${frNumRond(l.y)})`;
    if (!dansFenetre(l.x, l.y)) e.push(`${ou} : hors de la fenêtre.`);
    if (l.sur === undefined && dr.length === 0 && li.length === 0) {
      e.push(`${ou} : aucune droite ni ligne sur laquelle lire.`);
      return;
    }
    const ok = surOk(l.x, l.y, l.sur);
    if (ok === 'inconnu') e.push(`${ou} : « sur: ${l.sur} » ne correspond à aucune droite ni ligne nommée.`);
    else if (!ok) e.push(`${ou} : le point lu n'est pas sur ${l.sur ? `« ${l.sur} »` : 'une droite ou une ligne de la figure'}.`);
  });
  return e;
}

const strokeAttrs = (style: 'plein' | 'pointille' | 'accent' | undefined, def: 'plein' | 'accent', w = 3) => {
  const s = style ?? def;
  if (s === 'accent') return `class="f-trait f-acc" stroke-width="${w}"`;
  if (s === 'pointille') return `class="f-trait" stroke-width="${w - 0.5}" stroke-dasharray="6 4"`;
  return `class="f-trait" stroke-width="${w - 0.5}"`;
};

export function renderRepereGeneral(spec: RepereSpec): string {
  const [x0, x1] = spec.fenetre.x;
  const [y0, y1] = spec.fenetre.y;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const ortho = spec.orthonorme !== false;
  const ux = ortho ? Math.min(250 / dx, 290 / dy) : 250 / dx;
  const uy = ortho ? ux : 190 / dy;
  const nomX = spec.axes?.x?.nom;
  const nomY = spec.axes?.y?.nom;
  const ML = 40;
  const MT = nomY ? 40 : 24;
  const pw = ux * dx;
  const ph = uy * dy;
  const MB = nomX ? 52 : 32;
  const W = Math.round(pw + ML + 36);
  const H = Math.round(ph + MT + MB);
  const X = (x: number) => ML + (x - x0) * ux;
  const Y = (y: number) => MT + (y1 - y) * uy;
  const ax = Math.min(Math.max(0, x0), x1);
  const ay = Math.min(Math.max(0, y0), y1);
  const stepX = pasAxe(spec, 'x');
  const stepY = pasAxe(spec, 'y');
  const ticks = (a: number, b: number, step: number) => {
    const out: number[] = [];
    for (let t = Math.ceil(a / step - eps) * step; t <= b + eps; t += step) out.push(Math.round(t / step) * step);
    return out;
  };
  const tx = ticks(x0, x1, stepX);
  const ty = ticks(y0, y1, stepY);
  const lectures = spec.lectures ?? [];
  const sameNum = (a: number, b: number) => Math.abs(a - b) < 1e-9;
  const skipX = (t: number) => lectures.some((l) => sameNum(l.x, t));
  const skipY = (t: number) => lectures.some((l) => sameNum(l.y, t));
  let body = '';
  if (spec.grille !== false) {
    for (const t of tx) body += `<line class="f-grille" x1="${r(X(t))}" y1="${r(Y(y0))}" x2="${r(X(t))}" y2="${r(Y(y1))}"/>`;
    for (const t of ty) body += `<line class="f-grille" x1="${r(X(x0))}" y1="${r(Y(t))}" x2="${r(X(x1))}" y2="${r(Y(t))}"/>`;
  }
  // axes
  body += `<line class="f-trait" x1="${r(X(x0))}" y1="${r(Y(ay))}" x2="${r(X(x1) + 8)}" y2="${r(Y(ay))}" stroke-width="1.8"/>` + arrowHead(X(x1) + 14, Y(ay), 0, 9);
  body += `<line class="f-trait" x1="${r(X(ax))}" y1="${r(Y(y0))}" x2="${r(X(ax))}" y2="${r(Y(y1) - 8)}" stroke-width="1.8"/>` + arrowHead(X(ax), Y(y1) - 14, -Math.PI / 2, 9);
  if (nomX) body += txt(X(x1) + 14, Y(ay) + 36, nomX, { size: 14, anchor: 'end', italic: true });
  else body += txt(X(x1) + 14, Y(ay) + 16, 'x', { size: 14, anchor: 'middle', italic: true });
  if (nomY) body += txt(X(ax) + 10, Y(y1) - 16, nomY, { size: 14, anchor: 'start', italic: true });
  else body += txt(X(ax) + 11, Y(y1) - 8, 'y', { size: 14, anchor: 'start', italic: true });
  const crossZero = x0 <= 0 && 0 <= x1 && y0 <= 0 && 0 <= y1;
  for (const t of tx) {
    if (crossZero && t === 0) continue;
    body += `<line class="f-trait" x1="${r(X(t))}" y1="${r(Y(ay) - 3.5)}" x2="${r(X(t))}" y2="${r(Y(ay) + 3.5)}" stroke-width="1.4"/>`;
    if (!skipX(t)) body += txt(X(t), Y(ay) + 17, frNumRond(t), { size: 13, anchor: 'middle', cls: 'f-halo' });
  }
  for (const t of ty) {
    if (crossZero && t === 0) continue;
    body += `<line class="f-trait" x1="${r(X(ax) - 3.5)}" y1="${r(Y(t))}" x2="${r(X(ax) + 3.5)}" y2="${r(Y(t))}" stroke-width="1.4"/>`;
    if (!skipY(t)) body += txt(X(ax) - 7, Y(t) + 4.5, frNumRond(t), { size: 13, anchor: 'end', cls: 'f-halo' });
  }
  if (crossZero) body += txt(X(ax) - 7, Y(ay) + 16, 'O', { size: 14, anchor: 'end', italic: true, cls: 'f-halo' });

  // obstacles pour les libellés
  const obstacles: Rect[] = [
    [X(x0) - 2, Y(ay) + 2, X(x1) + 4, Y(ay) + 24],
    [X(ax) - 44, Y(y1) - 6, X(ax) - 2, Y(y0) + 6],
  ];
  const segs: [P, P][] = [];
  // droites
  const droites = spec.droites ?? [];
  const lignes = spec.lignes ?? [];
  for (const d of droites) {
    const s = clip(d.a, d.b, spec.fenetre.x, spec.fenetre.y)!;
    const [p, q]: [P, P] = [[X(s[0][0]), Y(s[0][1])], [X(s[1][0]), Y(s[1][1])]];
    body += `<line ${strokeAttrs(d.style, 'accent')} x1="${r(p[0])}" y1="${r(p[1])}" x2="${r(q[0])}" y2="${r(q[1])}"/>`;
    segs.push([p, q]);
  }
  for (const l of lignes) {
    const pts = (l.points as P[]).map(([x, y]): P => [X(x), Y(y)]);
    body += `<polyline ${strokeAttrs(l.style, 'accent')} fill="none" points="${pts.map((q) => `${r(q[0])},${r(q[1])}`).join(' ')}"/>`;
    for (let i = 0; i + 1 < pts.length; i++) segs.push([pts[i]!, pts[i + 1]!]);
    if (l.marqueurs !== false) for (const q of pts) body += `<circle class="f-pt" cx="${r(q[0])}" cy="${r(q[1])}" r="3.8" stroke-width="1.4"/>`;
  }
  // lectures : pointillés, flèches dans le sens de la lecture
  for (const l of lectures) {
    const P0: P = [X(l.x), Y(l.y)];
    const fx: P = [X(l.x), Y(ay)];
    const fy: P = [X(ax), Y(l.y)];
    const [depart, arrivee]: [P, P] = (l.depuis ?? 'x') === 'x' ? [fx, fy] : [fy, fx];
    body += `<line class="f-trait" x1="${r(depart[0])}" y1="${r(depart[1])}" x2="${r(P0[0])}" y2="${r(P0[1])}" stroke-width="1.5" stroke-dasharray="4 3"/>`;
    body += `<line class="f-trait" x1="${r(P0[0])}" y1="${r(P0[1])}" x2="${r(arrivee[0])}" y2="${r(arrivee[1])}" stroke-width="1.5" stroke-dasharray="4 3"/>`;
    segs.push([depart, P0], [P0, arrivee]);
    for (const [a, b] of [[depart, P0], [P0, arrivee]] as [P, P][]) {
      const m: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 24) body += arrowHead(m[0] + (b[0] - a[0]) * 0.06, m[1] + (b[1] - a[1]) * 0.06, Math.atan2(b[1] - a[1], b[0] - a[0]), 8);
    }
    const lx = l.etiquettes?.x ?? frNumRond(l.x);
    const ly = l.etiquettes?.y ?? frNumRond(l.y);
    body += txt(fx[0], fx[1] + 17, lx, { size: 13, anchor: 'middle', weight: 'bold', cls: 'f-acc-txt f-halo' });
    body += txt(fy[0] - 7, fy[1] + 4.5, ly, { size: 13, anchor: 'end', weight: 'bold', cls: 'f-acc-txt f-halo' });
    body += `<circle class="f-pt" cx="${r(P0[0])}" cy="${r(P0[1])}" r="4.5" stroke-width="1.6"/>`;
    obstacles.push([P0[0] - 7, P0[1] - 7, P0[0] + 7, P0[1] + 7]);
  }
  // points
  const placed: Rect[] = [];
  const touche = (b: Rect): boolean => {
    if (b[0] < 2 || b[2] > W - 2 || b[1] < 2 || b[3] > H - 2) return true;
    if (obstacles.some((o) => overlap(b, o)) || placed.some((o) => overlap(b, o))) return true;
    for (const [p, q] of segs)
      for (let k = 0; k <= 60; k++) {
        const x = p[0] + ((q[0] - p[0]) * k) / 60;
        const y = p[1] + ((q[1] - p[1]) * k) / 60;
        if (x > b[0] - 2 && x < b[2] + 2 && y > b[1] - 2 && y < b[3] + 2) return true;
      }
    return false;
  };
  const place = (cx: number, cy: number, w: number, cands: P[], size: number): P => {
    for (const [ox, oy] of cands) {
      const bx = cx + ox;
      const by = cy + oy;
      const box: Rect = [bx - 2, by - size + 2, bx + w + 2, by + 4];
      if (!touche(box)) return [bx, by];
    }
    return [cx + cands[0]![0], cy + cands[0]![1]];
  };
  for (const p of spec.points ?? []) {
    const px = X(p.x);
    const py = Y(p.y);
    body += `<circle class="f-pt" cx="${r(px)}" cy="${r(py)}" r="4.5" stroke-width="1.6"/>`;
    obstacles.push([px - 7, py - 7, px + 7, py + 7]);
    const coord = p.coordonnees ? `(${frNumRond(p.x)} ; ${frNumRond(p.y)})` : '';
    const lab = p.nom && coord ? `${p.nom}${coord}` : (p.nom ?? coord);
    if (!lab) continue;
    const w = textWidth(lab, 14) + 2;
    const cands: P[] = [[9, -8], [9, 19], [-w - 9, -8], [-w - 9, 19], [-w / 2, -14], [-w / 2, 26], [9, 4], [-w - 9, 4]];
    const [lx, ly] = place(px, py, w, cands, 14);
    body += txt(lx, ly, lab, { size: 14, anchor: 'start', weight: 'bold', cls: 'f-halo' });
    placed.push([lx - 2, ly - 12, lx + w + 2, ly + 4]);
  }
  // noms des droites et des lignes
  for (const d of droites) {
    if (!d.nom) continue;
    const lab = equation({ a: d.a, b: d.b, nom: d.nom, forme: d.forme } as RepereFonctionSpec);
    const s = clip(d.a, d.b, spec.fenetre.x, spec.fenetre.y)!;
    const top = s[1][1] >= s[0][1] ? s[1] : s[0];
    const w = textWidth(lab, 15) + 4;
    const target: P = [X(top[0]), Y(top[1])];
    let best: { x: number; y: number; dd: number } | null = null;
    for (let x = X(x0) + 4; x + w <= X(x1) + 20; x += 6)
      for (let y = Y(y1) + 16; y <= Y(y0) - 6; y += 6) {
        const box: Rect = [x - 2, y - 16, x + w, y + 6];
        if (touche(box) || (X(ax) >= box[0] - 3 && X(ax) <= box[2] + 3) || (Y(ay) >= box[1] - 3 && Y(ay) <= box[3] + 3)) continue;
        const dd = Math.hypot(x + w / 2 - target[0], y - 6 - target[1]);
        if (!best || dd < best.dd) best = { x, y, dd };
      }
    // dans tous les cas, l'étiquette reste dans le cadre (marges de 4 px)
    const lx = Math.max(4, Math.min(best ? best.x : target[0] - w - 8, W - 4 - w));
    const ly = Math.max(18, Math.min(best ? best.y : target[1] + 16, H - 6));
    body += txt(lx, ly, lab, { size: 15, anchor: 'start', weight: 'bold', cls: 'f-acc-txt f-halo' });
    placed.push([lx - 2, ly - 16, lx + w, ly + 6]);
  }
  for (const l of lignes) {
    if (!l.nom) continue;
    const last = l.points[l.points.length - 1] as P;
    const w = textWidth(l.nom, 15) + 2;
    const [lx, ly] = place(X(last[0]), Y(last[1]), w, [[8, -10], [8, 20], [-w - 8, -10], [-w - 8, 20], [-w / 2, -16]], 15);
    body += txt(lx, ly, l.nom, { size: 15, anchor: 'start', weight: 'bold', cls: 'f-acc-txt f-halo' });
    placed.push([lx - 2, ly - 14, lx + w, ly + 4]);
  }
  return svgWrap({ w: W, h: H, alt: spec.alt, titre: spec.titre ?? 'Repère', type: 'repere', body, maxWidth: Math.round(W * 1.35) });
}
