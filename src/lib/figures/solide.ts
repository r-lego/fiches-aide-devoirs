/**
 * Solides (type `solide`) : cube, pavé, prisme droit à base triangulaire, cylindre, cône, pyramide, boule,
 * en perspective cavalière (arêtes cachées en pointillés), et patron pour le cube et le pavé.
 * Les polyèdres sont décrits en 3D (x vers la droite, y en profondeur, z vers le haut) ; la visibilité des faces
 * est calculée, donc les arêtes cachées sont toujours les bonnes.
 */
import type { SolideSpec } from './types';
import { frNum, r, svgWrap, txt } from './util';

type P = [number, number];
type V3 = [number, number, number];
type Forme = SolideSpec['forme'];

const REQUIS: Record<Forme, (keyof SolideSpec)[]> = {
  cube: ['cote'],
  pave: ['longueur', 'largeur', 'hauteur'],
  prisme: ['base', 'hauteurBase', 'profondeur'],
  cylindre: ['rayon', 'hauteur'],
  cone: ['rayon', 'hauteur'],
  pyramide: ['hauteur'],
  boule: ['rayon'],
};
const DIMS = ['cote', 'longueur', 'largeur', 'hauteur', 'rayon', 'base', 'hauteurBase', 'decalage', 'profondeur'] as const;

/** Dimensions autorisées par forme (les autres sont refusées : cohérence des paramètres). */
function autorisees(spec: SolideSpec): string[] {
  const a: string[] = [...REQUIS[spec.forme]];
  if (spec.forme === 'prisme') a.push('decalage');
  if (spec.forme === 'pyramide') a.push('cote', 'longueur', 'largeur');
  return a;
}

export function validateSolide(spec: SolideSpec): string[] {
  const e: string[] = [];
  const ok = autorisees(spec);
  for (const k of REQUIS[spec.forme]) if (spec[k] === undefined) e.push(`Forme « ${spec.forme} » : « ${k} » est obligatoire.`);
  for (const k of DIMS) {
    const v = spec[k];
    if (v === undefined) continue;
    if (!ok.includes(k)) e.push(`Forme « ${spec.forme} » : « ${k} » n'est pas un paramètre de cette forme.`);
    else if (!Number.isFinite(v)) e.push(`« ${k} » doit être un nombre.`);
    else if (k === 'decalage') continue;
    else if (!(v > 0)) e.push(`« ${k} » doit être un nombre > 0.`);
  }
  if (spec.forme === 'pyramide') {
    const carree = spec.cote !== undefined;
    const rect = spec.longueur !== undefined || spec.largeur !== undefined;
    if (carree === rect) e.push('Pyramide : donner soit « cote » (base carrée), soit « longueur » et « largeur » (base rectangulaire).');
    else if (rect && (spec.longueur === undefined || spec.largeur === undefined)) e.push('Pyramide à base rectangulaire : « longueur » et « largeur » sont obligatoires.');
  }
  if (spec.forme === 'prisme' && spec.decalage !== undefined && spec.base !== undefined && !(spec.decalage >= 0 && spec.decalage <= spec.base))
    e.push('Prisme : « decalage » doit être compris entre 0 et « base ».');
  const a = spec.angle ?? 45;
  if (!(a > 0 && a < 90)) e.push('« angle » doit être strictement compris entre 0 et 90 degrés.');
  const c = spec.coefficient ?? 0.5;
  if (!(c > 0 && c <= 1)) e.push('« coefficient » doit être dans ]0 ; 1].');
  if (spec.patron && spec.forme !== 'cube' && spec.forme !== 'pave') e.push('« patron » n\'existe que pour le cube et le pavé.');
  for (const m of spec.masquer ?? []) if (!(DIMS as readonly string[]).includes(m) || !ok.includes(m)) e.push(`« masquer » : « ${m} » n'est pas une dimension de la forme « ${spec.forme} ».`);
  return e;
}

