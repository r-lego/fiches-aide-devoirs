/**
 * Figure plane générale (type `geometrie`) : points nommés par coordonnées, éléments, codages, libellés.
 * Repère caché orthonormé (y vers le haut) ; le SVG est calculé à l'échelle, donc fidèle aux coordonnées.
 */
import type { GeometrieSpec } from './types';
import { esc, overlap, r, svgWrap, textWidth, txt } from './util';
import type { Rect } from './util';

type P = [number, number];
type AngleRef = { en: string; entre: [string, string] };
type Pair = [string, string];

const pts = (spec: GeometrieSpec) => spec.points as Record<string, P>;
const deg = (rad: number) => (rad * 180) / Math.PI;

/** Angle (degrés, entre 0 et 180) en `en` entre les demi-droites vers `entre[0]` et `entre[1]`. NaN si impossible. */
export function angleAt(spec: GeometrieSpec, a: AngleRef): number {
  const p = pts(spec);
  const O = p[a.en];
  const A = p[a.entre[0]];
  const B = p[a.entre[1]];
  if (!O || !A || !B) return NaN;
  const u: P = [A[0] - O[0], A[1] - O[1]];
  const v: P = [B[0] - O[0], B[1] - O[1]];
  const nu = Math.hypot(...u);
  const nv = Math.hypot(...v);
  if (nu < 1e-12 || nv < 1e-12) return NaN;
  return deg(Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / (nu * nv)))));
}

/** Longueur (unités abstraites) du segment [de, a] ; NaN si un point est inconnu. */
export function segLength(spec: GeometrieSpec, de: string, a: string): number {
  const p = pts(spec);
  return p[de] && p[a] ? Math.hypot(p[de][0] - p[a][0], p[de][1] - p[a][1]) : NaN;
}

