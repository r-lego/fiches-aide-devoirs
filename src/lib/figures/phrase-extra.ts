/**
 * Variantes de `schema-phrase` : `propositions` (phrase complexe), `groupe-nominal` (noyau et expansions).
 * La variante `reprise` réutilise le rendu de `accord` (voir schema-phrase.ts).
 */
import type { SchemaGroupeNominalSpec, SchemaPropositionsSpec } from './types';
import { esc, r, svgWrap, textWidth, txt } from './util';
import { wrap } from './frise';
import { miseEnPageFleches, dessineFleche } from './fleches-phrase';
import type { PosMot } from './fleches-phrase';

const PONCT = /^[,;:.!?)]$/;

/** Recompose une phrase à partir de morceaux : une espace entre eux, sauf avant une ponctuation isolée. */
export function joindre(parts: string[]): string {
  return parts.reduce((s, p, i) => (i === 0 ? p : s + (PONCT.test(p) ? '' : ' ') + p), '');
}

// ------------------------------------------------------------------ propositions

type Element = SchemaPropositionsSpec['elements'][number];

export function validatePropositions(spec: SchemaPropositionsSpec): string[] {
  const e: string[] = [];
  const recomposee = joindre(spec.elements.map((x) => x.texte));
  if (recomposee !== spec.phrase) e.push(`Les éléments ne recomposent pas la phrase : « ${recomposee} » ≠ « ${spec.phrase} ».`);
  if (!spec.elements.some((x) => !x.lien)) e.push('Au moins une proposition est nécessaire.');
  spec.elements.forEach((x, i) => {
    const nom = `Élément ${i} (« ${x.texte} »)`;
    if (x.lien) {
      if (!x.nature) e.push(`${nom} : un lien hors cadre exige « nature ».`);
      if (x.etiquette || x.liaison) e.push(`${nom} : un lien hors cadre n'a ni « etiquette » ni « liaison ».`);
      if (i === 0 || i === spec.elements.length - 1) e.push(`${nom} : un lien est placé entre deux propositions.`);
    } else {
      if (!x.etiquette) e.push(`${nom} : une proposition exige « etiquette ».`);
      if (x.liaison && !x.texte.includes(x.liaison)) e.push(`${nom} : « liaison » (« ${x.liaison} ») ne figure pas dans le texte.`);
    }
  });
  const lignes = [rendu(spec, 300, 15, spec.retours), rendu(spec, 700, 18, undefined)];
  if (lignes.some((l) => l.debord)) e.push('Un élément est trop large pour la version (ajuster « retours » ou raccourcir le texte).');
  if (spec.retours) for (const i of spec.retours) if (!(Number.isInteger(i) && i > 0 && i < spec.elements.length)) e.push(`« retours » : indice ${i} invalide.`);
  return e;
}

interface CellP {
  i: number;
  el: Element;
  lignes: { t: string; a: number }[]; // texte et décalage de caractères dans `texte`
  bw: number;
  bh: number;
  cw: number;
  etiq: string[];
  note: string[];
}

function lignesDeTexte(texte: string, maxW: number, size: number): { t: string; a: number }[] {
  const out: { t: string; a: number }[] = [];
  let cur = '';
  let start = 0;
  let pos = 0;
  for (const w of texte.split(' ')) {
    const cand = cur ? `${cur} ${w}` : w;
    if (cur && textWidth(cand, size) > maxW) {
      out.push({ t: cur, a: start });
      cur = w;
      start = pos;
    } else {
      if (!cur) start = pos;
      cur = cand;
    }
    pos += w.length + 1;
  }
  if (cur) out.push({ t: cur, a: start });
  return out;
}

