/** Arbre de choix / de probabilités à 1 ou 2 niveaux (type `arbre`), horizontal, de gauche à droite. */
import type { ArbreSpec } from './types';
import { frNumRond, r, svgWrap, textWidth, txt } from './util';

type Noeud = { issue: string; proba?: number | string; resultat?: string };

/** Valeur d'une probabilité : « 1/2 », « 0,25 », 0.25 ; null pour « ? » ; NaN si le texte est illisible. */
export function valeurProba(p: number | string | undefined): number | null {
  if (p === undefined) return null;
  if (typeof p === 'number') return p;
  const t = p.trim();
  if (t === '?') return null;
  const f = /^(\d+)\s*\/\s*(\d+)$/.exec(t);
  if (f) return Number(f[2]) === 0 ? NaN : Number(f[1]) / Number(f[2]);
  const d = /^\d+(?:[.,]\d+)?$/.exec(t);
  return d ? Number(t.replace(',', '.')) : NaN;
}

const texteProba = (p: number | string): string => (typeof p === 'number' ? frNumRond(p) : /^\d+\s*\/\s*\d+$/.test(p.trim()) ? p.replace(/\s+/g, '') : p.replace('.', ','));

export function validateArbre(spec: ArbreSpec): string[] {
  const e: string[] = [];
  if (spec.branches.length < 1 || spec.branches.length > 5) e.push('Un arbre a entre 1 et 5 branches au premier niveau.');
  const feuilles = spec.branches.reduce((n, b) => n + (b.suite?.length ?? 1), 0);
  if (feuilles > 10) e.push(`Trop de feuilles pour rester lisible (${feuilles}, max. 10).`);
  const noeud = (liste: Noeud[], nom: string) => {
    let toutes = liste.length > 0;
    let somme = 0;
    liste.forEach((b) => {
      const v = valeurProba(b.proba);
      if (v !== null && Number.isNaN(v)) {
        e.push(`${nom}, branche « ${b.issue} » : probabilité « ${b.proba} » illisible (fraction « 1/2 », décimal ou « ? »).`);
        toutes = false;
      } else if (v === null) toutes = false;
      else {
        if (v < 0 || v > 1) e.push(`${nom}, branche « ${b.issue} » : une probabilité est comprise entre 0 et 1.`);
        somme += v;
      }
    });
    if (toutes && Math.abs(somme - 1) > 1e-6) e.push(`${nom} : les probabilités des branches d'un même nœud doivent avoir pour somme 1 (somme : ${frNumRond(somme)}).`);
  };
  noeud(spec.branches, 'Premier niveau');
  spec.branches.forEach((b) => {
    if (b.suite) {
      if (b.suite.length < 1 || b.suite.length > 5) e.push(`Nœud « ${b.issue} » : entre 1 et 5 branches au second niveau.`);
      if (b.resultat) e.push(`Nœud « ${b.issue} » : « resultat » se met sur les feuilles (second niveau) quand il y en a.`);
      noeud(b.suite, `Nœud « ${b.issue} »`);
    }
  });
  return e;
}

const FS = 15;
const SLOT = 46;

export function renderArbre(spec: ArbreSpec): string {
  const hasSuite = spec.branches.some((b) => b.suite);
  const racine = spec.racine;
  const x0 = 16 + (racine ? textWidth(racine, FS) + 4 : 0);
  const seg = 108;
  // feuilles → ordonnées
  let slot = 0;
  const n1 = spec.branches.map((b) => {
    const ys = (b.suite ?? [b as unknown as Noeud]).map(() => 24 + SLOT * slot++);
    return { b, ys, y: ys.reduce((s, v) => s + v, 0) / ys.length };
  });
  const yRoot = n1.reduce((s, n) => s + n.y, 0) / n1.length;
  const H = 24 * 2 + SLOT * (slot - 1);
  let body = '';
  const proba = (xa: number, ya: number, xb: number, yb: number, p: number | string | undefined) => {
    if (p === undefined) return '';
    const len = Math.hypot(xb - xa, yb - ya);
    const t = 0.62;
    const mx = xa + (xb - xa) * t;
    const my = ya + (yb - ya) * t;
    // au-dessus d'une branche qui monte ou reste horizontale, au-dessous d'une branche qui descend (les étiquettes ne se glissent pas entre deux branches)
    const bas = yb - ya > 1 ? 1 : -1;
    const nx = (-(yb - ya) / len) * bas;
    const ny = ((xb - xa) / len) * bas;
    return txt(mx + nx * 13, my + ny * 13 + 5, texteProba(p), { size: 14, anchor: 'middle', weight: 'bold', cls: 'f-acc-txt f-halo' });
  };
  const ligne = (xa: number, ya: number, xb: number, yb: number) => `<line class="f-trait" x1="${r(xa)}" y1="${r(ya)}" x2="${r(xb)}" y2="${r(yb)}" stroke-width="2"/>`;
  const point = (x: number, y: number) => `<circle class="f-fill" cx="${r(x)}" cy="${r(y)}" r="3.2"/>`;
  let maxX = x0;
  if (racine) body += txt(x0 - 4, yRoot + 5, racine, { size: FS, anchor: 'end', weight: 'bold' });
  body += point(x0, yRoot);
  for (const n of n1) {
    const xa = x0 + seg;
    const w1 = textWidth(n.b.issue, FS) + 4;
    body += ligne(x0, yRoot, xa, n.y) + point(xa, n.y) + proba(x0, yRoot, xa, n.y, n.b.proba);
    body += txt(xa + 7, n.y + 5, n.b.issue, { size: FS, anchor: 'start', weight: 'bold' });
    maxX = Math.max(maxX, xa + 7 + w1);
    if (n.b.suite) {
      const xs = xa + 7 + w1 + 6;
      const xb = xs + seg;
      n.b.suite.forEach((f, i) => {
        const y = n.ys[i]!;
        body += ligne(xs, n.y, xb, y) + point(xb, y) + proba(xs, n.y, xb, y, f.proba);
        body += txt(xb + 7, y + 5, f.issue, { size: FS, anchor: 'start', weight: 'bold' });
        let right = xb + 7 + textWidth(f.issue, FS) + 4;
        if (f.resultat) {
          body += txt(right + 10, y + 5, f.resultat, { size: 14, anchor: 'start', cls: 'f-acc-txt' });
          right += 10 + textWidth(f.resultat, 14);
        }
        maxX = Math.max(maxX, right);
      });
    } else if (n.b.resultat) {
      const right = xa + 7 + w1 + 10;
      body += txt(right, n.y + 5, n.b.resultat, { size: 14, anchor: 'start', cls: 'f-acc-txt' });
      maxX = Math.max(maxX, right + textWidth(n.b.resultat, 14));
    }
  }
  const W = Math.round(maxX + 14);
  void hasSuite;
  return svgWrap({ w: W, h: Math.round(H), alt: spec.alt, titre: spec.titre ?? "Arbre de choix", type: 'arbre', body, maxWidth: Math.round(W * 1.5) });
}
