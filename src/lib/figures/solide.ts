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
  prisme: ['base', 'hauteurBase'], // + `profondeur` (couché) ou `hauteur` (debout)
  cylindre: ['rayon', 'hauteur'],
  cone: ['rayon'], // + `hauteur` (ou `generatrice` pour le patron)
  pyramide: [], // + `hauteur` (ou `apotheme` pour le patron)
  boule: ['rayon'],
  empilement: [],
};
const DIMS = ['cote', 'longueur', 'largeur', 'hauteur', 'rayon', 'base', 'hauteurBase', 'decalage', 'profondeur', 'apotheme', 'generatrice'] as const;

/** Dimensions autorisées par forme (les autres sont refusées : cohérence des paramètres). */
function autorisees(spec: SolideSpec): string[] {
  const a: string[] = [...REQUIS[spec.forme]];
  if (spec.forme === 'prisme') a.push('decalage', 'profondeur', 'hauteur');
  if (spec.forme === 'pyramide') a.push('hauteur', 'cote', 'longueur', 'largeur', 'apotheme');
  if (spec.forme === 'cone') a.push('hauteur', 'generatrice');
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
  if (spec.patron && !['cube', 'pave', 'pyramide', 'cone'].includes(spec.forme)) e.push('« patron » n\'existe que pour le cube, le pavé, la pyramide à base carrée et le cône.');
  if (spec.forme === 'prisme' && (spec.profondeur === undefined) === (spec.hauteur === undefined)) e.push('Prisme : donner « profondeur » (prisme couché) ou « hauteur » (prisme debout), pas les deux ni aucune.');
  if (spec.forme === 'pyramide') {
    if (spec.patron) {
      if (spec.cote === undefined) e.push('Patron de pyramide : base carrée uniquement (« cote »).');
      if (spec.hauteur === undefined && spec.apotheme === undefined) e.push('Patron de pyramide : donner « hauteur » ou « apotheme ».');
      if (spec.cote !== undefined && spec.hauteur !== undefined && spec.apotheme !== undefined && Math.abs(Math.hypot(spec.hauteur, spec.cote / 2) - spec.apotheme) > 0.01 * spec.apotheme)
        e.push(`Pyramide : l'apothème ${frNum(spec.apotheme)} ne correspond pas à la hauteur ${frNum(spec.hauteur)} et au côté ${frNum(spec.cote)} (apothème attendu : ${frNum(Math.round(Math.hypot(spec.hauteur, spec.cote / 2) * 100) / 100)}).`);
    } else {
      if (spec.hauteur === undefined) e.push('Pyramide : « hauteur » est obligatoire.');
      if (spec.apotheme !== undefined) e.push('Pyramide : « apotheme » ne sert que pour le patron.');
    }
  }
  if (spec.forme === 'cone') {
    if (spec.patron) {
      if (spec.hauteur === undefined && spec.generatrice === undefined) e.push('Patron de cône : donner « hauteur » ou « generatrice ».');
      if (spec.rayon !== undefined && spec.hauteur !== undefined && spec.generatrice !== undefined && Math.abs(Math.hypot(spec.hauteur, spec.rayon) - spec.generatrice) > 0.01 * spec.generatrice)
        e.push(`Cône : la génératrice ${frNum(spec.generatrice)} ne correspond pas au rayon ${frNum(spec.rayon)} et à la hauteur ${frNum(spec.hauteur)}.`);
      if (spec.generatrice !== undefined && spec.rayon !== undefined && spec.generatrice <= spec.rayon) e.push('Cône : la génératrice doit être plus grande que le rayon.');
    } else {
      if (spec.hauteur === undefined) e.push('Cône : « hauteur » est obligatoire.');
      if (spec.generatrice !== undefined) e.push('Cône : « generatrice » ne sert que pour le patron.');
    }
  }
  if (spec.sommets && !['cube', 'pave', 'prisme', 'pyramide'].includes(spec.forme)) e.push('« sommets » n\'existe que pour le cube, le pavé, le prisme et la pyramide.');
  if (spec.sommets && spec.patron) e.push('« sommets » ne s\'applique pas à un patron.');
  if (spec.forme === 'empilement') {
    const g = spec.empilement;
    if (!g || g.length < 1) e.push('Empilement : « empilement » (grille de hauteurs) est obligatoire.');
    else {
      if (g.length > 5 || g.some((l) => l.length < 1 || l.length > 5)) e.push('Empilement : grille de 1 à 5 lignes et de 1 à 5 colonnes.');
      if (g.some((l) => l.length !== g[0]!.length)) e.push('Empilement : toutes les lignes ont le même nombre de colonnes.');
      if (g.some((l) => l.some((h) => !Number.isInteger(h) || h < 0 || h > 6))) e.push('Empilement : chaque hauteur est un entier de 0 à 6.');
      if (g.every((l) => l.every((h) => h === 0))) e.push('Empilement : au moins un cube.');
    }
    if (spec.patron || spec.sommets) e.push('Empilement : ni « patron » ni « sommets ».');
    if (spec.vues && new Set(spec.vues).size !== spec.vues.length) e.push('Empilement : « vues » sans doublon.');
    if (spec.perspective === false && !(spec.vues && spec.vues.length)) e.push('Empilement : « perspective: false » exige au moins une vue.');
  } else {
    if (spec.empilement) e.push('« empilement » ne s\'utilise qu\'avec la forme « empilement ».');
    if (spec.vues) e.push('« vues » ne s\'utilise qu\'avec la forme « empilement ».');
    if (spec.perspective !== undefined) e.push('« perspective » ne s\'utilise qu\'avec la forme « empilement ».');
  }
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
      const [B, h] = [spec.base!, spec.hauteurBase!];
      const dx = spec.decalage ?? B / 2;
      if (spec.hauteur !== undefined) {
        // debout : triangle à plat (z = 0), extrudé vers le haut ; A B C en bas, D E F au-dessus
        const H = spec.hauteur;
        const v: V3[] = [[0, 0, 0], [B, 0, 0], [dx, h, 0], [0, 0, H], [B, 0, H], [dx, h, H]];
        return { verts: v, faces: [[0, 1, 2], [3, 4, 5], [0, 1, 4, 3], [1, 2, 5, 4], [0, 2, 5, 3]] };
      }
      const D = spec.profondeur!;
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
  if (spec.forme === 'empilement') return renderEmpilement(spec);
  if (spec.patron) return spec.forme === 'pyramide' ? renderPatronPyramide(spec) : spec.forme === 'cone' ? renderPatronCone(spec) : renderPatron(spec);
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
  let sommetsSvg = '';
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
        if (spec.hauteur !== undefined) {
          // prisme debout : hauteur du triangle de base (en pointillés, dans le plan de la base), hauteur du prisme sur l'arête verticale
          cotes.push({ a: U(dx, 0, 0), b: U(dx, spec.hauteurBase!, 0), text: label(spec, 'hauteurBase', spec.hauteurBase!), trace: true, dir: [0, -1] });
          cotes.push({ a: U(spec.base!, 0, 0), b: U(spec.base!, 0, spec.hauteur), text: label(spec, 'hauteur', spec.hauteur), dir: [1, 0] });
        } else {
          cotes.push({ a: U(dx, 0, 0), b: U(dx, 0, spec.hauteurBase!), text: label(spec, 'hauteurBase', spec.hauteurBase!), trace: true, dir: [1, 0] });
          cotes.push({ a: U(spec.base!, 0, 0), b: U(spec.base!, spec.profondeur!, 0), text: label(spec, 'profondeur', spec.profondeur!) });
        }
      } else {
        const [L, W] = spec.cote !== undefined ? [spec.cote, spec.cote] : [spec.longueur!, spec.largeur!];
        cotes.push({ a: U(0, 0, 0), b: U(L, 0, 0), text: label(spec, spec.cote !== undefined ? 'cote' : 'longueur', L) });
        if (spec.cote === undefined) cotes.push({ a: U(L, 0, 0), b: U(L, W, 0), text: label(spec, 'largeur', W) });
        cotes.push({ a: U(L / 2, W / 2, 0), b: U(L / 2, W / 2, spec.hauteur!), text: label(spec, 'hauteur', spec.hauteur!), trace: true, dir: [-1, 0], t: 0.3 });
      }
    }
    if (spec.sommets) {
      const noms = spec.forme === 'cube' || spec.forme === 'pave' ? ['A', 'B', 'F', 'E', 'D', 'C', 'G', 'H'] : spec.forme === 'prisme' ? ['A', 'B', 'C', 'D', 'E', 'F'] : ['A', 'B', 'C', 'D', 'S'];
      Pp.forEach((q, i) => {
        const d: P = [q[0] - centre[0], q[1] - centre[1]];
        const n = Math.hypot(d[0], d[1]) || 1;
        sommetsSvg += txt(q[0] + (d[0] / n) * 13, q[1] + (d[1] / n) * 13 + 5.5, noms[i]!, { size: 16, anchor: 'middle', weight: 'bold', cls: 'f-halo' });
      });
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
  body += sommetsSvg;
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

// ------------------------------------------------------------------------------------------------ patrons de pyramide et de cône

const lib = (spec: SolideSpec, key: string, v: number | undefined): string | null =>
  spec.masquer?.includes(key) ? '?' : v === undefined ? null : `${frNum(Math.round(v * 100) / 100)} ${spec.unite ?? 'cm'}`;

/** Apothème (hauteur d'une face triangulaire) d'une pyramide à base carrée. */
export function apothemeDe(spec: SolideSpec): number {
  return spec.apotheme ?? Math.hypot(spec.hauteur!, spec.cote! / 2);
}
/** Génératrice d'un cône. */
export function generatriceDe(spec: SolideSpec): number {
  return spec.generatrice ?? Math.hypot(spec.hauteur!, spec.rayon!);
}

function renderPatronPyramide(spec: SolideSpec): string {
  const c = spec.cote!;
  const g = apothemeDe(spec);
  const tot = c + 2 * g;
  const s = Math.min(280 / tot, 280 / tot);
  const M = 16;
  const T = tot * s + 2 * M;
  const [x0, y0] = [M + g * s, M + g * s]; // coin haut gauche de la base
  const cs = c * s;
  const pt = (x: number, y: number) => `${r(x)},${r(y)}`;
  let body = '';
  const tri = (a: string, b: string, apex: string) => `<polygon class="f-fill-acc" fill-opacity="0.08" stroke="none" points="${a} ${b} ${apex}"/><polygon class="f-trait" fill="none" points="${a} ${b} ${apex}" stroke-width="2"/>`;
  body += tri(pt(x0, y0), pt(x0 + cs, y0), pt(x0 + cs / 2, M)); // haut
  body += tri(pt(x0, y0 + cs), pt(x0 + cs, y0 + cs), pt(x0 + cs / 2, y0 + cs + g * s)); // bas
  body += tri(pt(x0, y0), pt(x0, y0 + cs), pt(M, y0 + cs / 2)); // gauche
  body += tri(pt(x0 + cs, y0), pt(x0 + cs, y0 + cs), pt(x0 + cs + g * s, y0 + cs / 2)); // droite
  body += `<rect class="f-fill-acc" fill-opacity="0.18" x="${r(x0)}" y="${r(y0)}" width="${r(cs)}" height="${r(cs)}"/><rect class="f-trait" x="${r(x0)}" y="${r(y0)}" width="${r(cs)}" height="${r(cs)}" stroke-width="2"/>`;
  if (spec.cotes !== false) {
    const lc = lib(spec, 'cote', c);
    if (lc) body += txt(x0 + cs / 2, y0 + cs / 2 + 5, lc, { size: 15, anchor: 'middle', weight: 'bold' });
    const la = lib(spec, 'apotheme', spec.apotheme);
    if (la) {
      body += `<line class="f-trait" x1="${r(x0 + cs / 2)}" y1="${M}" x2="${r(x0 + cs / 2)}" y2="${r(y0)}" stroke-width="1.8" stroke-dasharray="5 4"/>`;
      body += txt(x0 + cs / 2 + 8, M + (g * s) / 2 + 5, la, { size: 15, anchor: 'start', weight: 'bold', cls: 'f-halo' });
    }
  }
  return svgWrap({ w: Math.round(T), h: Math.round(T), alt: spec.alt, titre: spec.titre ?? "Patron d'une pyramide à base carrée", type: 'solide', cls: 'fig-patron', body, maxWidth: Math.round(T * 1.3) });
}

function renderPatronCone(spec: SolideSpec): string {
  const R = spec.rayon!;
  const g = generatriceDe(spec);
  const theta = (2 * Math.PI * R) / g; // angle du secteur (rad), < 2π car g > R
  // repère en unités, y vers le bas : sommet du secteur en (0, 0), secteur centré sur la verticale descendante
  const a0 = Math.PI / 2 - theta / 2;
  const a1 = Math.PI / 2 + theta / 2;
  const arc: [number, number][] = [];
  for (let i = 0; i <= 48; i++) {
    const a = a0 + ((a1 - a0) * i) / 48;
    arc.push([g * Math.cos(a), g * Math.sin(a)]);
  }
  const cDisc: [number, number] = [0, g + R];
  const pts: [number, number][] = [[0, 0], ...arc, [cDisc[0] - R, cDisc[1] - R], [cDisc[0] + R, cDisc[1] + R]];
  const xs = pts.map((q) => q[0]);
  const ys = pts.map((q) => q[1]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const s = Math.min(270 / (maxX - minX), 290 / (maxY - minY));
  const M = 16;
  const X = (x: number) => M + (x - minX) * s;
  const Y = (y: number) => M + (y - minY) * s;
  let body = '';
  const d = `M${r(X(0))},${r(Y(0))} L${r(X(arc[0]![0]))},${r(Y(arc[0]![1]))} A${r(g * s)},${r(g * s)} 0 ${theta > Math.PI ? 1 : 0} 1 ${r(X(arc[48]![0]))},${r(Y(arc[48]![1]))} Z`;
  body += `<path class="f-fill-acc" fill-opacity="0.1" stroke="none" d="${d}"/><path class="f-trait" d="${d}" stroke-width="2"/>`;
  body += `<circle class="f-fill-acc" fill-opacity="0.18" cx="${r(X(cDisc[0]))}" cy="${r(Y(cDisc[1]))}" r="${r(R * s)}"/><circle class="f-trait" cx="${r(X(cDisc[0]))}" cy="${r(Y(cDisc[1]))}" r="${r(R * s)}" stroke-width="2"/>`;
  if (spec.cotes !== false) {
    const lr = lib(spec, 'rayon', R);
    if (lr) {
      body += `<line class="f-trait" x1="${r(X(0))}" y1="${r(Y(cDisc[1]))}" x2="${r(X(R))}" y2="${r(Y(cDisc[1]))}" stroke-width="1.8" stroke-dasharray="5 4"/><circle class="f-fill" cx="${r(X(0))}" cy="${r(Y(cDisc[1]))}" r="2.5"/>`;
      body += txt(X(R / 2), Y(cDisc[1]) - 7, lr, { size: 15, anchor: 'middle', weight: 'bold', cls: 'f-halo' });
    }
    const lg = lib(spec, 'generatrice', spec.generatrice);
    if (lg) {
      body += `<line class="f-trait" x1="${r(X(0))}" y1="${r(Y(0))}" x2="${r(X(0))}" y2="${r(Y(g))}" stroke-width="1.8" stroke-dasharray="5 4"/>`;
      body += txt(X(0) + 8, Y(g / 2) + 5, lg, { size: 15, anchor: 'start', weight: 'bold', cls: 'f-halo' });
    }
  }
  const W = Math.round((maxX - minX) * s + 2 * M);
  const H = Math.round((maxY - minY) * s + 2 * M);
  return svgWrap({ w: W, h: H, alt: spec.alt, titre: spec.titre ?? "Patron d'un cône", type: 'solide', cls: 'fig-patron', body, maxWidth: Math.round(W * 1.3) });
}

// ------------------------------------------------------------------------------------------------ empilement de cubes

/** Hauteur maximale par colonne (vue de face), par rangée (vue de gauche) et présence par case (vue de dessus). */
export function vuesEmpilement(g: number[][]): { face: number[]; gauche: number[]; dessus: boolean[][] } {
  const ny = g.length;
  const nx = g[0]!.length;
  const face = Array.from({ length: nx }, (_, x) => Math.max(...g.map((l) => l[x]!)));
  // vue de gauche : de gauche à droite = de l'arrière (dernière ligne) à l'avant (première ligne)
  const gauche = Array.from({ length: ny }, (_, k) => Math.max(...g[ny - 1 - k]!));
  const dessus = g.map((l) => l.map((h) => h > 0));
  return { face, gauche, dessus };
}

function renderEmpilement(spec: SolideSpec): string {
  const g = spec.empilement!;
  const ny = g.length;
  const nx = g[0]!.length;
  const hMax = Math.max(...g.flat());
  const ang = ((spec.angle ?? 45) * Math.PI) / 180;
  const k = spec.coefficient ?? 0.5;
  const M = 14;
  let body = '';
  let W = 0;
  let H = 0;
  const persp = spec.perspective !== false;
  if (persp) {
    const wU = nx + k * ny * Math.cos(ang);
    const hU = hMax + k * ny * Math.sin(ang);
    const u = Math.min(40, 270 / wU, 230 / hU);
    const X = (x: number, y: number) => M + (x + k * y * Math.cos(ang)) * u;
    const Y = (y: number, z: number) => M + (hU - (z + k * y * Math.sin(ang))) * u;
    const cubes: { x: number; y: number; z: number }[] = [];
    g.forEach((l, y) => l.forEach((h, x) => { for (let z = 0; z < h; z++) cubes.push({ x, y, z }); }));
    // du plus loin au plus proche (l'observateur est devant, à droite et au-dessus)
    const cle = (c: { x: number; y: number; z: number }) => c.x * k * Math.cos(ang) - c.y + c.z * k * Math.sin(ang);
    cubes.sort((a, b) => cle(a) - cle(b));
    const poly = (pts: [number, number][], op: number) => {
      const ps = pts.map(([x, y]) => `${r(x)},${r(y)}`).join(' ');
      return `<polygon class="f-surf" stroke="none" points="${ps}"/><polygon class="f-fill-acc" fill-opacity="${op}" stroke="none" points="${ps}"/><polygon class="f-trait" points="${ps}" stroke-width="1.8"/>`;
    };
    for (const c of cubes) {
      const { x, y, z } = c;
      body += poly([[X(x, y), Y(y, z)], [X(x + 1, y), Y(y, z)], [X(x + 1, y), Y(y, z + 1)], [X(x, y), Y(y, z + 1)]], 0.16); // devant
      body += poly([[X(x, y), Y(y, z + 1)], [X(x + 1, y), Y(y, z + 1)], [X(x + 1, y + 1), Y(y + 1, z + 1)], [X(x, y + 1), Y(y + 1, z + 1)]], 0.06); // dessus
      body += poly([[X(x + 1, y), Y(y, z)], [X(x + 1, y + 1), Y(y + 1, z)], [X(x + 1, y + 1), Y(y + 1, z + 1)], [X(x + 1, y), Y(y, z + 1)]], 0.28); // droite
    }
    W = Math.round(wU * u + 2 * M);
    H = Math.round(hU * u + 2 * M);
  }
  const vues = spec.vues ?? [];
  if (vues.length) {
    const v = vuesEmpilement(g);
    const u2 = Math.min(26, 92 / Math.max(nx, ny, hMax));
    const gap = 22;
    const dims: Record<string, [number, number]> = { face: [nx, hMax], dessus: [nx, ny], gauche: [ny, hMax] };
    const largeurs = vues.map((n) => dims[n]![0] * u2);
    const total = largeurs.reduce((a, b) => a + b, 0) + gap * (vues.length - 1);
    const hVues = Math.max(...vues.map((n) => dims[n]![1] * u2));
    const y0 = persp ? H + 6 : M;
    let x = Math.max(M, ((persp ? W : total + 2 * M) - total) / 2);
    const carre = (cx: number, cy: number) => `<rect class="f-surf" stroke="none" x="${r(cx)}" y="${r(cy)}" width="${r(u2)}" height="${r(u2)}"/><rect class="f-fill-acc" fill-opacity="0.14" stroke="none" x="${r(cx)}" y="${r(cy)}" width="${r(u2)}" height="${r(u2)}"/><rect class="f-trait" x="${r(cx)}" y="${r(cy)}" width="${r(u2)}" height="${r(u2)}" stroke-width="1.6"/>`;
    vues.forEach((n, i) => {
      const [cw, ch] = [dims[n]![0] * u2, dims[n]![1] * u2];
      const top = y0 + (hVues - ch);
      if (n === 'face') v.face.forEach((h, cx) => { for (let z = 0; z < h; z++) body += carre(x + cx * u2, top + ch - (z + 1) * u2); });
      else if (n === 'gauche') v.gauche.forEach((h, cx) => { for (let z = 0; z < h; z++) body += carre(x + cx * u2, top + ch - (z + 1) * u2); });
      else v.dessus.forEach((l, j) => l.forEach((occ, cx) => { if (occ) body += carre(x + cx * u2, top + (ny - 1 - j) * u2); }));
      const nom = n === 'face' ? 'de face' : n === 'dessus' ? 'de dessus' : 'de gauche';
      body += txt(x + cw / 2, y0 + hVues + 20, nom, { size: 13, anchor: 'middle', weight: 'bold' });
      x += largeurs[i]! + gap;
    });
    if (!persp) W = Math.round(total + 2 * M);
    else W = Math.max(W, Math.round(total + 2 * M));
    H = Math.round(y0 + hVues + 30);
  }
  return svgWrap({ w: W, h: H, alt: spec.alt, titre: spec.titre ?? 'Empilement de cubes', type: 'solide', body, maxWidth: Math.round(W * 1.4) });
}
