/** Diagrammes (type `diagramme`) : barres, circulaire, histogramme. */
import type { DiagrammeBarresSpec, DiagrammeCirculaireSpec, DiagrammeHistogrammeSpec, DiagrammeSpec } from './types';
import { frNum, frNumRond, hachurePattern, r, svgWrap, textWidth, txt } from './util';

/** Pas « agréable » (1, 2, 5 × 10^k) donnant au plus `cible` graduations jusqu'à `max`. */
export function pasAgreable(max: number, cible = 6): number {
  if (!(max > 0)) return 1;
  const brut = max / cible;
  const p = 10 ** Math.floor(Math.log10(brut));
  for (const m of [1, 2, 5, 10]) if (m * p >= brut - 1e-12) return m * p;
  return 10 * p;
}

type Axe = { max?: number; pas?: number } | undefined;

function validateAxe(axe: Axe, maxVal: number, e: string[]): void {
  if (!axe) return;
  if (axe.pas !== undefined && !(axe.pas > 0)) e.push('« axeVertical.pas » doit être > 0.');
  if (axe.max !== undefined && axe.max < maxVal) e.push(`« axeVertical.max » (${axe.max}) est inférieur à la plus grande valeur (${maxVal}).`);
  const max = axe.max ?? maxVal;
  const pas = axe.pas ?? pasAgreable(max);
  if (pas > 0 && max / pas > 20) e.push('Trop de graduations sur l\'axe vertical (max. 20) : augmenter « pas ».');
}

export function validateDiagramme(spec: DiagrammeSpec): string[] {
  const e: string[] = [];
  if (spec.variante === 'barres') {
    if (spec.categories.length < 1 || spec.categories.length > 12) e.push('Un diagramme en barres a entre 1 et 12 catégories.');
    const noms = new Set<string>();
    for (const c of spec.categories) {
      if (noms.has(c.nom)) e.push(`Catégorie « ${c.nom} » en double.`);
      noms.add(c.nom);
      if (!(Number.isFinite(c.valeur) && c.valeur >= 0)) e.push(`Catégorie « ${c.nom} » : la valeur doit être un nombre ≥ 0.`);
    }
    validateAxe(spec.axeVertical, Math.max(0, ...spec.categories.map((c) => c.valeur)), e);
  } else if (spec.variante === 'histogramme') {
    const cl = spec.classes;
    if (cl.length < 2 || cl.length > 12) e.push('Un histogramme a entre 2 et 12 classes.');
    cl.forEach((c, i) => {
      if (!(c.de < c.a)) e.push(`Classe [${frNum(c.de)} ; ${frNum(c.a)}[ : le début doit précéder la fin.`);
      if (!(Number.isFinite(c.valeur) && c.valeur >= 0)) e.push(`Classe [${frNum(c.de)} ; ${frNum(c.a)}[ : l'effectif doit être un nombre ≥ 0.`);
      if (i > 0 && Math.abs(c.de - cl[i - 1]!.a) > 1e-9) e.push(`Classes non contiguës : [${frNum(cl[i - 1]!.de)} ; ${frNum(cl[i - 1]!.a)}[ puis [${frNum(c.de)} ; ${frNum(c.a)}[.`);
      if (i > 0 && Math.abs(c.a - c.de - (cl[0]!.a - cl[0]!.de)) > 1e-9) e.push('Les classes d\'un histogramme doivent avoir la même amplitude.');
    });
    validateAxe(spec.axeVertical, Math.max(0, ...cl.map((c) => c.valeur)), e);
  } else {
    const s = spec.secteurs;
    if (s.length < 2 || s.length > 8) e.push('Un diagramme circulaire a entre 2 et 8 secteurs.');
    const genres = s.map((x) => [x.valeur, x.pourcentage, x.angle].filter((v) => v !== undefined).length);
    if (genres.some((g) => g !== 1)) {
      e.push('Chaque secteur donne exactement une mesure : « valeur », « pourcentage » ou « angle ».');
      return e;
    }
    const kind = (x: (typeof s)[number]) => (x.valeur !== undefined ? 'valeur' : x.pourcentage !== undefined ? 'pourcentage' : 'angle');
    if (new Set(s.map(kind)).size > 1) {
      e.push('Tous les secteurs doivent donner la même sorte de mesure (valeur, pourcentage ou angle).');
      return e;
    }
    const noms = new Set<string>();
    for (const x of s) {
      if (noms.has(x.nom)) e.push(`Secteur « ${x.nom} » en double.`);
      noms.add(x.nom);
      const v = x.valeur ?? x.pourcentage ?? x.angle!;
      if (!(Number.isFinite(v) && v >= 0)) e.push(`Secteur « ${x.nom} » : la mesure doit être un nombre ≥ 0.`);
    }
    const total = s.reduce((t, x) => t + (x.valeur ?? x.pourcentage ?? x.angle!), 0);
    const k = kind(s[0]!);
    if (!(total > 0)) e.push('La somme des mesures doit être > 0.');
    if (k === 'pourcentage' && Math.abs(total - 100) > 0.01) e.push(`La somme des pourcentages vaut ${frNumRond(total)} au lieu de 100.`);
    if (k === 'angle' && Math.abs(total - 360) > 0.1) e.push(`La somme des angles vaut ${frNumRond(total)}° au lieu de 360°.`);
    if (spec.afficher === 'valeur' && k !== 'valeur') e.push('« afficher: valeur » demande des secteurs donnés par « valeur ».');
  }
  return e;
}

