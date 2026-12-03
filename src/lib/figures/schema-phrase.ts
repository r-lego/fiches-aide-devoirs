import type { SchemaAccordSpec, SchemaConstituantsSpec, SchemaPhraseSpec, SchemaRepriseSpec } from './types';
import { esc, r, svgWrap, textWidth, txt } from './util';
import { wrap } from './frise';
import { miseEnPageFleches, dessineFleche } from './fleches-phrase';
import type { PosMot } from './fleches-phrase';
import { renderGroupeNominal, renderPropositions, validateGroupeNominal, validatePropositions } from './phrase-extra';

const GAP = 7;

// ------------------------------------------------------------------ validation

export function validateSchemaPhrase(specIn: SchemaPhraseSpec): string[] {
  if (specIn.variante === 'propositions') return validatePropositions(specIn);
  if (specIn.variante === 'groupe-nominal') return validateGroupeNominal(specIn);
  const e: string[] = [];
  const spec = specIn.variante === 'reprise' ? repriseEnAccord(specIn) : specIn;
  const reprise = specIn.variante === 'reprise';
  if (spec.variante === 'constituants') {
    const recomposee = spec.groupes.map((g) => g.texte).join(' ');
    if (recomposee !== spec.phrase) e.push(`Les groupes ne recomposent pas la phrase : « ${recomposee} » ≠ « ${spec.phrase} ».`);
    spec.groupes.forEach((g, i) => {
      if (!g.etiquette.trim()) e.push(`Groupe ${i} (« ${g.texte} ») sans étiquette.`);
    });
    for (const g of spec.englobants ?? []) {
      if (!(Number.isInteger(g.de) && Number.isInteger(g.a) && g.de >= 0 && g.a < spec.groupes.length && g.de < g.a))
        e.push(`Englobant « ${g.etiquette} » : indices invalides (${g.de}–${g.a}).`);
    }
  } else {
    const recomposee = spec.mots.map((m) => m.texte + (m.terminaison ?? '')).join(' ');
    if (recomposee !== spec.phrase) e.push(`Les mots ne recomposent pas la phrase : « ${recomposee} » ≠ « ${spec.phrase} ».`);
    for (const f of spec.fleches) {
      const n = spec.mots.length;
      const nom = f.etiquette ?? `${f.de} → ${f.vers}`;
      if (![f.de, f.vers].every((i) => Number.isInteger(i) && i >= 0 && i < n)) e.push(`Flèche « ${nom} » : indice de mot invalide.`);
      else {
        if (f.de === f.vers) e.push(`Flèche « ${nom} » : départ et arrivée identiques.`);
        if (!reprise && !spec.mots[f.vers].terminaison) e.push(`Flèche « ${nom} » : le mot d'arrivée « ${spec.mots[f.vers].texte} » n'a pas de terminaison mise en évidence.`);
      }
    }
    // plusieurs flèches vers un même mot : une seule étiquette commune (les autres flèches répètent la même ou n'en ont pas)
    const parCible = new Map<number, Set<string>>();
    for (const f of spec.fleches) if (f.etiquette) parCible.set(f.vers, (parCible.get(f.vers) ?? new Set()).add(f.etiquette));
    for (const [vers, labels] of parCible)
      if (labels.size > 1) e.push(`Plusieurs flèches arrivent à « ${spec.mots[vers]?.texte ?? vers} » avec des étiquettes différentes (${[...labels].map((l) => `« ${l} »`).join(', ')}) : une seule étiquette commune.`);
    const lignes = lignesAccord(spec, 300, spec.retours);
    for (const f of spec.fleches) {
      if (Number.isInteger(f.de) && Number.isInteger(f.vers) && f.de >= 0 && f.vers >= 0 && f.de < spec.mots.length && f.vers < spec.mots.length) {
        const lv = lignes.findIndex((l) => l.includes(f.vers));
        const ld = lignes.findIndex((l) => l.includes(f.de));
        if (lv !== ld) e.push(`Version étroite : la flèche « ${f.etiquette ?? `${f.de} → ${f.vers}`} » relie deux lignes différentes (ajuster « retours »).`);
      }
    }
    if (lignes.some((l) => largeurLigne(spec, l, 15) > 300 - 12)) e.push('Version étroite : une ligne dépasse la largeur (ajuster « retours »).');
    e.push(...notesEnConflit(spec, 580, 19), ...notesEnConflit(spec, 300, 15, spec.retours));
  }
  return e;
}