// ------------------------------------------------------------------------------------------------ polyèdres

interface Poly {
  verts: V3[];
  faces: number[][];
}

function polyedre(spec: SolideSpec): Poly {
  switch (spec.forme) {
    case 'cube':
    case 'pave': {
      const [L, W, H] = spec.forme === 'cube' ? [spec.cote!, spec.cote!, spec.cote!] : [spec.longueur!, spec.largeur!, spec.hauteur!];
      const verts: V3[] = [[0, 0, 0], [L, 0, 0], [L, 0, H], [0, 0, H], [0, W, 0], [L, W, 0], [L, W, H], [0, W, H]];
      return { verts, faces: [[0, 1, 2, 3], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 6, 7], [0, 4, 7, 3], [0, 1, 5, 4]] };
    }
    case 'prisme': {
      const [B, h, D] = [spec.base!, spec.hauteurBase!, spec.profondeur!];
      const dx = spec.decalage ?? B / 2;
      const verts: V3[] = [[0, 0, 0], [B, 0, 0], [dx, 0, h], [0, D, 0], [B, D, 0], [dx, D, h]];
      return { verts, faces: [[0, 1, 2], [3, 4, 5], [0, 1, 4, 3], [1, 2, 5, 4], [0, 2, 5, 3]] };
    }
    default: {
      // pyramide
      const [L, W] = spec.cote !== undefined ? [spec.cote, spec.cote] : [spec.longueur!, spec.largeur!];
      const verts: V3[] = [[0, 0, 0], [L, 0, 0], [L, W, 0], [0, W, 0], [L / 2, W / 2, spec.hauteur!]];
      return { verts, faces: [[0, 1, 2, 3], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]] };
    }
  }
}

