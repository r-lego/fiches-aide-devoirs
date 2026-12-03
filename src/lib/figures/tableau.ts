/** Tableau de valeurs / de proportionnalité (type `tableau`), avec flèches de coefficient. */
import type { TableauSpec } from './types';
import { arrowHead, frNumRond, r, svgWrap, textWidth, txt } from './util';

type Fleche = NonNullable<TableauSpec['flechesColonnes']>[number];

/** Valeur numérique d'une case (nombre, ou texte « 1,5 ») ; null pour « ? » ou tout autre texte. */
export function valeurCase(c: number | string | undefined): number | null {
  if (typeof c === 'number') return Number.isFinite(c) ? c : null;
  if (typeof c !== 'string') return null;
  const m = /^\s*([-−]?)\s*(\d+(?:[.,]\d+)?)\s*$/.exec(c);
  return m ? (m[1] ? -1 : 1) * Number(m[2]!.replace(',', '.')) : null;
}

const egal = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
const appliquer = (v: number, f: Fleche) => (f.operation === 'diviser' ? v / f.coefficient : v * f.coefficient);
const texteFleche = (f: Fleche) => `${f.operation === 'diviser' ? '÷' : '×'} ${frNumRond(f.coefficient)}`;

export function validateTableau(spec: TableauSpec): string[] {
  const e: string[] = [];
  const L = spec.lignes;
  const maxL = spec.doubleEntree ? 8 : 4;
  if (L.length < 1 || L.length > maxL) e.push(`Un tableau${spec.doubleEntree ? ' à double entrée' : ''} a entre 1 et ${maxL} lignes.`);
  const n = L[0]?.valeurs.length ?? 0;
  if (n < 2 || n > 12) e.push('Un tableau a entre 2 et 12 colonnes de valeurs.');
  if (spec.doubleEntree && spec.proportionnel) e.push('« doubleEntree » et « proportionnel » sont incompatibles.');
  if (spec.doubleEntree && L.length < 2) e.push('Un tableau à double entrée a au moins 2 lignes (en-têtes de colonnes + une ligne).');
  (spec.misesEnEvidence ?? []).forEach((m, i) => {
    if (!(Number.isInteger(m.ligne) && m.ligne >= 0 && m.ligne < L.length && Number.isInteger(m.colonne) && m.colonne >= 0 && m.colonne < n))
      e.push(`Mise en évidence ${i + 1} : case (ligne ${m.ligne}, colonne ${m.colonne}) inexistante.`);
  });
  L.forEach((l) => {
    if (l.valeurs.length !== n) e.push(`Ligne « ${l.entete} » : ${l.valeurs.length} valeur(s) au lieu de ${n}.`);
  });
  if (e.length) return e;
  const v = (i: number, c: number) => valeurCase(L[i]!.valeurs[c]);
  if (spec.proportionnel) {
    if (L.length < 2) e.push('Un tableau de proportionnalité a au moins 2 lignes.');
    for (let i = 1; i < L.length; i++) {
      let k: number | null = null;
      for (let c = 0; c < n; c++) {
        const a = v(0, c);
        const b = v(i, c);
        if (a === null || b === null) continue;
        if (a === 0) {
          if (b !== 0) e.push(`Colonne ${c + 1} : 0 ne peut correspondre qu'à 0 dans un tableau de proportionnalité.`);
          continue;
        }
        if (k === null) k = b / a;
        else if (!egal(b / a, k)) e.push(`Le tableau n'est pas proportionnel : la colonne ${c + 1} (${frNumRond(a)} → ${frNumRond(b)}) ne suit pas le coefficient ${frNumRond(k, 4)} des colonnes précédentes.`);
      }
    }
  }
  (spec.flechesColonnes ?? []).forEach((f, i) => {
    if (![f.de, f.vers].every((c) => Number.isInteger(c) && c >= 0 && c < n) || f.de === f.vers) {
      e.push(`Flèche de colonnes ${i + 1} : colonnes invalides (0 à ${n - 1}, distinctes).`);
      return;
    }
    if (!(f.coefficient > 0)) e.push(`Flèche de colonnes ${i + 1} : le coefficient doit être > 0.`);
    else
      for (let l = 0; l < L.length; l++) {
        const a = v(l, f.de);
        const b = v(l, f.vers);
        if (a !== null && b !== null && !egal(appliquer(a, f), b))
          e.push(`Flèche « ${texteFleche(f)} » (colonnes ${f.de + 1} → ${f.vers + 1}) : sur la ligne « ${L[l]!.entete} », ${frNumRond(a)} ${texteFleche(f)} ne donne pas ${frNumRond(b)}.`);
      }
  });
  (spec.flechesLignes ?? []).forEach((f, i) => {
    if (![f.de, f.vers].every((l) => Number.isInteger(l) && l >= 0 && l < L.length) || f.de === f.vers) {
      e.push(`Flèche de lignes ${i + 1} : lignes invalides (0 à ${L.length - 1}, distinctes).`);
      return;
    }
    if (!(f.coefficient > 0)) e.push(`Flèche de lignes ${i + 1} : le coefficient doit être > 0.`);
    else
      for (let c = 0; c < n; c++) {
        const a = v(f.de, c);
        const b = v(f.vers, c);
        if (a !== null && b !== null && !egal(appliquer(a, f), b))
          e.push(`Flèche « ${texteFleche(f)} » (lignes ${f.de + 1} → ${f.vers + 1}) : colonne ${c + 1}, ${frNumRond(a)} ${texteFleche(f)} ne donne pas ${frNumRond(b)}.`);
      }
  });
  return e;
}