function rendu(spec: SchemaPropositionsSpec, W: number, fs: number, retours?: number[]): { svg: string; debord: boolean } {
  const marge = 6;
  const padX = 10;
  const padY = 7;
  const lh = Math.round(fs * 1.3);
  const small = fs - 3;
  const GAPX = 8;
  let debord = false;
  const cells: CellP[] = spec.elements.map((el, i) => {
    if (el.lien) {
      const nat = el.nature ? [el.nature] : [];
      const cw = Math.max(textWidth(el.texte, fs) + 6, ...nat.map((t) => textWidth(t, small) + 4));
      return { i, el, lignes: [{ t: el.texte, a: 0 }], bw: textWidth(el.texte, fs) + 6, bh: lh, cw, etiq: [], note: nat };
    }
    const maxText = W - 2 * marge - 2 * padX;
    const lignes = lignesDeTexte(el.texte, maxText, fs);
    const tw = Math.max(...lignes.map((l) => textWidth(l.t, fs)));
    const bw = tw + 2 * padX;
    const nbChars = Math.max(14, Math.floor(Math.max(bw, 120) / (small * 0.56)));
    const etiq = wrap(el.etiquette ?? '', nbChars);
    const note = el.liaison && el.nature ? [`lien : ${el.nature}`] : [];
    const ew = Math.max(...etiq.map((t) => textWidth(t, small)), ...note.map((t) => textWidth(t, small)), 0) + 6;
    if (bw > W - 2 * marge + 0.5 || ew > W - 2 * marge + 0.5) debord = true;
    return { i, el, lignes, bw, bh: lignes.length * lh + 2 * padY, cw: Math.max(bw, ew), etiq, note };
  });
  // lignes : retours explicites, sinon glouton (un lien n'est jamais séparé de la proposition qui le suit)
  const rows: CellP[][] = [[]];
  let x = marge;
  cells.forEach((c, k) => {
    const cur = rows[rows.length - 1]!;
    const apresLien = k > 0 && cells[k - 1]!.el.lien === true;
    const saut = retours ? retours.includes(k) : x + c.cw > W - marge && !apresLien;
    if (cur.length > 0 && saut) {
      rows.push([]);
      x = marge;
    }
    rows[rows.length - 1]!.push(c);
    x += c.cw + GAPX;
  });
  let body = '';
  let y = 8;
  for (const row of rows) {
    const total = row.reduce((s, c) => s + c.cw, 0) + GAPX * (row.length - 1);
    if (total > W - 2 * marge + 0.5) debord = true;
    let cx = (W - total) / 2;
    const bhMax = Math.max(...row.map((c) => (c.el.lien ? 0 : c.bh)));
    let bas = 0;
    for (const c of row) {
      const mid = cx + c.cw / 2;
      if (c.el.lien) {
        const ty = y + bhMax / 2 + fs * 0.34;
        body += txt(mid, ty, c.el.texte, { size: fs, anchor: 'middle', weight: 'bold', cls: 'f-acc-txt' });
        c.note.forEach((t, k) => (body += txt(mid, y + bhMax + small + 6 + k * (small * 1.25), t, { size: small, anchor: 'middle', italic: true })));
        bas = Math.max(bas, bhMax + 6 + c.note.length * small * 1.25 + small * 0.4);
      } else {
        body += `<rect class="f-trait" x="${r(mid - c.bw / 2)}" y="${r(y)}" width="${r(c.bw)}" height="${r(c.bh)}" rx="8" stroke-width="2"/>`;
        c.lignes.forEach((l, k) => {
          const ty = y + padY + lh * k + fs * 1.0;
          const lia = c.el.liaison;
          const li = lia ? c.el.texte.indexOf(lia) : -1;
          const [a, b] = [l.a, l.a + l.t.length];
          const [ha, hb] = li >= 0 ? [Math.max(a, li), Math.min(b, li + lia!.length)] : [0, 0];
          let inner: string;
          if (li >= 0 && ha < hb) {
            inner = `${esc(c.el.texte.slice(a, ha))}<tspan class="f-acc-txt f-fin" font-weight="700">${esc(c.el.texte.slice(ha, hb))}</tspan>${esc(c.el.texte.slice(hb, b))}`;
          } else inner = esc(l.t);
          body += `<text x="${r(mid)}" y="${r(ty)}" text-anchor="middle" font-size="${fs}" class="f-txt">${inner}</text>`;
        });
        let ly = y + c.bh + small + 6;
        c.etiq.forEach((t) => {
          body += txt(mid, ly, t, { size: small, anchor: 'middle', weight: 'bold' });
          ly += small * 1.25;
        });
        c.note.forEach((t) => {
          body += txt(mid, ly, t, { size: small, anchor: 'middle', italic: true });
          ly += small * 1.25;
        });
        bas = Math.max(bas, ly - y);
      }
      cx += c.cw + GAPX;
    }
    y += Math.max(bas, bhMax) + 18;
  }
  const svg = svgWrap({
    w: W,
    h: Math.round(y - 4),
    alt: spec.alt,
    titre: spec.titre ?? 'Propositions de la phrase',
    type: 'schema-phrase',
    cls: W > 400 ? 'fig-h' : 'fig-v',
    body,
    maxWidth: Math.round(W * (W < 400 ? 1.4 : 1.05)),
  });
  return { svg, debord };
}

