import { arrowHead, r, textWidth, txt } from './util';

export interface Fleche {
  de: number;
  vers: number;
  etiquette?: string;
}

export interface PosMot {
  x: number;
  w: number;
  ligne: number;
  /** abscisse du centre de la terminaison (cible des flèches), sinon du mot */
  cible: number;
}

export interface FlecheMise {
  f: Fleche;
  x1: number;
  x2: number;
  span: number;
  dir: 1 | -1;
  hgt: number;
  ligne: number;
  /** Porte l'étiquette (la plus large des flèches d'un même mot d'arrivée). */
  etiquette?: string;
}

const ARC_STEP = 6;

/**
 * Mise en page des flèches d'accord : extrémités écartées quand plusieurs flèches partent d'un même mot ou arrivent à
 * un même mot (sans croisement : la plus lointaine arrive la plus près du centre), une étiquette commune par mot
 * d'arrivée, hauteurs relevées tant qu'un libellé ou un arc en recouvre un autre.
 * Retourne aussi, par ligne, la hauteur maximale des arcs (pour réserver la place au-dessus des mots).
 */
export function miseEnPageFleches(fleches: Fleche[], pos: Map<number, PosMot>, noteSize: number): { fleches: FlecheMise[]; hautMax: Map<number, number> } {
  const valides = fleches.filter((f) => pos.has(f.de) && pos.has(f.vers) && pos.get(f.de)!.ligne === pos.get(f.vers)!.ligne);
  const lst: FlecheMise[] = valides.map((f) => {
    const a = pos.get(f.de)!;
    const b = pos.get(f.vers)!;
    const dir: 1 | -1 = b.cible >= a.x ? 1 : -1;
    return { f, x1: a.x + dir * 4, x2: b.cible, span: 0, dir, hgt: 0, ligne: a.ligne };
  });
  // écart des extrémités d'arrivée
  const parVers = new Map<number, FlecheMise[]>();
  for (const m of lst) parVers.set(m.f.vers, [...(parVers.get(m.f.vers) ?? []), m]);
  for (const [vers, g] of parVers) {
    if (g.length < 2) continue;
    const cible = pos.get(vers)!.cible;
    const gauche = g.filter((m) => pos.get(m.f.de)!.x < cible).sort((u, v) => pos.get(u.f.de)!.x - pos.get(v.f.de)!.x); // la plus lointaine d'abord
    const droite = g.filter((m) => pos.get(m.f.de)!.x >= cible).sort((u, v) => pos.get(v.f.de)!.x - pos.get(u.f.de)!.x);
    const STEP = 8;
    const deux = gauche.length > 0 && droite.length > 0;
    gauche.forEach((m, j) => (m.x2 = cible + (deux ? -3 - STEP * j : ((gauche.length - 1) * STEP) / 2 - STEP * j)));
    droite.forEach((m, j) => (m.x2 = cible + (deux ? 3 + STEP * j : -((droite.length - 1) * STEP) / 2 + STEP * j)));
  }
  // écart des extrémités de départ (plusieurs flèches issues d'un même mot)
  const parDe = new Map<number, FlecheMise[]>();
  for (const m of lst) parDe.set(m.f.de, [...(parDe.get(m.f.de) ?? []), m]);
  for (const g of parDe.values()) {
    if (g.length < 2) continue;
    g.sort((u, v) => u.x2 - v.x2).forEach((m, k) => (m.x1 += (k - (g.length - 1) / 2) * 6));
  }
  for (const m of lst) m.span = Math.abs(m.x2 - m.x1);
  // étiquette commune : portée par la flèche la plus large de chaque mot d'arrivée
  for (const g of parVers.values()) {
    const avecEt = g.filter((m) => m.f.etiquette);
    if (!avecEt.length) continue;
    const owner = avecEt.reduce((u, v) => (v.span > u.span ? v : u));
    owner.etiquette = owner.f.etiquette;
  }
  // hauteurs : de la plus courte à la plus longue
  const lw = (t: string) => textWidth(t, noteSize + 1) * 1.06 + 6;
  const arc = (m: FlecheMise, h: number): [number, number][] => {
    const c = h * 1.25;
    const xs = [m.x1, m.x1 + m.dir * m.span * 0.1, m.x2 - m.dir * m.span * 0.1, m.x2];
    const out: [number, number][] = [];
    for (let k = 0; k <= 36; k++) {
      const t = k / 36;
      const u = 1 - t;
      out.push([u ** 3 * xs[0]! + 3 * u * u * t * xs[1]! + 3 * u * t * t * xs[2]! + t ** 3 * xs[3]!, 3 * u * t * c + 2 * t ** 3]);
    }
    return out;
  };
  const boite = (m: FlecheMise, h: number): [number, number, number, number] | null => {
    if (!m.etiquette) return null;
    const cx = (m.x1 + m.x2) / 2;
    const w = lw(m.etiquette);
    return [cx - w / 2, h * 0.94 + 2, cx + w / 2, h * 0.94 + 5 + (noteSize + 1) * 0.95];
  };
  const dans = (p: [number, number], b: [number, number, number, number]) => p[0] > b[0] - 2 && p[0] < b[2] + 2 && p[1] > b[1] - 2 && p[1] < b[3] + 2;
  const posees: { m: FlecheMise; arc: [number, number][]; box: [number, number, number, number] | null }[] = [];
  const hautMax = new Map<number, number>();
  for (const m of [...lst].sort((u, v) => u.span - v.span)) {
    const [lo, hi] = [Math.min(m.x1, m.x2), Math.max(m.x1, m.x2)];
    let h = Math.min(52, 28 + m.span / 8);
    // englobe des flèches plus courtes : au-dessus d'elles
    for (const q of posees) {
      const [qlo, qhi] = [Math.min(q.m.x1, q.m.x2), Math.max(q.m.x1, q.m.x2)];
      if (q.m.ligne === m.ligne && qlo >= lo - 8 && qhi <= hi + 8) h = Math.max(h, q.m.hgt + 20);
    }
    for (let essai = 0; essai < 14; essai++) {
      const a = arc(m, h);
      const bx = boite(m, h);
      const conflit =
        posees.some((q) => q.m.ligne === m.ligne && (
          (q.box && a.some((p) => dans(p, q.box!))) ||
          (bx && q.arc.some((p) => dans(p, bx))) ||
          (bx && q.box && bx[0] < q.box[2] + 3 && q.box[0] < bx[2] + 3 && bx[1] < q.box[3] + 2 && q.box[1] < bx[3] + 2)
        ));
      if (!conflit) break;
      h += ARC_STEP;
    }
    m.hgt = h;
    posees.push({ m, arc: arc(m, h), box: boite(m, h) });
    hautMax.set(m.ligne, Math.max(hautMax.get(m.ligne) ?? 0, h));
  }
  return { fleches: lst, hautMax };
}

/** Trace une flèche mise en page ; `top` = ordonnée de départ des arcs (au-dessus des mots de sa ligne). */
export function dessineFleche(m: FlecheMise, top: number, noteSize: number): string {
  const { x1, x2, dir, span, hgt } = m;
  const c1y = top - hgt * 1.25;
  let out = `<path class="f-trait f-acc" d="M${r(x1)},${r(top)} C${r(x1 + dir * span * 0.1)},${r(c1y)} ${r(x2 - dir * span * 0.1)},${r(c1y)} ${r(x2)},${r(top - 2)}" stroke-width="2.4"/>`;
  out += arrowHead(x2, top + 2, Math.PI / 2 + dir * 0.12, 11, 'f-fill-acc');
  if (m.etiquette) out += txt((x1 + x2) / 2, top - hgt * 0.94 - 5, m.etiquette, { size: noteSize + 1, anchor: 'middle', weight: 'bold', cls: 'f-acc-txt' });
  return out;
}