/** Valeur numérique d'un libellé de longueur (« 4 cm », « 2,5 », « AB = 3 cm ») ; null pour « ? », « x », etc. */
export function longueurNumerique(texte: string): number | null {
  const m = /^\s*(?:[\p{L}'’]+\s*=\s*)?(\d+(?:[.,]\d+)?)\s*[\p{L}]*\s*$/u.exec(texte);
  return m ? Number(m[1]!.replace(',', '.')) : null;
}

export function validateGeometrie(spec: GeometrieSpec): string[] {
  const e: string[] = [];
  const p = pts(spec);
  const noms = Object.keys(p);
  if (noms.length === 0) e.push('Au moins un point est nécessaire.');
  if (noms.length > 26) e.push('Trop de points (max. 26).');
  for (const n of noms) if (!p[n]!.every(Number.isFinite)) e.push(`Point ${n} : coordonnées invalides.`);
  const known = (n: string, ou: string): boolean => {
    if (p[n]) return true;
    e.push(`${ou} : point « ${n} » inconnu.`);
    return false;
  };
  const same = (a: string, b: string) => p[a] && p[b] && Math.hypot(p[a]![0] - p[b]![0], p[a]![1] - p[b]![1]) < 1e-9;
  const seg = (a: string, b: string, ou: string): boolean => {
    if (!known(a, ou) || !known(b, ou)) return false;
    if (same(a, b)) {
      e.push(`${ou} : les points ${a} et ${b} sont confondus.`);
      return false;
    }
    return true;
  };
  for (const n of spec.nomsCaches ?? []) known(n, 'nomsCaches');
  for (const n of spec.pointsInvisibles ?? []) known(n, 'pointsInvisibles');
  for (const s of spec.segments ?? []) seg(s.de, s.a, `Segment [${s.de}${s.a}]`);
  for (const d of spec.droites ?? []) {
    if (!seg(d.par[0], d.par[1], `Droite (${d.par[0]}${d.par[1]})`)) continue;
    const [A, B] = [p[d.par[0]]!, p[d.par[1]]!];
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    for (const c of d.contient ?? []) {
      if (!known(c, `Droite (${d.par[0]}${d.par[1]})`)) continue;
      const C = p[c]!;
      const dist = Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])) / L;
      if (dist > 1e-6 * Math.max(1, L)) e.push(`Le point ${c} n'est pas sur la droite (${d.par[0]}${d.par[1]}).`);
    }
  }
  for (const d of spec.demiDroites ?? []) seg(d.origine, d.par, `Demi-droite [${d.origine}${d.par})`);
  for (const pg of spec.polygones ?? []) {
    if (pg.sommets.length < 3) e.push('Un polygone a au moins 3 sommets.');
    pg.sommets.forEach((s, i) => seg(s, pg.sommets[(i + 1) % pg.sommets.length]!, `Polygone ${pg.sommets.join('')}`));
  }
  for (const c of spec.cercles ?? []) {
    const nom = `Cercle de centre ${c.centre}`;
    if (!known(c.centre, nom)) continue;
    if ((c.rayon === undefined) === (c.par === undefined)) {
      e.push(`${nom} : donner soit « rayon », soit « par » (point du cercle).`);
      continue;
    }
    let R = c.rayon ?? NaN;
    if (c.par !== undefined) {
      if (!known(c.par, nom)) continue;
      R = segLength(spec, c.centre, c.par);
    }
    if (!(R > 0)) {
      e.push(`${nom} : rayon > 0 attendu.`);
      continue;
    }
    for (const q of c.contient ?? []) {
      if (!known(q, nom)) continue;
      const d = segLength(spec, c.centre, q);
      if (Math.abs(d - R) > 0.01 * R) e.push(`${nom} : le point ${q} n'est pas sur le cercle (distance ${r(d)} au lieu de ${r(R)}).`);
    }
  }
  for (const a of spec.arcs ?? []) {
    const nom = `Arc de centre ${a.centre}`;
    if (known(a.centre, nom) && known(a.de, nom) && known(a.a, nom) && (same(a.centre, a.de) || same(a.centre, a.a))) e.push(`${nom} : centre confondu avec une extrémité.`);
  }
  const angleOk = (a: AngleRef, ou: string): boolean => {
    if (![a.en, ...a.entre].every((n) => known(n, ou))) return false;
    if (Number.isNaN(angleAt(spec, a))) {
      e.push(`${ou} : angle indéfini (points confondus).`);
      return false;
    }
    return true;
  };
  for (const a of spec.anglesDroits ?? []) {
    const ou = `Angle droit en ${a.en}`;
    if (!angleOk(a, ou)) continue;
    const v = angleAt(spec, a);
    if (Math.abs(v - 90) > 0.5) e.push(`${ou} (${a.entre[0]}${a.en}${a.entre[1]}) : l'angle mesure ${r(v)}°, il n'est pas droit.`);
  }
  for (const g of spec.segmentsEgaux ?? []) {
    if (!(g.marque >= 1 && g.marque <= 3)) e.push('Segments égaux : « marque » doit valoir 1, 2 ou 3.');
    if (g.segments.length < 2) e.push('Segments égaux : au moins deux segments.');
    const L = g.segments.map(([a, b]) => (seg(a, b, `Segments égaux [${a}${b}]`) ? segLength(spec, a, b) : NaN));
    const ref = L[0]!;
    g.segments.forEach(([a, b], i) => {
      if (!Number.isNaN(L[i]!) && !Number.isNaN(ref) && Math.abs(L[i]! - ref) > 0.01 * ref)
        e.push(`Segments codés égaux : [${a}${b}] mesure ${r(L[i]!)} mais [${g.segments[0]![0]}${g.segments[0]![1]}] mesure ${r(ref)}.`);
    });
  }
  for (const g of spec.anglesEgaux ?? []) {
    if (!(g.marque >= 1 && g.marque <= 3)) e.push('Angles égaux : « marque » doit valoir 1, 2 ou 3.');
    if (g.angles.length < 2) e.push('Angles égaux : au moins deux angles.');
    const v = g.angles.map((a) => (angleOk(a, `Angle égal en ${a.en}`) ? angleAt(spec, a) : NaN));
    g.angles.forEach((a, i) => {
      if (!Number.isNaN(v[i]!) && !Number.isNaN(v[0]!) && Math.abs(v[i]! - v[0]!) > 1)
        e.push(`Angles codés égaux : l'angle en ${a.en} mesure ${r(v[i]!)}° mais le premier mesure ${r(v[0]!)}°.`);
    });
  }
  for (const a of spec.angles ?? []) {
    if (!angleOk(a, `Angle en ${a.en}`)) continue;
    if (typeof a.mesure === 'number') {
      const v = angleAt(spec, a);
      if (Math.abs(v - a.mesure) > 1) e.push(`Angle en ${a.en} : la figure montre ${r(v)}° mais « ${a.mesure}° » est affiché.`);
    }
  }
  for (const g of spec.parallelismes ?? []) {
    if (!(g.marque >= 1 && g.marque <= 2)) e.push('Parallélisme : « marque » doit valoir 1 ou 2.');
    if (g.segments.length < 2) e.push('Parallélisme : au moins deux segments.');
    const ok = g.segments.filter(([a, b]) => seg(a, b, `Parallélisme [${a}${b}]`));
    if (ok.length >= 2) {
      const dir = ([a, b]: Pair): P => [p[b]![0] - p[a]![0], p[b]![1] - p[a]![1]];
      const d0 = dir(ok[0]!);
      for (const s of ok.slice(1)) {
        const d = dir(s);
        const sin = Math.abs(d0[0] * d[1] - d0[1] * d[0]) / (Math.hypot(...d0) * Math.hypot(...d));
        if (deg(Math.asin(Math.min(1, sin))) > 0.5) e.push(`Parallélisme : [${s[0]}${s[1]}] n'est pas parallèle à [${ok[0]![0]}${ok[0]![1]}].`);
      }
    }
  }
  // longueurs affichées proportionnelles aux longueurs dessinées (les « ? » et inconnues sont ignorées)
  const k: { v: number; txt: string }[] = [];
  for (const l of spec.longueurs ?? []) {
    if (!seg(l.de, l.a, `Longueur [${l.de}${l.a}]`)) continue;
    const v = longueurNumerique(l.texte);
    if (v !== null) k.push({ v: v / segLength(spec, l.de, l.a), txt: `[${l.de}${l.a}] = ${l.texte}` });
  }
  if (k.length >= 2) {
    const ref = k[0]!;
    for (const x of k.slice(1))
      if (Math.abs(x.v / ref.v - 1) > 0.02) e.push(`Longueurs non proportionnelles au dessin : ${x.txt} et ${ref.txt} (écart ${r(Math.abs(x.v / ref.v - 1) * 100)} %).`);
  }
  return e;
}