export function renderPropositions(spec: SchemaPropositionsSpec): string {
  return `<div class="fig-duo fig-duo-phrase">${rendu(spec, 700, 18, undefined).svg}${rendu(spec, 300, 15, spec.retours).svg}</div>`;
}

// --------------------------------------------------------------- groupe nominal

export function validateGroupeNominal(spec: SchemaGroupeNominalSpec): string[] {
  const e: string[] = [];
  const recomposee = joindre(spec.mots.map((m) => m.texte));
  if (recomposee !== spec.phrase) e.push(`Les mots ne recomposent pas la phrase : « ${recomposee} » ≠ « ${spec.phrase} ».`);
  const noyaux = spec.mots.filter((m) => m.role === 'noyau');
  if (noyaux.length !== 1) e.push(`Un seul noyau est attendu (${noyaux.length} trouvé(s)).`);
  spec.mots.forEach((m, i) => {
    if (m.role === 'expansion' && !m.etiquette) e.push(`Expansion « ${m.texte} » (mot ${i}) : « etiquette » obligatoire.`);
  });
  if (spec.retours) for (const i of spec.retours) if (!(Number.isInteger(i) && i > 0 && i < spec.mots.length)) e.push(`« retours » : indice ${i} invalide.`);
  if (noyaux.length === 1) {
    for (const [W, fs, ret] of [[700, 18, undefined], [300, 15, spec.retours]] as const) {
      const { lignes } = positionsGN(spec, W, fs, ret);
      const noy = spec.mots.findIndex((m) => m.role === 'noyau');
      const ln = lignes.findIndex((l) => l.includes(noy));
      spec.mots.forEach((m, i) => {
        if (m.role === 'expansion' && !lignes[ln]!.includes(i)) e.push(`Version ${W > 400 ? 'large' : 'étroite'} : l'expansion « ${m.texte} » n'est pas sur la même ligne que le noyau (ajuster « retours »).`);
      });
      const trop = lignes.some((l) => l.reduce((s, i) => s + cellW(spec, i, fs), 0) + 8 * (l.length - 1) > W - 12 + 0.5);
      if (trop) e.push(`Version ${W > 400 ? 'large' : 'étroite'} : une ligne dépasse la largeur (ajuster « retours »).`);
    }
  }
  return e;
}

function motW(spec: SchemaGroupeNominalSpec, i: number, fs: number): number {
  const m = spec.mots[i]!;
  return textWidth(m.texte, fs) * (m.role === 'noyau' ? 1.06 : 1) + (m.role ? 20 : 8);
}
function cellW(spec: SchemaGroupeNominalSpec, i: number, fs: number): number {
  const m = spec.mots[i]!;
  const ew = m.etiquette ? Math.max(...wrap(m.etiquette, 11).map((t) => textWidth(t, fs - 3))) + 6 : 0;
  return Math.max(motW(spec, i, fs), ew);
}