const caseTexte = (c: number | string): string => (typeof c === 'number' ? frNumRond(c) : c);

export function renderTableau(spec: TableauSpec): string {
  const L = spec.lignes;
  const n = L[0]!.valeurs.length;
  const RH = 38;
  const wEntete = Math.max(spec.doubleEntree ? 44 : 64, ...L.map((l) => textWidth(l.entete, 15) + 20));
  const wCase = Math.max(spec.doubleEntree || n > 8 ? 36 : 46, ...L.flatMap((l) => l.valeurs.map((c) => textWidth(caseTexte(c), 16) + 20)));
  const fc = spec.flechesColonnes ?? [];
  const fl = spec.flechesLignes ?? [];
  // niveaux des flèches de colonnes : les plus courtes en bas
  const ordre = fc.map((f, i) => ({ f, i })).sort((a, b) => Math.abs(a.f.vers - a.f.de) - Math.abs(b.f.vers - b.f.de));
  const niveaux: { lo: number; hi: number; lv: number }[] = [];
  const niveauDe = new Map<number, number>();
  for (const { f, i } of ordre) {
    const [lo, hi] = [Math.min(f.de, f.vers), Math.max(f.de, f.vers)];
    let lv = 0;
    while (niveaux.some((x) => x.lv === lv && x.lo <= hi && lo <= x.hi)) lv++;
    niveaux.push({ lo, hi, lv });
    niveauDe.set(i, lv);
  }
  const nbNiv = fc.length ? Math.max(...niveauDe.values()) + 1 : 0;
  const LV = 36;
  const ML = 12;
  const MT = 10 + nbNiv * LV + (nbNiv ? 12 : 0);
  const widthTable = wEntete + n * wCase;
  const lvL: number[] = [];
  const lignesOrdre = fl.map((f, i) => ({ f, i })).sort((a, b) => Math.abs(a.f.vers - a.f.de) - Math.abs(b.f.vers - b.f.de));
  const nivL: { lo: number; hi: number; lv: number }[] = [];
  for (const { f, i } of lignesOrdre) {
    const [lo, hi] = [Math.min(f.de, f.vers), Math.max(f.de, f.vers)];
    let lv = 0;
    while (nivL.some((x) => x.lv === lv && x.lo <= hi && lo <= x.hi)) lv++;
    nivL.push({ lo, hi, lv });
    lvL[i] = lv;
  }
  const nbNivL = fl.length ? Math.max(...lvL) + 1 : 0;
  const maxLab = Math.max(0, ...fl.map((f) => textWidth(texteFleche(f), 15)));
  const MR = nbNivL ? 14 + nbNivL * 12 + maxLab + 10 : 12;
  const W = ML + widthTable + MR;
  const H = MT + L.length * RH + 12;
  const cx = (c: number) => ML + wEntete + c * wCase + wCase / 2;
  const cy = (l: number) => MT + l * RH + RH / 2;
  let body = '';
  // fond de la colonne d'en-têtes (et de la ligne d'en-têtes pour un tableau à double entrée)
  body += `<rect class="f-fill-acc" fill-opacity="0.12" x="${ML}" y="${MT}" width="${wEntete}" height="${L.length * RH}"/>`;
  if (spec.doubleEntree) body += `<rect class="f-fill-acc" fill-opacity="0.12" x="${ML + wEntete}" y="${MT}" width="${n * wCase}" height="${RH}"/>`;
  for (const m of spec.misesEnEvidence ?? [])
    body += `<rect class="f-fill-acc" fill-opacity="0.32" x="${ML + wEntete + m.colonne * wCase}" y="${MT + m.ligne * RH}" width="${wCase}" height="${RH}"/>`;
  // grille
  body += `<rect class="f-trait" x="${ML}" y="${MT}" width="${widthTable}" height="${L.length * RH}" stroke-width="2"/>`;
  for (let l = 1; l < L.length; l++) body += `<line class="f-trait" x1="${ML}" y1="${MT + l * RH}" x2="${ML + widthTable}" y2="${MT + l * RH}" stroke-width="1.5"/>`;
  body += `<line class="f-trait" x1="${ML + wEntete}" y1="${MT}" x2="${ML + wEntete}" y2="${MT + L.length * RH}" stroke-width="2"/>`;
  for (let c = 1; c < n; c++) body += `<line class="f-trait" x1="${ML + wEntete + c * wCase}" y1="${MT}" x2="${ML + wEntete + c * wCase}" y2="${MT + L.length * RH}" stroke-width="1.5"/>`;
  L.forEach((l, i) => {
    body += txt(ML + wEntete / 2, cy(i) + 5, l.entete, { size: 15, anchor: 'middle', weight: 'bold' });
    l.valeurs.forEach((c, k) => {
      const t = caseTexte(c);
      const inconnue = valeurCase(c) === null;
      const gras = inconnue || (spec.doubleEntree && i === 0) || (spec.misesEnEvidence ?? []).some((m) => m.ligne === i && m.colonne === k);
      body += txt(cx(k), cy(i) + 6, t, { size: 16, anchor: 'middle', weight: gras ? 'bold' : 'normal', cls: inconnue ? 'f-acc-txt' : '' });
    });
  });
  // flèches au-dessus (colonnes)
  fc.forEach((f, i) => {
    const lv = niveauDe.get(i)!;
    const x1 = cx(f.de);
    const x2 = cx(f.vers);
    const yb = MT - 4;
    const h = 18 + lv * LV;
    body += `<path class="f-trait f-acc" stroke-width="2.2" d="M${r(x1)},${r(yb)} C${r(x1)},${r(yb - h)} ${r(x2)},${r(yb - h)} ${r(x2)},${r(yb - 4)}"/>`;
    body += arrowHead(x2, yb, Math.PI / 2, 9, 'f-fill-acc');
    body += txt((x1 + x2) / 2, yb - 0.75 * h - 6, texteFleche(f), { size: 15, anchor: 'middle', weight: 'bold', cls: 'f-acc-txt f-halo' });
  });
  // flèches à droite (lignes)
  fl.forEach((f, i) => {
    const lv = lvL[i]!;
    const xr = ML + widthTable + 4;
    const y1 = cy(f.de);
    const y2 = cy(f.vers);
    const h = 18 + lv * 12;
    body += `<path class="f-trait f-acc" stroke-width="2.2" d="M${r(xr)},${r(y1)} C${r(xr + h)},${r(y1)} ${r(xr + h)},${r(y2)} ${r(xr + 4)},${r(y2)}"/>`;
    body += arrowHead(xr, y2, Math.PI, 9, 'f-fill-acc');
    body += txt(xr + 0.75 * h + 6, (y1 + y2) / 2 + 5, texteFleche(f), { size: 15, anchor: 'start', weight: 'bold', cls: 'f-acc-txt' });
  });
  return svgWrap({ w: W, h: H, alt: spec.alt, titre: spec.titre ?? (spec.proportionnel ? 'Tableau de proportionnalité' : 'Tableau de valeurs'), type: 'tableau', body, maxWidth: Math.round(W * 1.6) });
}