/** Mesures calculées de chaque secteur (pourcentage, angle, valeur éventuelle). */
export function mesuresSecteurs(spec: DiagrammeCirculaireSpec): { nom: string; pct: number; angle: number; valeur?: number }[] {
  const mes = spec.secteurs.map((x) => x.valeur ?? x.pourcentage ?? x.angle!);
  const total = mes.reduce((a, b) => a + b, 0);
  return spec.secteurs.map((x, i) => ({ nom: x.nom, pct: (mes[i]! / total) * 100, angle: (mes[i]! / total) * 360, valeur: x.valeur }));
}

// ------------------------------------------------------------------------------------------------ rendu

const SIZE = 14;
function wrapLabel(s: string, maxPx: number, size: number): string[] {
  if (textWidth(s, size) <= maxPx) return [s];
  const mots = s.split(' ');
  const lignes: string[] = [];
  let cur = '';
  for (const m of mots) {
    if (cur && textWidth(`${cur} ${m}`, size) > maxPx) {
      lignes.push(cur);
      cur = m;
    } else cur = cur ? `${cur} ${m}` : m;
  }
  if (cur) lignes.push(cur);
  return lignes;
}

function axesRect(opts: {
  W: number;
  ML: number;
  MT: number;
  pw: number;
  ph: number;
  yMax: number;
  pas: number;
  titreV?: string;
  titreH?: string;
}): { body: string; Y: (v: number) => number } {
  const { ML, MT, pw, ph, yMax, pas } = opts;
  const Y = (v: number) => MT + ph - (v / yMax) * ph;
  let body = '';
  for (let v = 0; v <= yMax + 1e-9; v += pas) {
    const vv = Math.round(v / pas) * pas;
    body += `<line class="f-grille" x1="${ML}" y1="${r(Y(vv))}" x2="${ML + pw}" y2="${r(Y(vv))}"/>`;
    body += `<line class="f-trait" x1="${ML - 4}" y1="${r(Y(vv))}" x2="${ML}" y2="${r(Y(vv))}" stroke-width="1.4"/>`;
    body += txt(ML - 8, Y(vv) + 5, frNumRond(vv), { size: 13, anchor: 'end' });
  }
  body += `<line class="f-trait" x1="${ML}" y1="${MT - 6}" x2="${ML}" y2="${MT + ph}" stroke-width="1.8"/>`;
  body += `<line class="f-trait" x1="${ML}" y1="${MT + ph}" x2="${ML + pw + 6}" y2="${MT + ph}" stroke-width="1.8"/>`;
  if (opts.titreV) body += txt(ML, MT - 26, opts.titreV, { size: 13, anchor: 'start', italic: true });
  return { body, Y };
}