function positionsGN(spec: SchemaGroupeNominalSpec, W: number, fs: number, retours?: number[]) {
  const lignes: number[][] = [[]];
  let x = 6;
  spec.mots.forEach((_, i) => {
    const w = cellW(spec, i, fs);
    const cur = lignes[lignes.length - 1]!;
    if (cur.length && (retours?.includes(i) || (!retours && x + w > W - 6))) {
      lignes.push([]);
      x = 6;
    }
    lignes[lignes.length - 1]!.push(i);
    x += w + 8;
  });
  const pos = new Map<number, PosMot>();
  lignes.forEach((l, li) => {
    const total = l.reduce((s, i) => s + cellW(spec, i, fs), 0) + 8 * (l.length - 1);
    let cx = (W - total) / 2;
    for (const i of l) {
      const w = cellW(spec, i, fs);
      pos.set(i, { x: cx + w / 2, w, ligne: li, cible: cx + w / 2 });
      cx += w + 8;
    }
  });
  return { lignes, pos };
}

function rendreGN(spec: SchemaGroupeNominalSpec, W: number, fs: number, retours: number[] | undefined, cls: string): string {
  const { lignes, pos } = positionsGN(spec, W, fs, retours);
  const noyau = spec.mots.findIndex((m) => m.role === 'noyau');
  const small = fs - 3;
  const bh = Math.round(fs * 2.05);
  const fleches = spec.mots.flatMap((m, i) => (m.role === 'expansion' && noyau >= 0 ? [{ de: i, vers: noyau }] : []));
  const { fleches: mis, hautMax } = miseEnPageFleches(fleches, pos, small);
  let body = '';
  let y = 10;
  const tops: number[] = [];
  lignes.forEach((l, li) => {
    const haut = mis.some((m) => m.ligne === li) ? 30 + Math.max(0, Math.ceil((hautMax.get(li) ?? 0) * 0.94 - 20)) : 6;
    const top = y + haut; // haut des cadres
    tops.push(top);
    let maxEt = 0;
    for (const i of l) {
      const m = spec.mots[i]!;
      const p = pos.get(i)!;
      const bw = motW(spec, i, fs);
      const mid = p.x;
      if (m.role === 'noyau') body += `<rect class="f-trait f-acc" fill="none" x="${r(mid - bw / 2)}" y="${top}" width="${r(bw)}" height="${bh}" rx="8" stroke-width="3.2"/><rect class="f-fill-acc" fill-opacity="0.12" stroke="none" x="${r(mid - bw / 2)}" y="${top}" width="${r(bw)}" height="${bh}" rx="8"/>`;
      else if (m.role === 'expansion') body += `<rect class="f-trait" x="${r(mid - bw / 2)}" y="${top}" width="${r(bw)}" height="${bh}" rx="8" stroke-width="2" stroke-dasharray="6 4"/>`;
      body += txt(mid, top + bh / 2 + fs * 0.34, m.texte, { size: fs, anchor: 'middle', weight: m.role === 'noyau' ? 'bold' : 'normal' });
      if (m.etiquette) {
        const ls = wrap(m.etiquette, 11);
        maxEt = Math.max(maxEt, ls.length);
        ls.forEach((t, k) => (body += txt(mid, top + bh + small + 7 + k * small * 1.3, t, { size: small, anchor: 'middle', weight: m.role ? 'bold' : 'normal', italic: !m.role, cls: m.role === 'noyau' ? 'f-acc-txt' : '' })));
      }
    }
    y = top + bh + 12 + (maxEt ? maxEt * small * 1.3 + small : 4);
  });
  for (const m of mis) body += dessineFleche(m, tops[m.ligne]! - 4, small);
  return svgWrap({ w: W, h: Math.round(y), alt: spec.alt, titre: spec.titre ?? 'Groupe nominal', type: 'schema-phrase', cls, body, maxWidth: Math.round(W * (W < 400 ? 1.4 : 1.05)) });
}

export function renderGroupeNominal(spec: SchemaGroupeNominalSpec): string {
  return `<div class="fig-duo fig-duo-phrase">${rendreGN(spec, 700, 18, undefined, 'fig-h')}${rendreGN(spec, 300, 15, spec.retours, 'fig-v')}</div>`;
}