const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Faces visibles (normale sortante · direction vers l'observateur > 0) et arêtes visibles / cachées. */
export function visibilite(poly: Poly, angle: number, coef: number): { visibles: boolean[]; aretes: { a: number; b: number; cachee: boolean }[] } {
  const al = (angle * Math.PI) / 180;
  const vue: V3 = [coef * Math.cos(al), -1, coef * Math.sin(al)];
  const centre: V3 = poly.verts.reduce<V3>((t, v) => [t[0] + v[0] / poly.verts.length, t[1] + v[1] / poly.verts.length, t[2] + v[2] / poly.verts.length], [0, 0, 0]);
  const visibles = poly.faces.map((f) => {
    const v0 = poly.verts[f[0]!]!;
    let n = cross(sub3(poly.verts[f[1]!]!, v0), sub3(poly.verts[f[2]!]!, v0));
    const fc = poly.verts[f[0]!]!;
    if (dot3(n, sub3(fc, centre)) < 0) n = [-n[0], -n[1], -n[2]];
    return dot3(n, vue) > 1e-9;
  });
  const map = new Map<string, { a: number; b: number; vis: boolean }>();
  poly.faces.forEach((f, i) =>
    f.forEach((v, k) => {
      const w = f[(k + 1) % f.length]!;
      const key = v < w ? `${v}-${w}` : `${w}-${v}`;
      const cur = map.get(key);
      map.set(key, { a: Math.min(v, w), b: Math.max(v, w), vis: (cur?.vis ?? false) || visibles[i]! });
    }),
  );
  return { visibles, aretes: [...map.values()].map((x) => ({ a: x.a, b: x.b, cachee: !x.vis })) };
}

// ------------------------------------------------------------------------------------------------ rendu

const SIZE = 15;
const label = (spec: SolideSpec, key: string, v: number): string => (spec.masquer?.includes(key) ? '?' : `${frNum(v)} ${spec.unite ?? 'cm'}`);

interface Cote {
  a: P;
  b: P;
  text: string;
  /** Segment interne en pointillés (hauteur, rayon) ; sinon, simple libellé le long d'une arête. */
  trace?: boolean;
  /** Direction de décalage forcée (px, y vers le bas). */
  dir?: P;
  /** Position du libellé le long du segment (0 = a, 1 = b ; défaut 0,5). */
  t?: number;
  /** Libellé placé au-delà de l'extrémité b, dans la direction `dir`. */
  fin?: boolean;
}

export function renderSolide(spec: SolideSpec): string {
  if (spec.patron) return renderPatron(spec);
  const ang = ((spec.angle ?? 45) * Math.PI) / 180;
  const k = spec.coefficient ?? 0.5;
  const afficher = spec.cotes !== false;
  const BOXW = 200;
  const BOXH = 140;
  let body = '';
  const cotes: Cote[] = [];
  let bw = 0;
  let bh = 0;
  let centre: P = [0, 0];
  const seg = (a: P, b: P, dash: boolean, w = 2) =>
    `<line class="f-trait" x1="${r(a[0])}" y1="${r(a[1])}" x2="${r(b[0])}" y2="${r(b[1])}" stroke-width="${w}"${dash ? ' stroke-dasharray="5 4"' : ''}/>`;
  // coordonnées locales : x vers la droite, y vers le BAS en px (origine : coin avant bas gauche ou centre de la base)
  const ML = 62;
  const MT = 30;

  if (['cube', 'pave', 'prisme', 'pyramide'].includes(spec.forme)) {
    const poly = polyedre(spec);
    const pr = (v: V3): P => [v[0] + k * v[1] * Math.cos(ang), -(v[2] + k * v[1] * Math.sin(ang))]; // unités, y bas
    const proj = poly.verts.map(pr);
    const xs = proj.map((p) => p[0]);
    const ys = proj.map((p) => p[1]);
    const w = Math.max(...xs) - Math.min(...xs);
    const h = Math.max(...ys) - Math.min(...ys);
    const s = Math.min(BOXW / w, BOXH / h);
    bw = w * s;
    bh = h * s;
    const T = (p: P): P => [ML + (p[0] - Math.min(...xs)) * s, MT + (p[1] - Math.min(...ys)) * s];
    const Pp = poly.verts.map((v) => T(pr(v)));
    centre = [ML + bw / 2, MT + bh / 2];
    const vis = visibilite(poly, spec.angle ?? 45, k);
    poly.faces.forEach((f, i) => {
      if (!vis.visibles[i]) return;
      body += `<polygon class="f-fill-acc" fill-opacity="${0.07 + 0.05 * (i % 3)}" stroke="none" points="${f.map((v) => `${r(Pp[v]![0])},${r(Pp[v]![1])}`).join(' ')}"/>`;
    });
    for (const a of vis.aretes.filter((x) => x.cachee)) body += seg(Pp[a.a]!, Pp[a.b]!, true);
    for (const a of vis.aretes.filter((x) => !x.cachee)) body += seg(Pp[a.a]!, Pp[a.b]!, false);
    const U = (x: number, y: number, z: number): P => T(pr([x, y, z]));
    if (afficher) {
      if (spec.forme === 'cube') cotes.push({ a: U(0, 0, 0), b: U(spec.cote!, 0, 0), text: label(spec, 'cote', spec.cote!) });
      else if (spec.forme === 'pave') {
        cotes.push({ a: U(0, 0, 0), b: U(spec.longueur!, 0, 0), text: label(spec, 'longueur', spec.longueur!) });
        cotes.push({ a: U(0, 0, 0), b: U(0, 0, spec.hauteur!), text: label(spec, 'hauteur', spec.hauteur!) });
        cotes.push({ a: U(spec.longueur!, 0, 0), b: U(spec.longueur!, spec.largeur!, 0), text: label(spec, 'largeur', spec.largeur!) });
      } else if (spec.forme === 'prisme') {
        const dx = spec.decalage ?? spec.base! / 2;
        cotes.push({ a: U(0, 0, 0), b: U(spec.base!, 0, 0), text: label(spec, 'base', spec.base!) });
        cotes.push({ a: U(dx, 0, 0), b: U(dx, 0, spec.hauteurBase!), text: label(spec, 'hauteurBase', spec.hauteurBase!), trace: true, dir: [1, 0] });
        cotes.push({ a: U(spec.base!, 0, 0), b: U(spec.base!, spec.profondeur!, 0), text: label(spec, 'profondeur', spec.profondeur!) });
      } else {
        const [L, W] = spec.cote !== undefined ? [spec.cote, spec.cote] : [spec.longueur!, spec.largeur!];
        cotes.push({ a: U(0, 0, 0), b: U(L, 0, 0), text: label(spec, spec.cote !== undefined ? 'cote' : 'longueur', L) });
        if (spec.cote === undefined) cotes.push({ a: U(L, 0, 0), b: U(L, W, 0), text: label(spec, 'largeur', W) });
        cotes.push({ a: U(L / 2, W / 2, 0), b: U(L / 2, W / 2, spec.hauteur!), text: label(spec, 'hauteur', spec.hauteur!), trace: true, dir: [-1, 0], t: 0.3 });
      }
    }
  } else {
    // solides de révolution : ellipses de rapport fixe (0,32)
    const ER = 0.32;
    if (spec.forme === 'boule') {
      const R = spec.rayon!;
      const s = Math.min(BOXW / (2 * R), BOXH / (2 * R));
      const rr = R * s;
      const c: P = [ML + rr, MT + rr];
      bw = bh = 2 * rr;
      centre = c;
      body += `<circle class="f-fill-acc" fill-opacity="0.1" stroke="none" cx="${r(c[0])}" cy="${r(c[1])}" r="${r(rr)}"/>`;
      body += `<circle class="f-trait" cx="${r(c[0])}" cy="${r(c[1])}" r="${r(rr)}" stroke-width="2"/>`;
      body += `<path class="f-trait" d="M${r(c[0] - rr)},${r(c[1])} A${r(rr)},${r(rr * ER)} 0 0 0 ${r(c[0] + rr)},${r(c[1])}" stroke-width="1.6"/>`;
      body += `<path class="f-trait" d="M${r(c[0] - rr)},${r(c[1])} A${r(rr)},${r(rr * ER)} 0 0 1 ${r(c[0] + rr)},${r(c[1])}" stroke-width="1.6" stroke-dasharray="5 4"/>`;
      body += `<circle class="f-fill" cx="${r(c[0])}" cy="${r(c[1])}" r="2.5"/>`;
      if (afficher) cotes.push({ a: c, b: [c[0] + rr, c[1]], text: label(spec, 'rayon', R), trace: true, dir: [1, 0], fin: true });
    } else {
      const R = spec.rayon!;
      const H = spec.hauteur!;
      const s = Math.min(BOXW / (2 * R), BOXH / (H + 2 * ER * R));
      const rx = R * s;
      const ry = rx * ER;
      const hh = H * s;
      bw = 2 * rx;
      bh = hh + 2 * ry;
      const cx = ML + rx;
      const yBas = MT + bh - ry;
      const yHaut = yBas - hh;
      centre = [cx, MT + bh / 2];
      const demi = (y: number, dash: boolean, haut: boolean) =>
        `<path class="f-trait" d="M${r(cx - rx)},${r(y)} A${r(rx)},${r(ry)} 0 0 ${haut ? 1 : 0} ${r(cx + rx)},${r(y)}" stroke-width="2"${dash ? ' stroke-dasharray="5 4"' : ''}/>`;
      if (spec.forme === 'cylindre') {
        body += `<path class="f-fill-acc" fill-opacity="0.1" stroke="none" d="M${r(cx - rx)},${r(yHaut)} L${r(cx - rx)},${r(yBas)} A${r(rx)},${r(ry)} 0 0 0 ${r(cx + rx)},${r(yBas)} L${r(cx + rx)},${r(yHaut)} Z"/>`;
        body += `<ellipse class="f-fill-acc" fill-opacity="0.18" cx="${r(cx)}" cy="${r(yHaut)}" rx="${r(rx)}" ry="${r(ry)}"/><ellipse class="f-trait" cx="${r(cx)}" cy="${r(yHaut)}" rx="${r(rx)}" ry="${r(ry)}" stroke-width="2"/>`;
        body += seg([cx - rx, yHaut], [cx - rx, yBas], false) + seg([cx + rx, yHaut], [cx + rx, yBas], false);
        body += demi(yBas, false, false) + demi(yBas, true, true);
        if (afficher) {
          cotes.push({ a: [cx + rx, yHaut], b: [cx + rx, yBas], text: label(spec, 'hauteur', H) });
          cotes.push({ a: [cx, yHaut], b: [cx + rx, yHaut], text: label(spec, 'rayon', R), trace: true, dir: [1, 0], fin: true });
        }
      } else {
        body += `<path class="f-fill-acc" fill-opacity="0.1" stroke="none" d="M${r(cx)},${r(yHaut)} L${r(cx - rx)},${r(yBas)} A${r(rx)},${r(ry)} 0 0 0 ${r(cx + rx)},${r(yBas)} Z"/>`;
        body += seg([cx, yHaut], [cx - rx, yBas], false) + seg([cx, yHaut], [cx + rx, yBas], false);
        body += demi(yBas, false, false) + demi(yBas, true, true);
        body += `<circle class="f-fill" cx="${r(cx)}" cy="${r(yBas)}" r="2.5"/>`;
        if (afficher) {
          cotes.push({ a: [cx, yHaut], b: [cx, yBas], text: label(spec, 'hauteur', H), trace: true, dir: [1, 0] });
          cotes.push({ a: [cx, yBas], b: [cx + rx, yBas], text: label(spec, 'rayon', R), trace: true, dir: [1, 0], fin: true });
        }
      }
    }
  }
  // cotes
  for (const c of cotes) {
    const t = c.t ?? 0.5;
    const m: P = [c.a[0] + (c.b[0] - c.a[0]) * t, c.a[1] + (c.b[1] - c.a[1]) * t];
    if (c.trace) body += seg(c.a, c.b, true, 1.8);
    let d: P;
    if (c.dir) d = c.dir;
    else {
      d = [m[0] - centre[0], m[1] - centre[1]];
      // arête horizontale : libellé dessous ; verticale : à gauche ; sinon dans la direction extérieure
      const ex = c.b[0] - c.a[0];
      const ey = c.b[1] - c.a[1];
      if (Math.abs(ey) < 1e-6) d = [0, 1];
      else if (Math.abs(ex) < 1e-6) d = [m[0] < centre[0] ? -1 : 1, 0];
      else d = [Math.sign(d[0]) || 1, 0.6];
    }
    const n = Math.hypot(d[0], d[1]) || 1;
    d = [d[0] / n, d[1] / n];
    const w = c.text.length * 8.4;
    const dist = (w / 2) * Math.abs(d[0]) + 9 * Math.abs(d[1]) + 7;
    const base: P = c.fin ? c.b : m;
    const dd = c.fin ? (w / 2) * Math.abs(d[0]) + 9 * Math.abs(d[1]) + 9 : dist;
    const cx = base[0] + d[0] * dd;
    const cy = base[1] + d[1] * dd + 5;
    body += txt(cx, cy, c.text, { size: SIZE, anchor: 'middle', weight: 'bold', cls: 'f-halo' });
  }
  const W = Math.round(bw + ML + 56);
  const H = Math.round(bh + MT + 40);
  return svgWrap({ w: W, h: H, alt: spec.alt, titre: spec.titre ?? `Solide : ${spec.forme} en perspective cavalière`, type: 'solide', body, maxWidth: Math.round(W * 1.4) });
}

// ------------------------------------------------------------------------------------------------ patron

/** Rectangles du patron en croix, en unités : [x, y, w, h, nom]. */
export function patronFaces(spec: SolideSpec): { x: number; y: number; w: number; h: number; nom: string; dims: [number, number] }[] {
  const cube = spec.forme === 'cube';
  const L = cube ? spec.cote! : spec.longueur!;
  const W = cube ? spec.cote! : spec.largeur!;
  const H = cube ? spec.cote! : spec.hauteur!;
  // ligne centrale : gauche (W×H), avant (L×H), droite (W×H), arrière (L×H) ; dessus et dessous (L×W) autour de l'avant
  return [
    { x: 0, y: W, w: W, h: H, nom: 'gauche', dims: [W, H] },
    { x: W, y: W, w: L, h: H, nom: 'avant', dims: [L, H] },
    { x: W + L, y: W, w: W, h: H, nom: 'droite', dims: [W, H] },
    { x: 2 * W + L, y: W, w: L, h: H, nom: 'arrière', dims: [L, H] },
    { x: W, y: 0, w: L, h: W, nom: 'dessus', dims: [L, W] },
    { x: W, y: W + H, w: L, h: W, nom: 'dessous', dims: [L, W] },
  ];
}

function renderPatron(spec: SolideSpec): string {
  const faces = patronFaces(spec);
  const totW = Math.max(...faces.map((f) => f.x + f.w));
  const totH = Math.max(...faces.map((f) => f.y + f.h));
  const s = Math.min(290 / totW, 210 / totH);
  const M = 14;
  let body = '';
  const cube = spec.forme === 'cube';
  const u = spec.unite ?? 'cm';
  for (const f of faces) {
    const [x, y, w, h] = [M + f.x * s, M + f.y * s, f.w * s, f.h * s];
    body += `<rect class="f-fill-acc" fill-opacity="${f.nom === 'dessus' || f.nom === 'dessous' ? 0.16 : 0.07}" x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}"/><rect class="f-trait" x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" stroke-width="2"/>`;
    const small = w < 52 || h < 34;
    body += txt(x + w / 2, y + h / 2 + (small || cube ? 5 : -2), f.nom, { size: small ? 12 : 14, anchor: 'middle', weight: 'bold' });
    if (!cube && !small) {
      const t = (v: number, key: string) => (spec.masquer?.includes(key) ? '?' : frNum(v));
      const [a, b] = f.dims;
      const keys: [string, string] =
        f.nom === 'dessus' || f.nom === 'dessous' ? ['longueur', 'largeur'] : f.nom === 'avant' || f.nom === 'arrière' ? ['longueur', 'hauteur'] : ['largeur', 'hauteur'];
      body += txt(x + w / 2, y + h / 2 + 15, `${t(a, keys[0])} × ${t(b, keys[1])}`, { size: 12, anchor: 'middle' });
    }
  }
  const W = Math.round(totW * s + 2 * M);
  const H = Math.round(totH * s + 2 * M + (spec.cotes !== false ? 24 : 0));
  if (spec.cotes !== false) {
    const t = cube ? label(spec, 'cote', spec.cote!) : '';
    const note = cube ? `arête : ${t}` : `${label(spec, 'longueur', spec.longueur!)} × ${label(spec, 'largeur', spec.largeur!)} × ${label(spec, 'hauteur', spec.hauteur!)}`;
    body += txt(W / 2, H - 6, note, { size: 14, anchor: 'middle', weight: 'bold' });
  }
  return svgWrap({ w: W, h: H, alt: spec.alt, titre: spec.titre ?? `Patron d'un ${cube ? 'cube' : 'pavé droit'}`, type: 'solide', cls: 'fig-patron', body, maxWidth: Math.round(W * 1.3) });
}