function renderBarres(spec: DiagrammeBarresSpec | DiagrammeHistogrammeSpec): string {
  const histo = spec.variante === 'histogramme';
  const vals = histo ? spec.classes.map((c) => c.valeur) : spec.categories.map((c) => c.valeur);
  const n = vals.length;
  const maxVal = Math.max(0, ...vals);
  const pas = spec.axeVertical?.pas ?? pasAgreable(spec.axeVertical?.max ?? maxVal);
  const yMax = spec.axeVertical?.max ?? Math.max(pas, Math.ceil(maxVal / pas - 1e-9) * pas);
  const ML = 44;
  const MT = spec.axeVertical?.titre ? 46 : 24;
  const pw = Math.min(320, Math.max(220, n * 62));
  const ph = 170;
  const W = ML + pw + 22;
  const slot = pw / n;
  const pid = `dg-${spec.variante}-${n}-${Math.round(maxVal * 100)}`;
  let body = `<defs>${hachurePattern(pid, 45, 6, 2)}</defs>`;
  const ax = axesRect({ W, ML, MT, pw, ph, yMax, pas, titreV: spec.axeVertical?.titre });
  body += ax.body;
  const afficherV = spec.afficherValeurs !== false;
  let labH = 0;
  const etiquettes: string[] = [];
  const cl = histo ? spec.classes : [];
  const x0 = histo ? cl[0]!.de : 0;
  const x1 = histo ? cl[cl.length - 1]!.a : n;
  const X = (x: number) => ML + ((x - x0) / (x1 - x0)) * pw;
  for (let i = 0; i < n; i++) {
    const [xa, xb] = histo ? [X(cl[i]!.de), X(cl[i]!.a)] : [ML + i * slot + slot * 0.18, ML + (i + 1) * slot - slot * 0.18];
    const h = (vals[i]! / yMax) * ph;
    if (h > 0) {
      body += `<rect class="f-fill-acc" fill-opacity="0.32" x="${r(xa)}" y="${r(MT + ph - h)}" width="${r(xb - xa)}" height="${r(h)}"/>`;
      body += `<rect fill="url(#${pid})" class="f-hach" style="opacity:.5" x="${r(xa)}" y="${r(MT + ph - h)}" width="${r(xb - xa)}" height="${r(h)}"/>`;
      body += `<rect class="f-trait" x="${r(xa)}" y="${r(MT + ph - h)}" width="${r(xb - xa)}" height="${r(h)}" stroke-width="1.8"/>`;
    }
    if (afficherV) body += txt((xa + xb) / 2, MT + ph - h - 6, frNumRond(vals[i]!), { size: 13, anchor: 'middle', weight: 'bold', cls: 'f-halo' });
    if (!histo) {
      const lignes = wrapLabel(spec.categories[i]!.nom, slot - 10, 13);
      labH = Math.max(labH, lignes.length);
      lignes.forEach((l, k) => etiquettes.push(txt((xa + xb) / 2, MT + ph + 20 + k * 15, l, { size: 13, anchor: 'middle' })));
    }
  }
  if (histo) {
    const bornes = [cl[0]!.de, ...cl.map((c) => c.a)];
    bornes.forEach((b) => {
      body += `<line class="f-trait" x1="${r(X(b))}" y1="${MT + ph}" x2="${r(X(b))}" y2="${MT + ph + 5}" stroke-width="1.4"/>`;
      etiquettes.push(txt(X(b), MT + ph + 20, frNumRond(b), { size: 13, anchor: 'middle' }));
    });
    labH = 1;
  }
  body += etiquettes.join('');
  let H = MT + ph + 14 + labH * 16 + 8;
  if (spec.axeHorizontal?.titre) {
    body += txt(ML + pw / 2, H + 12, spec.axeHorizontal.titre, { size: 13, anchor: 'middle', italic: true });
    H += 22;
  }
  return svgWrap({
    w: W,
    h: H,
    alt: spec.alt,
    titre: spec.titre ?? (histo ? 'Histogramme' : 'Diagramme en barres'),
    type: 'diagramme',
    cls: `diagramme-${spec.variante}`,
    body,
    maxWidth: Math.round(W * 1.4),
  });
}

const FONDS = [0.05, 0.22, 0.1, 0.34, 0.16, 0.42, 0.07, 0.6];
const MOTIFS: (null | { angle: number; pas: number })[] = [null, { angle: 45, pas: 6 }, { angle: 135, pas: 6 }, { angle: 90, pas: 7 }, null, { angle: 0, pas: 7 }, { angle: 0, pas: 5 }, null];

