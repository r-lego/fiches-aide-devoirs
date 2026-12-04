/** Utilitaires communs aux renderers SVG (fonctions pures). */

export function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Arrondi à 2 décimales pour les coordonnées. */
export function r(x: number): string {
  const v = Math.round(x * 100) / 100;
  return String(Object.is(v, -0) ? 0 : v);
}

/** Nombre en notation française : virgule décimale, vrai signe moins. */
export function frNum(x: number): string {
  return String(x).replace('.', ',').replace('-', '−');
}

const NARROW = new Set("iIl1j.,;:'’!|ft()[]  ");
const WIDE = new Set('mwMW');

/** Estimation de largeur de texte (px) pour une police humaniste large (Luciole). Approximatif, volontairement généreux. */
export function textWidth(s: string, size: number): number {
  let w = 0;
  for (const ch of s) {
    if (NARROW.has(ch)) w += 0.32;
    else if (WIDE.has(ch)) w += 0.88;
    else if (ch >= 'A' && ch <= 'Z') w += 0.7;
    else w += 0.58;
  }
  return w * size;
}

export interface TxtOpts {
  size?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: 'normal' | 'bold';
  italic?: boolean;
  /** Classes additionnelles (ex. f-acc-txt, f-halo). */
  cls?: string;
}

export function txt(x: number, y: number, s: string, o: TxtOpts = {}): string {
  const a = [`x="${r(x)}"`, `y="${r(y)}"`];
  if (o.anchor && o.anchor !== 'start') a.push(`text-anchor="${o.anchor}"`);
  if (o.size) a.push(`font-size="${o.size}"`);
  if (o.weight === 'bold') a.push('font-weight="700"');
  if (o.italic) a.push('font-style="italic"');
  a.push(`class="f-txt${o.cls ? ' ' + o.cls : ''}"`);
  return `<text ${a.join(' ')}>${esc(s)}</text>`;
}

/** Fraction empilée : numérateur / trait / dénominateur, centrée en x ; `y` = ordonnée du trait de fraction. */
export function fraction(x: number, y: number, num: number, den: number, size = 15, cls = ''): string {
  const w = Math.max(textWidth(String(num), size), textWidth(String(den), size)) + 6;
  return [
    txt(x, y - 4, String(num), { size, anchor: 'middle', cls }),
    `<line class="f-trait" x1="${r(x - w / 2)}" y1="${r(y)}" x2="${r(x + w / 2)}" y2="${r(y)}" stroke-width="1.4"/>`,
    txt(x, y + size, String(den), { size, anchor: 'middle', cls }),
  ].join('');
}

/** Pointe de flèche pleine à (x, y), orientée selon `angle` (radians, direction de la flèche). */
export function arrowHead(x: number, y: number, angle: number, size = 9, cls = 'f-fill'): string {
  const a1 = angle + Math.PI - 0.4;
  const a2 = angle + Math.PI + 0.4;
  const p = [
    [x, y],
    [x + size * Math.cos(a1), y + size * Math.sin(a1)],
    [x + size * Math.cos(a2), y + size * Math.sin(a2)],
  ];
  return `<polygon class="${cls}" points="${p.map(([px, py]) => `${r(px)},${r(py)}`).join(' ')}"/>`;
}

export function hash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

export interface SvgOpts {
  w: number;
  h: number;
  alt: string;
  titre: string;
  type: string;
  /** Classe supplémentaire (ex. variante). */
  cls?: string;
  /** Facteur appliqué à `w` pour obtenir le max-width CSS (défaut 1,4). */
  agrandissement?: number;
  /** Largeur maximale absolue en px (sinon w × agrandissement). */
  maxWidth?: number;
  body: string;
}

export function svgWrap(o: SvgOpts): string {
  const id = `fig-${hash(o.type + o.alt + (o.cls ?? ''))}`;
  const mw = o.maxWidth ?? Math.round(o.w * (o.agrandissement ?? 1.4));
  return (
    `<svg class="fig-svg fig-${o.type}${o.cls ? ' ' + o.cls : ''}" xmlns="http://www.w3.org/2000/svg" ` +
    `viewBox="0 0 ${r(o.w)} ${r(o.h)}" role="img" aria-labelledby="${id}-t ${id}-d" ` +
    `style="width:100%;max-width:${mw}px;height:auto">` +
    `<title id="${id}-t">${esc(o.titre)}</title><desc id="${id}-d">${esc(o.alt)}</desc>` +
    o.body +
    `</svg>`
  );
}

export function dist(a: [number, number], b: [number, number]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

/** Rectangle [x0, y0, x1, y1] en px (boîtes de libellés, obstacles). */
export type Rect = [number, number, number, number];
export const overlap = (a: Rect, b: Rect): boolean => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

/** Motif de hachures (diagonale) d'identifiant `id`, à placer dans le corps du SVG (utilisé via `fill="url(#id)"`). */
export function hachurePattern(id: string, angle = 45, pas = 6, width = 2): string {
  return `<pattern id="${id}" width="${pas}" height="${pas}" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle})"><line class="f-trait" x1="0" y1="0" x2="0" y2="${pas}" stroke-width="${width}"/></pattern>`;
}

/** Nombre sans bruit de flottants (évite 0,30000000000000004), notation française. */
export function frNumRond(x: number, decimales = 6): string {
  const p = 10 ** decimales;
  return frNum(Math.round(x * p) / p);
}