/** La variante `reprise` se rend comme `accord` (mots sans terminaison, mots encadrés). */
function repriseEnAccord(spec: SchemaRepriseSpec): SchemaAccordSpec {
  return { ...spec, variante: 'accord', titre: spec.titre ?? 'Reprise par un pronom' } as unknown as SchemaAccordSpec;
}

// ---------------------------------------------------------------- constituants

interface Cellule {
  i: number;
  bw: number;
  cw: number;
  etiq: string[];
}

function renderConstituantsVariante(spec: SchemaConstituantsSpec, W: number, fs: number, cls: string): string {
  const marge = 6;
  const padX = 11;
  const bh = Math.round(fs * 2.05);
  const cells: Cellule[] = spec.groupes.map((g, i) => {
    const bw = textWidth(g.texte, fs) + 2 * padX;
    const etiq = wrap(g.etiquette, 13);
    const ew = Math.max(...etiq.map((t) => textWidth(t, fs - 3)), 0) + 6;
    return { i, bw, cw: Math.max(bw, ew), etiq };
  });
  // découpage en lignes
  const lignes: Cellule[][] = [[]];
  let x = marge;
  for (const c of cells) {
    if (x + c.cw > W - marge && lignes[lignes.length - 1].length) {
      lignes.push([]);
      x = marge;
    }
    lignes[lignes.length - 1].push(c);
    x += c.cw + GAP;
  }
  let body = '';
  let y = 10;
  const labelH = (fs - 3) * 1.3;
  for (const ligne of lignes) {
    const total = ligne.reduce((s, c) => s + c.cw, 0) + GAP * (ligne.length - 1);
    let cx = (W - total) / 2;
    const maxEt = Math.max(...ligne.map((c) => c.etiq.length));
    const centres = new Map<number, number>();
    for (const c of ligne) {
      const g = spec.groupes[c.i];
      const mid = cx + c.cw / 2;
      centres.set(c.i, mid);
      body += `<rect class="f-trait${g.accent ? ' f-acc' : ''}" x="${r(mid - c.bw / 2)}" y="${y}" width="${r(c.bw)}" height="${bh}" rx="7" stroke-width="${g.accent ? 3 : 2}"${g.pointille ? ' stroke-dasharray="6 4"' : ''}/>`;
      body += txt(mid, y + bh / 2 + fs * 0.34, g.texte, { size: fs, anchor: 'middle' });
      c.etiq.forEach((t, k) => {
        body += txt(mid, y + bh + (fs - 3) + 8 + k * labelH, t, { size: fs - 3, anchor: 'middle', weight: 'bold', cls: g.accent ? 'f-acc-txt' : '' });
      });
      cx += c.cw + GAP;
    }
    let ly = y + bh + 8 + maxEt * labelH + 6;
    // accolades
    for (const eng of spec.englobants ?? []) {
      if (!(ligne.some((c) => c.i === eng.de) && ligne.some((c) => c.i === eng.a))) continue;
      const cde = ligne.find((c) => c.i === eng.de)!;
      const ca = ligne.find((c) => c.i === eng.a)!;
      const x0 = centres.get(eng.de)! - cde.bw / 2;
      const x1 = centres.get(eng.a)! + ca.bw / 2;
      body += `<path class="f-trait" d="M${r(x0)},${r(ly)} L${r(x0)},${r(ly + 8)} L${r(x1)},${r(ly + 8)} L${r(x1)},${r(ly)}" stroke-width="1.8"/>`;
      body += txt((x0 + x1) / 2, ly + 8 + fs + 3, eng.etiquette, { size: fs - 3, anchor: 'middle', weight: 'bold' });
      ly += 8 + fs + 8;
    }
    y = ly + 12;
  }
  return svgWrap({
    w: W,
    h: Math.round(y - 2),
    alt: spec.alt,
    titre: spec.titre ?? 'Constituants de la phrase',
    type: 'schema-phrase',
    cls,
    body,
    maxWidth: Math.round(W * (W < 400 ? 1.4 : 1.05)),
  });
}