// ------------------------------------------------------------------------------------------------ rendu

const SIZE = 16;
const POINT_SIZE = 17;
type Style = 'plein' | 'pointille' | 'accent';
const attrsStyle = (s: Style | undefined): string => {
  if (s === 'accent') return 'class="f-trait f-acc" stroke-width="3"';
  if (s === 'pointille') return 'class="f-trait" stroke-width="2" stroke-dasharray="6 4"';
  return 'class="f-trait" stroke-width="2"';
};

const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]];
const norm = (v: P): P => {
  const n = Math.hypot(v[0], v[1]) || 1;
  return [v[0] / n, v[1] / n];
};

/** Portion de la droite (O + t·d) dans le rectangle [x0, y0, x1, y1] ; t ≥ tMin. */
function clipRay(O: P, d: P, rect: Rect, tMin: number): [P, P] | null {
  let lo = tMin;
  let hi = Infinity;
  const axes: [number, number, number, number][] = [
    [O[0], d[0], rect[0], rect[2]],
    [O[1], d[1], rect[1], rect[3]],
  ];
  for (const [o, dd, a, b] of axes) {
    if (Math.abs(dd) < 1e-12) {
      if (o < a - 1e-9 || o > b + 1e-9) return null;
    } else {
      const t1 = (a - o) / dd;
      const t2 = (b - o) / dd;
      lo = Math.max(lo, Math.min(t1, t2));
      hi = Math.min(hi, Math.max(t1, t2));
    }
  }
  if (!(lo < hi) || !Number.isFinite(hi)) return null;
  return [[O[0] + d[0] * lo, O[1] + d[1] * lo], [O[0] + d[0] * hi, O[1] + d[1] * hi]];
}

export interface GeometrieLayout {
  frame: Rect; // en unités
  scale: number;
  W: number;
  H: number;
}