function renderCirculaire(spec: DiagrammeCirculaireSpec): string {
  const mes = mesuresSecteurs(spec);
  const kind = spec.secteurs[0]!.valeur !== undefined ? 'valeur' : spec.secteurs[0]!.pourcentage !== undefined ? 'pourcentage' : 'angle';
  const afficher = spec.afficher ?? kind;
  const R = 82;
  const W = 320;
  const cx = W / 2;
  const cy = 36 + R;
  const pid = `dgc-${mes.length}-${Math.round(mes[0]!.angle)}`;
  let defs = '';
  MOTIFS.forEach((m, i) => {
    if (m) defs += hachurePattern(`${pid}-${i}`, m.angle, m.pas, 1.8);
    if (i === 4) defs += `<pattern id="${pid}-4" width="8" height="8" patternUnits="userSpaceOnUse"><circle class="f-fill" cx="4" cy="4" r="1.6"/></pattern>`;
  });
  let body = `<defs>${defs}</defs>`;
  const swatch = (i: number, x: number, y: number, w: number, h: number) =>
    `<rect class="f-fill-acc" fill-opacity="${FONDS[i]}" x="${x}" y="${y}" width="${w}" height="${h}"/>` +
    (MOTIFS[i] || i === 4 ? `<rect fill="url(#${pid}-${i})" class="f-hach" style="opacity:.6" x="${x}" y="${y}" width="${w}" height="${h}"/>` : '') +
    `<rect class="f-trait" x="${x}" y="${y}" width="${w}" height="${h}" stroke-width="1.4"/>`;
  let a0 = -Math.PI / 2;
  const labels: string[] = [];
  mes.forEach((m, i) => {
    const a1 = a0 + (m.angle * Math.PI) / 180;
    const full = m.angle > 359.99;
    const d = full
      ? `M${r(cx - R)},${r(cy)} A${R},${R} 0 1 1 ${r(cx + R)},${r(cy)} A${R},${R} 0 1 1 ${r(cx - R)},${r(cy)} Z`
      : `M${r(cx)},${r(cy)} L${r(cx + R * Math.cos(a0))},${r(cy + R * Math.sin(a0))} A${R},${R} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${r(cx + R * Math.cos(a1))},${r(cy + R * Math.sin(a1))} Z`;
    body += `<path class="f-fill-acc" fill-opacity="${FONDS[i]}" d="${d}"/>`;
    if (MOTIFS[i] || i === 4) body += `<path fill="url(#${pid}-${i})" class="f-hach" style="opacity:.6" d="${d}"/>`;
    body += `<path class="f-trait" d="${d}" stroke-width="1.8"/>`;
    if (afficher !== 'aucun' && m.angle > 0) {
      const am = (a0 + a1) / 2;
      const t = afficher === 'pourcentage' ? `${frNumRond(m.pct, 1)} %` : afficher === 'angle' ? `${frNumRond(m.angle, 1)}°` : `${frNumRond(m.valeur!, 2)}${spec.unite ? ' ' + spec.unite : ''}`;
      const w = textWidth(t, SIZE);
      const rr = R + 10 + (w / 2) * Math.abs(Math.cos(am)) + 8 * Math.abs(Math.sin(am));
      labels.push(txt(cx + rr * Math.cos(am), cy + rr * Math.sin(am) + 5, t, { size: SIZE, anchor: 'middle', weight: 'bold' }));
    }
    a0 = a1;
  });
  body += labels.join('');
  // légende avec motifs
  let y = cy + R + 58;
  const lx = 40;
  mes.forEach((m, i) => {
    body += swatch(i, lx, y - 12, 26, 16);
    body += txt(lx + 36, y + 1, m.nom, { size: 14 });
    y += 24;
  });
  return svgWrap({ w: W, h: y - 8, alt: spec.alt, titre: spec.titre ?? 'Diagramme circulaire', type: 'diagramme', cls: 'diagramme-circulaire', body, maxWidth: 420 });
}

export function renderDiagramme(spec: DiagrammeSpec): string {
  return spec.variante === 'circulaire' ? renderCirculaire(spec) : renderBarres(spec);
}