// ----------------------------------------------------------------------- accord

function largeurMot(m: { texte: string; terminaison?: string }, fs: number): number {
  return textWidth(m.texte + (m.terminaison ?? ''), fs) + (m.terminaison ? 4 : 0);
}

/** Sépare la ponctuation finale de la terminaison (« e, » → « e » + « , ») : elle n'est ni soulignée ni mise en évidence. */
export function separePonctuation(terminaison: string): { fin: string; ponct: string } {
  const m = /^(.*?)([\s.,;:!?…)»"'’]*)$/u.exec(terminaison)!;
  return m[1] ? { fin: m[1], ponct: m[2]! } : { fin: terminaison, ponct: '' };
}

function largeurLigne(spec: SchemaAccordSpec, idx: number[], fs: number): number {
  return idx.reduce((s, i) => s + largeurMot(spec.mots[i], fs), 0) + fs * 0.5 * (idx.length - 1);
}

/** Répartit les indices de mots en lignes (retours explicites, sinon glouton). */
function lignesAccord(spec: SchemaAccordSpec, W: number, retours?: number[]): number[][] {
  const lignes: number[][] = [[]];
  spec.mots.forEach((_, i) => {
    const cur = lignes[lignes.length - 1];
    const force = retours?.includes(i);
    const depasse = !retours && cur.length && largeurLigne(spec, [...cur, i], 15) > W - 12;
    if ((force || depasse) && cur.length) lignes.push([]);
    lignes[lignes.length - 1].push(i);
  });
  return lignes;
}

function positionsAccord(spec: SchemaAccordSpec, W: number, fs: number, retours?: number[]) {
  const lignes = lignesAccord(spec, W, retours);
  const pos = new Map<number, PosMot>();
  lignes.forEach((ligne, li) => {
    let x = (W - largeurLigne(spec, ligne, fs)) / 2;
    for (const i of ligne) {
      const m = spec.mots[i];
      const w = largeurMot(m, fs);
      const fin = m.terminaison ? textWidth(separePonctuation(m.terminaison).fin, fs) * 1.08 : 0;
      const ponctW = m.terminaison ? textWidth(separePonctuation(m.terminaison).ponct, fs) : 0;
      pos.set(i, { x: x + w / 2, w, ligne: li, cible: m.terminaison ? x + w - ponctW - fin / 2 : x + w / 2 });
      x += w + fs * 0.5;
    }
  });
  return { lignes, pos };
}

const NOTE_MAX = 11;

/** Lignes d'une note : « | » force un retour à la ligne, sinon découpe automatique. */
function lignesNote(note: string): string[] {
  return note.includes('|') ? note.split('|') : wrap(note, NOTE_MAX);
}

/** Notes qui se chevauchent sur une même ligne (liste d'erreurs). */
function notesEnConflit(spec: SchemaAccordSpec, W: number, fs: number, retours?: number[]): string[] {
  const { pos } = positionsAccord(spec, W, fs, retours);
  const boxes: { i: number; l: number; a: number; b: number }[] = [];
  spec.mots.forEach((m, i) => {
    if (!m.note) return;
    const w = Math.max(...lignesNote(m.note).map((t) => textWidth(t, fs - 3)));
    const p = pos.get(i)!;
    boxes.push({ i, l: p.ligne, a: p.x - w / 2, b: p.x + w / 2 });
  });
  const e: string[] = [];
  for (const u of boxes)
    for (const v of boxes)
      if (u.i < v.i && u.l === v.l && u.a < v.b + 4 && v.a < u.b + 4)
        e.push(`Notes de « ${spec.mots[u.i].texte} » et « ${spec.mots[v.i].texte} » en chevauchement (largeur ${W}).`);
  return e;
}

function renderAccordVariante(spec: SchemaAccordSpec, W: number, fs: number, retours: number[] | undefined, cls: string): string {
  const { lignes, pos } = positionsAccord(spec, W, fs, retours);
  const noteSize = fs - 3;
  const nlh = noteSize * 1.25;
  const { fleches, hautMax } = miseEnPageFleches(spec.fleches, pos, noteSize);
  let body = '';
  let y = 16;
  const bases: number[] = [];
  lignes.forEach((ligne, li) => {
    const arcs = fleches.filter((m) => m.ligne === li);
    // 66 px suffisent jusqu'à une hauteur d'arc de 52 ; au-delà on réserve la place nécessaire
    const haut = arcs.length ? 66 + Math.max(0, Math.ceil((hautMax.get(li) ?? 0) * 0.94 - 48.9)) : 12;
    const base = y + haut + fs;
    bases.push(base);
    let notesH = 0;
    for (const i of ligne) {
      const m = spec.mots[i];
      const p = pos.get(i)!;
      if (m.terminaison) {
        const { fin, ponct } = separePonctuation(m.terminaison);
        body += `<text x="${r(p.x)}" y="${r(base)}" text-anchor="middle" font-size="${fs}" class="f-txt">${esc(m.texte)}<tspan class="f-acc-txt f-fin" font-weight="700">${esc(fin)}</tspan>${ponct ? esc(ponct) : ''}</text>`;
      } else body += txt(p.x, base, m.texte, { size: fs, anchor: 'middle' });
      if ((m as { accent?: boolean }).accent)
        body += `<rect class="f-trait f-acc" fill="none" x="${r(p.x - p.w / 2 - 4)}" y="${r(base - fs - 1)}" width="${r(p.w + 8)}" height="${r(fs * 1.4 + 2)}" rx="6" stroke-width="2.2"/>`;
      if (m.note) {
        const ls = lignesNote(m.note);
        ls.forEach((t, k) => (body += txt(p.x, base + noteSize + 9 + k * nlh, t, { size: noteSize, anchor: 'middle', italic: true })));
        notesH = Math.max(notesH, ls.length * nlh + 8);
      }
    }
    y = base + (notesH ? noteSize + 6 + notesH : 10) + 14;
  });
  // flèches courbes (au-dessus des mots, sur une même ligne)
  for (const m of fleches) body += dessineFleche(m, bases[m.ligne]! - fs - 4, noteSize);
  return svgWrap({
    w: W,
    h: Math.round(y - 4),
    alt: spec.alt,
    titre: spec.titre ?? "Accord du participe passé",
    type: 'schema-phrase',
    cls,
    body,
    maxWidth: Math.round(W * (W < 400 ? 1.4 : 1.05)),
  });
}

// ---------------------------------------------------------------------- export

export function renderSchemaPhrase(spec: SchemaPhraseSpec): string {
  if (spec.variante === 'propositions') return renderPropositions(spec);
  if (spec.variante === 'groupe-nominal') return renderGroupeNominal(spec);
  if (spec.variante === 'reprise') {
    const a = repriseEnAccord(spec);
    return `<div class="fig-duo fig-duo-phrase">${renderAccordVariante(a, 580, 19, undefined, 'fig-h')}${renderAccordVariante(a, 300, 15, spec.retours, 'fig-v')}</div>`;
  }
  if (spec.variante === 'constituants') {
    return `<div class="fig-duo fig-duo-phrase">${renderConstituantsVariante(spec, 700, 18, 'fig-h')}${renderConstituantsVariante(spec, 300, 15, 'fig-v')}</div>`;
  }
  return `<div class="fig-duo fig-duo-phrase">${renderAccordVariante(spec, 580, 19, undefined, 'fig-h')}${renderAccordVariante(spec, 300, 15, spec.retours, 'fig-v')}</div>`;
}