export function geometrieLayout(spec: GeometrieSpec): GeometrieLayout {
  const p = pts(spec);
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  const add = (x: number, y: number) => {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  };
  for (const n of Object.keys(p)) add(...p[n]!);
  for (const c of spec.cercles ?? []) {
    const C = p[c.centre];
    if (!C) continue;
    const R = c.rayon ?? (c.par && p[c.par] ? Math.hypot(...sub(p[c.par]!, C)) : 0);
    add(C[0] - R, C[1] - R);
    add(C[0] + R, C[1] + R);
  }
  for (const a of spec.arcs ?? []) {
    const C = p[a.centre];
    const A = p[a.de];
    if (!C || !A) continue;
    const R = Math.hypot(...sub(A, C));
    // l'arc n'est pas forcément un cercle entier : on borne par les extrémités et les points cardinaux balayés
    const B = p[a.a];
    if (!B) continue;
    const t0 = Math.atan2(A[1] - C[1], A[0] - C[0]);
    const t1 = Math.atan2(B[1] - C[1], B[0] - C[0]);
    const horaire = a.sens === 'horaire';
    const delta = horaire ? (((t0 - t1) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) : (((t1 - t0) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    for (let i = 0; i <= 24; i++) {
      const t = t0 + (horaire ? -1 : 1) * (delta * i) / 24;
      add(C[0] + R * Math.cos(t), C[1] + R * Math.sin(t));
    }
  }
  if (!Number.isFinite(x0)) {
    x0 = y0 = 0;
    x1 = y1 = 1;
  }
  const w = Math.max(x1 - x0, 1e-6);
  const h = Math.max(y1 - y0, 1e-6);
  let frame: Rect;
  if (spec.afficherGrille) {
    frame = [Math.floor(x0 - 0.5), Math.floor(y0 - 0.5), Math.ceil(x1 + 0.5), Math.ceil(y1 + 0.5)];
  } else {
    const pad = Math.max(0.12 * Math.max(w, h), 1e-6);
    frame = [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
  }
  const fw = frame[2] - frame[0];
  const fh = frame[3] - frame[1];
  const scale = Math.min(300 / fw, 270 / fh);
  const M = 30;
  return { frame, scale, W: fw * scale + 2 * M, H: fh * scale + 2 * M };
}

export function renderGeometrie(spec: GeometrieSpec): string {
  const p = pts(spec);
  const L = geometrieLayout(spec);
  const M = 30;
  const { frame, scale: s } = L;
  const X = (x: number) => M + (x - frame[0]) * s;
  const Y = (y: number) => M + (frame[3] - y) * s;
  const px = (n: string): P => [X(p[n]![0]), Y(p[n]![1])];
  const unitDir = (a: string, b: string): P => norm([p[b]![0] - p[a]![0], -(p[b]![1] - p[a]![1])]); // en px (y vers le bas)

  /** Polylignes en px des éléments dessinés (pour éviter les collisions de libellés). */
  const polys: P[][] = [];
  const bodyParts: string[] = [];
  const front: string[] = []; // codages et textes (au-dessus)
  const invisibles = new Set(spec.pointsInvisibles ?? []);
  const vertices = Object.keys(p).filter((n) => !invisibles.has(n));
  const centroid: P = [
    vertices.reduce((t, n) => t + px(n)[0], 0) / vertices.length,
    vertices.reduce((t, n) => t + px(n)[1], 0) / vertices.length,
  ];
  const nbrs = new Map<string, P[]>(); // directions (px) partant de chaque point
  const addNbr = (n: string, d: P) => nbrs.set(n, [...(nbrs.get(n) ?? []), norm(d)]);
  const link = (a: string, b: string) => {
    addNbr(a, [px(b)[0] - px(a)[0], px(b)[1] - px(a)[1]]);
    addNbr(b, [px(a)[0] - px(b)[0], px(a)[1] - px(b)[1]]);
  };
  const frameRect: Rect = frame;

  // quadrillage
  if (spec.afficherGrille) {
    for (let x = frame[0]; x <= frame[2] + 1e-9; x++) bodyParts.push(`<line class="f-grille" x1="${r(X(x))}" y1="${r(Y(frame[1]))}" x2="${r(X(x))}" y2="${r(Y(frame[3]))}"/>`);
    for (let y = frame[1]; y <= frame[3] + 1e-9; y++) bodyParts.push(`<line class="f-grille" x1="${r(X(frame[0]))}" y1="${r(Y(y))}" x2="${r(X(frame[2]))}" y2="${r(Y(y))}"/>`);
    bodyParts.push(`<rect class="f-grille" fill="none" x="${r(X(frame[0]))}" y="${r(Y(frame[3]))}" width="${r((frame[2] - frame[0]) * s)}" height="${r((frame[3] - frame[1]) * s)}" stroke-opacity="0.4"/>`);
  }
  // polygones
  for (const pg of spec.polygones ?? []) {
    const ps = pg.sommets.map(px);
    if (pg.remplir) bodyParts.push(`<polygon class="f-fill-acc" fill-opacity="0.12" stroke="none" points="${ps.map((q) => `${r(q[0])},${r(q[1])}`).join(' ')}"/>`);
    bodyParts.push(`<polygon ${attrsStyle(pg.style)} points="${ps.map((q) => `${r(q[0])},${r(q[1])}`).join(' ')}"/>`);
    ps.forEach((q, i) => polys.push([q, ps[(i + 1) % ps.length]!]));
    pg.sommets.forEach((n, i) => link(n, pg.sommets[(i + 1) % pg.sommets.length]!));
  }
  // cercles
  for (const c of spec.cercles ?? []) {
    const C = px(c.centre);
    const R = (c.rayon ?? Math.hypot(...sub(p[c.par!]!, p[c.centre]!))) * s;
    bodyParts.push(`<circle ${attrsStyle(c.style)} cx="${r(C[0])}" cy="${r(C[1])}" r="${r(R)}"/>`);
    const sample: P[] = [];
    for (let i = 0; i <= 96; i++) sample.push([C[0] + R * Math.cos((i / 96) * 2 * Math.PI), C[1] + R * Math.sin((i / 96) * 2 * Math.PI)]);
    polys.push(sample);
    for (const q of [c.par, ...(c.contient ?? [])]) if (q && p[q]) addNbr(q, [C[0] - px(q)[0], C[1] - px(q)[1]]);
  }
  // arcs
  for (const a of spec.arcs ?? []) {
    const C = px(a.centre);
    const A = px(a.de);
    const B = px(a.a);
    const R = Math.hypot(A[0] - C[0], A[1] - C[1]);
    const tA = Math.atan2(-(A[1] - C[1]), A[0] - C[0]); // angles « mathématiques »
    const tB = Math.atan2(-(B[1] - C[1]), B[0] - C[0]);
    const horaire = a.sens === 'horaire';
    const delta = horaire ? (((tA - tB) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) : (((tB - tA) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const E: P = [C[0] + R * Math.cos(tB), C[1] - R * Math.sin(tB)];
    bodyParts.push(`<path ${attrsStyle(a.style)} d="M${r(A[0])},${r(A[1])} A${r(R)},${r(R)} 0 ${delta > Math.PI ? 1 : 0} ${horaire ? 1 : 0} ${r(E[0])},${r(E[1])}"/>`);
    const sample: P[] = [];
    for (let i = 0; i <= 48; i++) {
      const t = tA + (horaire ? -1 : 1) * (delta * i) / 48;
      sample.push([C[0] + R * Math.cos(t), C[1] - R * Math.sin(t)]);
    }
    polys.push(sample);
    addNbr(a.de, [C[0] - A[0], C[1] - A[1]]);
  }
  // segments
  for (const sg of spec.segments ?? []) {
    const [A, B] = [px(sg.de), px(sg.a)];
    bodyParts.push(`<line ${attrsStyle(sg.style)} x1="${r(A[0])}" y1="${r(A[1])}" x2="${r(B[0])}" y2="${r(B[1])}"/>`);
    polys.push([A, B]);
    link(sg.de, sg.a);
  }
  // droites et demi-droites (prolongées jusqu'au cadre)
  const lineEnds: { nom?: string; a: P; b: P }[] = [];
  for (const d of spec.droites ?? []) {
    const O = p[d.par[0]]!;
    const dir = sub(p[d.par[1]]!, O);
    const cl = clipRay(O, dir, frameRect, -Infinity);
    if (!cl) continue;
    const [A, B] = [[X(cl[0][0]), Y(cl[0][1])] as P, [X(cl[1][0]), Y(cl[1][1])] as P];
    bodyParts.push(`<line ${attrsStyle(d.style)} x1="${r(A[0])}" y1="${r(A[1])}" x2="${r(B[0])}" y2="${r(B[1])}"/>`);
    polys.push([A, B]);
    lineEnds.push({ nom: d.nom, a: A, b: B });
    for (const n of [...d.par, ...(d.contient ?? [])]) {
      const u = unitDir(d.par[0], d.par[1]);
      addNbr(n, u);
      addNbr(n, [-u[0], -u[1]]);
    }
  }
  for (const d of spec.demiDroites ?? []) {
    const O = p[d.origine]!;
    const cl = clipRay(O, sub(p[d.par]!, O), frameRect, 0);
    if (!cl) continue;
    const [A, B] = [[X(cl[0][0]), Y(cl[0][1])] as P, [X(cl[1][0]), Y(cl[1][1])] as P];
    bodyParts.push(`<line ${attrsStyle(d.style)} x1="${r(A[0])}" y1="${r(A[1])}" x2="${r(B[0])}" y2="${r(B[1])}"/>`);
    polys.push([A, B]);
    addNbr(d.origine, unitDir(d.origine, d.par));
  }

  // ---- échantillons des tracés pour les collisions
  const samples: P[] = [];
  for (const pl of polys)
    for (let i = 0; i + 1 < pl.length; i++) {
      const [a, b] = [pl[i]!, pl[i + 1]!];
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3));
      for (let k = 0; k <= n; k++) samples.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
    }
  const dots: P[] = vertices.map(px);
  const boxes: Rect[] = [];
  const hits = (b: Rect, ignoreDot?: P): number => {
    let c = 0;
    for (const q of samples) if (q[0] > b[0] - 1.5 && q[0] < b[2] + 1.5 && q[1] > b[1] - 1.5 && q[1] < b[3] + 1.5) c++;
    for (const q of dots) if (q !== ignoreDot && q[0] > b[0] - 3 && q[0] < b[2] + 3 && q[1] > b[1] - 3 && q[1] < b[3] + 3) c += 20;
    for (const o of boxes) if (overlap(b, [o[0] - 2, o[1] - 2, o[2] + 2, o[3] + 2])) c += 40;
    if (b[0] < 2 || b[1] < 2 || b[2] > L.W - 2 || b[3] > L.H - 2) c += 30;
    return c;
  };
  const textBox = (cx: number, cy: number, w: number, size: number): Rect => [cx - w / 2, cy - size * 0.62, cx + w / 2, cy + size * 0.42];

  // ---- noms des points : à l'extérieur de la figure
  const cacher = new Set(spec.nomsCaches ?? []);
  for (const n of vertices) {
    if (cacher.has(n)) continue;
    const P0 = px(n);
    const dirs = nbrs.get(n) ?? [];
    let pref: P = [0, 0];
    for (const d of dirs) pref = [pref[0] - d[0], pref[1] - d[1]];
    const away = norm(sub(P0, centroid));
    if (Math.hypot(...pref) < 0.35) {
      // pas de côté privilégié (point sur un trait droit ou isolé) : perpendiculaire au trait, côté extérieur
      if (dirs.length) {
        const t = dirs[0]!;
        const nrm: P = [-t[1], t[0]];
        pref = nrm[0] * away[0] + nrm[1] * away[1] >= 0 ? nrm : [-nrm[0], -nrm[1]];
      } else pref = away;
    } else pref = norm(pref);
    const w = textWidth(n, POINT_SIZE) + 2;
    const h0 = Math.atan2(pref[1], pref[0]);
    let best: { c: P; score: number } | null = null;
    for (let k = 0; k <= 16; k++) {
      for (const sg of k === 0 ? [1] : [1, -1]) {
        const th = h0 + sg * k * (Math.PI / 12);
        const [cx, cy] = [Math.cos(th), Math.sin(th)];
        const dist = (w / 2) * Math.abs(cx) + (POINT_SIZE * 0.5) * Math.abs(cy) + 7;
        const c: P = [P0[0] + cx * dist, P0[1] + cy * dist];
        const score = hits(textBox(c[0], c[1], w, POINT_SIZE), P0) * 10 + k;
        if (!best || score < best.score) best = { c, score };
      }
      if (best && best.score < 1) break;
    }
    const c = best!.c;
    boxes.push(textBox(c[0], c[1], w, POINT_SIZE));
    front.push(txt(c[0], c[1] + POINT_SIZE * 0.34, n, { size: POINT_SIZE, anchor: 'middle', weight: 'bold', cls: 'f-halo' }));
  }

  // ---- libellés de droites et de cercles
  const place = (cands: P[], w: number, size: number): P => {
    let best: { c: P; score: number } | null = null;
    for (const c of cands) {
      const sc = hits(textBox(c[0], c[1], w, size));
      if (!best || sc < best.score) best = { c, score: sc };
      if (sc === 0) break;
    }
    return best!.c;
  };
  for (const d of lineEnds) {
    if (!d.nom) continue;
    const lab = d.nom;
    const w = textWidth(lab, SIZE) + 2;
    const dir = norm(sub(d.b, d.a));
    const nrm: P = [-dir[1], dir[0]];
    const cands: P[] = [];
    for (const along of [18, 46, 80]) for (const side of [1, -1]) for (const end of [d.b, d.a]) {
      const sg = end === d.b ? -1 : 1;
      cands.push([end[0] + sg * dir[0] * along + side * nrm[0] * 13, end[1] + sg * dir[1] * along + side * nrm[1] * 13]);
    }
    const c = place(cands, w, SIZE);
    boxes.push(textBox(c[0], c[1], w, SIZE));
    front.push(txt(c[0], c[1] + SIZE * 0.34, lab, { size: SIZE, anchor: 'middle', italic: true, cls: 'f-halo' }));
  }
  for (const c0 of spec.cercles ?? []) {
    if (!c0.nom) continue;
    const C = px(c0.centre);
    const R = (c0.rayon ?? Math.hypot(...sub(p[c0.par!]!, p[c0.centre]!))) * s;
    const w = textWidth(c0.nom, SIZE) + 2;
    const cands: P[] = [];
    for (let k = 0; k < 24; k++) {
      const th = (-Math.PI / 4) + (k * Math.PI) / 12;
      cands.push([C[0] + (R + 14 + w / 3) * Math.cos(th), C[1] + (R + 14) * Math.sin(th)]);
    }
    const c = place(cands, w, SIZE);
    boxes.push(textBox(c[0], c[1], w, SIZE));
    front.push(txt(c[0], c[1] + SIZE * 0.34, c0.nom, { size: SIZE, anchor: 'middle', italic: true, cls: 'f-halo' }));
  }

  // ---- codages
  for (const a of spec.anglesDroits ?? []) {
    const O = px(a.en);
    const u = unitDir(a.en, a.entre[0]);
    const v = unitDir(a.en, a.entre[1]);
    const legs = Math.min(Math.hypot(...sub(px(a.entre[0]), O)), Math.hypot(...sub(px(a.entre[1]), O)));
    const q = Math.max(8, Math.min(14, legs * 0.3));
    front.push(`<path class="f-trait" stroke-width="1.6" d="M${r(O[0] + u[0] * q)},${r(O[1] + u[1] * q)} L${r(O[0] + (u[0] + v[0]) * q)},${r(O[1] + (u[1] + v[1]) * q)} L${r(O[0] + v[0] * q)},${r(O[1] + v[1] * q)}"/>`);
  }
  const arcAngle = (a: AngleRef, count: number, rho: number): { rho: number; bis: P } => {
    const O = px(a.en);
    const u = unitDir(a.en, a.entre[0]);
    const v = unitDir(a.en, a.entre[1]);
    const tu = Math.atan2(u[1], u[0]);
    const tv = Math.atan2(v[1], v[0]);
    let dl = tv - tu;
    while (dl > Math.PI) dl -= 2 * Math.PI;
    while (dl <= -Math.PI) dl += 2 * Math.PI;
    for (let i = 0; i < count; i++) {
      const R = rho + i * 4.5;
      const S: P = [O[0] + R * Math.cos(tu), O[1] + R * Math.sin(tu)];
      const E: P = [O[0] + R * Math.cos(tv), O[1] + R * Math.sin(tv)];
      front.push(`<path class="f-trait" stroke-width="1.6" d="M${r(S[0])},${r(S[1])} A${r(R)},${r(R)} 0 0 ${dl > 0 ? 1 : 0} ${r(E[0])},${r(E[1])}"/>`);
    }
    const tm = tu + dl / 2;
    return { rho: rho + (count - 1) * 4.5, bis: [Math.cos(tm), Math.sin(tm)] };
  };
  const rhoFor = (a: AngleRef, base: number): number => {
    const O = px(a.en);
    const legs = Math.min(Math.hypot(...sub(px(a.entre[0]), O)), Math.hypot(...sub(px(a.entre[1]), O)));
    return Math.max(12, Math.min(base, legs * 0.45));
  };
  for (const g of spec.anglesEgaux ?? []) for (const a of g.angles) arcAngle(a, g.marque, rhoFor(a, 22));
  for (const a of spec.angles ?? []) {
    const rho = rhoFor(a, 26);
    const { rho: outer, bis } = arcAngle(a, 1, rho);
    const lab = a.mesure !== undefined ? (a.mesure === '?' ? '?' : `${String(a.mesure).replace('.', ',')}°`) : a.nom;
    if (!lab) continue;
    const O = px(a.en);
    const w = textWidth(lab, 15) + 2;
    const cands: P[] = [];
    for (const extra of [10, 18, 28]) {
      const dist = outer + extra + (w / 2) * Math.abs(bis[0]) + 6 * Math.abs(bis[1]);
      cands.push([O[0] + bis[0] * dist, O[1] + bis[1] * dist]);
    }
    const c = place(cands, w, 15);
    boxes.push(textBox(c[0], c[1], w, 15));
    front.push(txt(c[0], c[1] + 5, lab, { size: 15, anchor: 'middle', cls: 'f-halo' }));
  }
  const mid = (a: string, b: string): P => [(px(a)[0] + px(b)[0]) / 2, (px(a)[1] + px(b)[1]) / 2];
  for (const g of spec.segmentsEgaux ?? [])
    for (const [a, b] of g.segments) {
      const m = mid(a, b);
      const d = unitDir(a, b);
      const n: P = [-d[1], d[0]];
      for (let i = 0; i < g.marque; i++) {
        const off = (i - (g.marque - 1) / 2) * 5;
        const c: P = [m[0] + d[0] * off, m[1] + d[1] * off];
        front.push(`<line class="f-trait" stroke-width="1.8" x1="${r(c[0] - n[0] * 5)}" y1="${r(c[1] - n[1] * 5)}" x2="${r(c[0] + n[0] * 5)}" y2="${r(c[1] + n[1] * 5)}"/>`);
      }
    }
  for (const g of spec.parallelismes ?? [])
    for (const [a, b] of g.segments) {
      const m = mid(a, b);
      const d = unitDir(a, b);
      const n: P = [-d[1], d[0]];
      for (let i = 0; i < g.marque; i++) {
        const c: P = [m[0] + d[0] * (i - (g.marque - 1) / 2) * 7, m[1] + d[1] * (i - (g.marque - 1) / 2) * 7];
        const tip: P = [c[0] + d[0] * 3, c[1] + d[1] * 3];
        const t1: P = [c[0] - d[0] * 4 + n[0] * 5, c[1] - d[1] * 4 + n[1] * 5];
        const t2: P = [c[0] - d[0] * 4 - n[0] * 5, c[1] - d[1] * 4 - n[1] * 5];
        front.push(`<path class="f-trait" stroke-width="1.8" d="M${r(t1[0])},${r(t1[1])} L${r(tip[0])},${r(tip[1])} L${r(t2[0])},${r(t2[1])}"/>`);
      }
    }
  // ---- libellés de longueur : au milieu du segment si la place est libre, sinon décalés le long du segment
  // (les deux côtés sont essayés), en évitant noms de points, autres libellés et traits.
  for (const l of spec.longueurs ?? []) {
    const A = px(l.de);
    const B = px(l.a);
    const d = unitDir(l.de, l.a);
    const left: P = [d[1], -d[0]]; // à gauche en allant de « de » vers « a »
    const w = textWidth(l.texte, 15) + 2;
    const dist = (n: P) => (w / 2) * Math.abs(n[0]) + 8 * Math.abs(n[1]) + 6;
    const out: P = norm(sub([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], centroid));
    const pref: P = l.cote === 'gauche' ? left : l.cote === 'droite' ? [-left[0], -left[1]] : left[0] * out[0] + left[1] * out[1] >= 0 ? left : [-left[0], -left[1]];
    const alt: P = [-pref[0], -pref[1]];
    const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const cands: P[] = [];
    for (const t of [0.5, 0.36, 0.64, 0.26, 0.74, 0.18, 0.82]) {
      // pas de décalage en deçà de la place que prend le libellé le long du segment
      if (t !== 0.5 && Math.abs(t - 0.5) * len < 10) continue;
      const m: P = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
      for (const n of l.cote ? [pref] : [pref, alt]) cands.push([m[0] + n[0] * dist(n), m[1] + n[1] * dist(n)]);
    }
    const c = place(cands, w, 15);
    boxes.push(textBox(c[0], c[1], w, 15));
    front.push(txt(c[0], c[1] + 5, l.texte, { size: 15, anchor: 'middle', weight: 'bold', cls: 'f-halo' }));
  }
  // ---- points
  const dotsSvg = vertices.map((n) => `<circle class="f-fill" cx="${r(px(n)[0])}" cy="${r(px(n)[1])}" r="2.8"/>`).join('');
  return svgWrap({
    w: L.W,
    h: L.H,
    alt: spec.alt,
    titre: spec.titre ?? 'Figure de géométrie',
    type: 'geometrie',
    body: bodyParts.join('') + dotsSvg + front.join(''),
    maxWidth: Math.round(L.W * 1.3),
  });
}
void esc;
