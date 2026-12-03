import type { DroiteGradueeSpec } from './types';
import { fraction, frNum, r, svgWrap, txt, arrowHead } from './util';

type PointSpec = DroiteGradueeSpec['points'][number];

/** Abscisse d'un point : fraction `num/den` ou décimal `valeur` (NaN si la forme est incohérente). */
export function pointValue(p: PointSpec): number {
  const aFrac = p.num !== undefined;
  const aDec = p.valeur !== undefined;
  if (aFrac === aDec) return NaN;
  if (aDec) return p.valeur!;
  return p.num! / (p.den ?? 1);
}

const MAX_GRADUATIONS = 40;
/** Avec des libellés espacés (`libellesTous` > 1), on tolère plus de graduations (tant qu'elles restent distinctes). */
const MAX_GRADUATIONS_ESPACEES = 60;

const surGraduation = (v: number, sub: number) => Math.abs(v * sub - Math.round(v * sub)) <= 1e-9;

export function validateDroiteGraduee(spec: DroiteGradueeSpec): string[] {
  const e: string[] = [];
  const debut = spec.debut ?? 0;
  if (!Number.isInteger(spec.fin)) e.push('« fin » doit être un entier.');
  else if (!(spec.fin > debut)) e.push(debut === 0 ? '« fin » doit être un entier ≥ 1.' : '« fin » doit être strictement supérieure à « debut ».');
  if (!Number.isInteger(spec.subdivisions) || spec.subdivisions < 1) e.push('« subdivisions » doit être un entier ≥ 1.');
  if (spec.libellesTous !== undefined && (!Number.isInteger(spec.libellesTous) || spec.libellesTous < 1)) e.push('« libellesTous » doit être un entier ≥ 1.');
  const ok = Number.isInteger(spec.fin) && Number.isInteger(spec.subdivisions) && spec.fin > debut && spec.subdivisions >= 1;
  const maxGrad = (spec.libellesTous ?? 1) > 1 ? MAX_GRADUATIONS_ESPACEES : MAX_GRADUATIONS;
  if (ok && (spec.fin - debut) * spec.subdivisions > maxGrad)
    e.push(`Trop de graduations pour rester lisible (max. ${maxGrad}${maxGrad === MAX_GRADUATIONS ? ' ; jusqu\'à ' + MAX_GRADUATIONS_ESPACEES + ' avec « libellesTous » > 1' : ''}).`);
  const L = spec.loupe;
  if (L) {
    if (!ok) e.push('Loupe : axe principal invalide.');
    else if (!(L.a > L.de) || L.de < debut - 1e-9 || L.a > spec.fin + 1e-9) e.push('Loupe : « de » < « a » dans les bornes de l\'axe.');
    else if (!surGraduation(L.de, spec.subdivisions) || !surGraduation(L.a, spec.subdivisions)) e.push('Loupe : « de » et « a » doivent être deux graduations de l\'axe principal.');
    if (L.subdivisions < 2 || L.subdivisions > 20) e.push('Loupe : « subdivisions » entre 2 et 20.');
    if (L.libellesTous !== undefined && L.libellesTous < 1) e.push('Loupe : « libellesTous » doit être ≥ 1.');
  }
  (spec.deplacements ?? []).forEach((d, i) => {
    const ou = `Déplacement ${i + 1} (${frNum(d.de)} → ${frNum(d.a)})`;
    if (!ok) return;
    if (d.de === d.a) e.push(`${ou} : départ et arrivée identiques.`);
    for (const v of [d.de, d.a]) {
      if (v < debut - 1e-9 || v > spec.fin + 1e-9) e.push(`${ou} : ${frNum(v)} hors de l'intervalle [${frNum(debut)} ; ${frNum(spec.fin)}].`);
      else if (!surGraduation(v, spec.subdivisions)) e.push(`${ou} : ${frNum(v)} ne tombe pas sur une graduation.`);
    }
  });
  const noms = new Set<string>();
  for (const p of spec.points) {
    if (noms.has(p.nom)) e.push(`Nom de point « ${p.nom} » en double.`);
    noms.add(p.nom);
    if ((p.num !== undefined) === (p.valeur !== undefined)) {
      e.push(`Point ${p.nom} : donner soit une fraction (num, den), soit un décimal (valeur).`);
      continue;
    }
    if (p.num !== undefined) {
      const den = p.den ?? 1;
      if (!Number.isInteger(p.num) || !Number.isInteger(den) || den < 1) {
        e.push(`Point ${p.nom} : fraction ${p.num}/${den} invalide (entiers, dénominateur ≥ 1).`);
        continue;
      }
      if (p.num < 0 && debut >= 0) {
        e.push(`Point ${p.nom} : fraction négative sur une droite qui commence à ${debut} (utiliser « debut » négatif).`);
        continue;
      }
    }
    const v = pointValue(p);
    if (!Number.isFinite(v)) {
      e.push(`Point ${p.nom} : valeur invalide.`);
      continue;
    }
    if (ok && p.sur !== 'loupe' && (v < debut - 1e-9 || v > spec.fin + 1e-9)) e.push(`Point ${p.nom} (${frNum(v)}) hors de l'intervalle [${frNum(debut)} ; ${frNum(spec.fin)}].`);
    if (p.sur === 'loupe') {
      if (!L) e.push(`Point ${p.nom} : « sur: loupe » sans « loupe ».`);
      else if (v < L.de - 1e-9 || v > L.a + 1e-9) e.push(`Point ${p.nom} (${frNum(v)}) hors de la loupe [${frNum(L.de)} ; ${frNum(L.a)}].`);
      else if (L.subdivisions >= 2 && Math.abs(((v - L.de) / (L.a - L.de)) * L.subdivisions - Math.round(((v - L.de) / (L.a - L.de)) * L.subdivisions)) > 1e-6) e.push(`Point ${p.nom} (${frNum(v)}) ne tombe pas sur une graduation de la loupe.`);
      continue;
    }
    if (ok) {
      const k = v * spec.subdivisions;
      if (Math.abs(k - Math.round(k)) > 1e-9) e.push(`Point ${p.nom} (${frNum(v)}) ne tombe pas sur une graduation (unité partagée en ${spec.subdivisions}).`);
    }
  }
  return e;
}

/** Valeur décimale arrondie pour l'affichage (évite 0,30000000000000004). */
const fmt = (v: number) => frNum(Math.round(v * 1e6) / 1e6);

/** Niveaux (hauteurs) des flèches de déplacement : les plus courtes en bas, pas de chevauchement. */
function niveauxDeplacements(d: NonNullable<DroiteGradueeSpec['deplacements']>): number[] {
  const ordre = d.map((f, i) => ({ f, i })).sort((u, v) => Math.abs(u.f.a - u.f.de) - Math.abs(v.f.a - v.f.de));
  const poses: { lo: number; hi: number; lv: number }[] = [];
  const out: number[] = [];
  for (const { f, i } of ordre) {
    const [lo, hi] = [Math.min(f.de, f.a), Math.max(f.de, f.a)];
    let lv = 0;
    while (poses.some((x) => x.lv === lv && x.lo <= hi + 1e-9 && lo <= x.hi + 1e-9)) lv++;
    poses.push({ lo, hi, lv });
    out[i] = lv;
  }
  return out;
}

/** Étiquette par défaut d'un déplacement : « + 9 », « − 4 » (nombres relatifs). */
export function etiquetteDeplacement(de: number, a: number): string {
  const d = Math.round((a - de) * 1e6) / 1e6;
  return `${d >= 0 ? '+' : '−'} ${frNum(Math.abs(d))}`;
}

export function renderDroiteGraduee(spec: DroiteGradueeSpec): string {
  const debut = spec.debut ?? 0;
  const W = 320;
  const x0 = 28;
  const unit = 252 / (spec.fin - debut);
  const X = (v: number) => x0 + (v - debut) * unit;
  const depl = spec.deplacements ?? [];
  const niv = niveauxDeplacements(depl);
  const nbNiv = depl.length ? Math.max(...niv) + 1 : 0;
  const hMax = nbNiv ? 22 + (nbNiv - 1) * 40 : 0;
  // y : ordonnée de l'axe ; au-dessus, la place des flèches de déplacement (au-dessus des noms de points)
  const y = nbNiv ? Math.max(66, Math.ceil(48 + 0.75 * (hMax + 28) + 34)) : 66;
  const sub = spec.subdivisions;
  const n = (spec.fin - debut) * sub;
  const tous = spec.libellesTous ?? sub;
  let body = '';
  // axe + flèche
  const xEnd = X(spec.fin) + 26;
  body += `<line class="f-trait" x1="${r(x0 - 6)}" y1="${y}" x2="${r(xEnd)}" y2="${y}" stroke-width="2"/>`;
  body += arrowHead(xEnd + 4, y, 0, 11, 'f-fill');
  // graduations
  for (let k = 0; k <= n; k++) {
    const v = debut + k / sub;
    const principal = k % sub === 0;
    const h = principal ? 10 : 5.5;
    body += `<line class="f-trait" x1="${r(X(v))}" y1="${y - h}" x2="${r(X(v))}" y2="${y + h}" stroke-width="${principal ? 2 : 1.4}"/>`;
    if (k % tous === 0) body += txt(X(v), y + 29, fmt(v), { size: tous === sub ? 15 : 13, anchor: 'middle' });
  }
  // flèches de déplacement
  depl.forEach((d, i) => {
    const x1 = X(d.de);
    const x2 = X(d.a);
    const dir = x2 >= x1 ? 1 : -1;
    // l'arc s'arrête au-dessus du nom d'un point situé à la même abscisse, sinon près de l'axe
    const bout = (v: number) => (spec.points.some((p) => p.sur !== 'loupe' && Math.abs(pointValue(p) - v) < 1e-9) ? y - 42 : y - 14);
    const [ya, yb] = [bout(d.de), bout(d.a)];
    const h = 22 + niv[i]! * 40 + (y - 14 - Math.min(ya, yb));
    body += `<path class="f-trait f-acc" stroke-width="2.4" d="M${r(x1)},${r(ya)} C${r(x1)},${r(ya - h)} ${r(x2)},${r(yb - h)} ${r(x2)},${r(yb - 4)}"/>`;
    body += arrowHead(x2, yb, Math.PI / 2, 10, 'f-fill-acc');
    void dir;
    body += txt((x1 + x2) / 2, Math.min(ya, yb) - 0.75 * h - 6, d.etiquette ?? etiquetteDeplacement(d.de, d.a), { size: 16, anchor: 'middle', weight: 'bold', cls: 'f-acc-txt f-halo' });
  });
  // points : croix, lettre au-dessus, valeur en dessous
  const croix = (xx: number, yy: number, p: PointSpec, v: number, yVal: number) => {
    const d = 6;
    let b = `<path class="f-trait f-acc" d="M${r(xx - d)},${yy - d} L${r(xx + d)},${yy + d} M${r(xx - d)},${yy + d} L${r(xx + d)},${yy - d}" stroke-width="3"/>`;
    b += txt(xx, yy - 22, p.nom, { size: 18, anchor: 'middle', weight: 'bold', cls: depl.length ? 'f-acc-txt f-halo' : 'f-acc-txt' });
    const den = p.den ?? 1;
    if (p.etiquette) b += txt(xx, yVal + 8, p.etiquette, { size: 15, anchor: 'middle', cls: 'f-acc-txt' });
    else if (p.num !== undefined && den !== 1) b += fraction(xx, yVal, p.num, den, 15, 'f-acc-txt');
    else b += txt(xx, yVal + 8, fmt(v), { size: 15, anchor: 'middle', cls: 'f-acc-txt' });
    b += `<line class="f-trait f-acc" x1="${r(xx)}" y1="${yy + 36}" x2="${r(xx)}" y2="${yy + 44}" stroke-width="1.5" stroke-dasharray="2 3"/>`;
    return b;
  };
  for (const p of spec.points) if (p.sur !== 'loupe') body += croix(X(pointValue(p)), y, p, pointValue(p), y + 58);
  let H = y + 84;
  // loupe : portion agrandie, reliée à l'axe par deux traits en pointillés
  const L = spec.loupe;
  if (L) {
    const yL = y + 170;
    const XL = (v: number) => x0 + ((v - L.de) / (L.a - L.de)) * 252;
    body += `<line class="f-trait" x1="${r(X(L.de))}" y1="${y + 12}" x2="${r(XL(L.de))}" y2="${yL - 12}" stroke-width="1.4" stroke-dasharray="4 4"/>`;
    body += `<line class="f-trait" x1="${r(X(L.a))}" y1="${y + 12}" x2="${r(XL(L.a))}" y2="${yL - 12}" stroke-width="1.4" stroke-dasharray="4 4"/>`;
    body += `<rect class="f-trait f-acc" fill="none" x="${r(X(L.de))}" y="${y - 12}" width="${r(X(L.a) - X(L.de))}" height="24" rx="3" stroke-width="1.8"/>`;
    body += `<line class="f-trait" x1="${r(x0 - 6)}" y1="${yL}" x2="${r(x0 + 252 + 6)}" y2="${yL}" stroke-width="2"/>`;
    const tl = L.libellesTous ?? (L.subdivisions > 5 ? 5 : 1);
    for (let k = 0; k <= L.subdivisions; k++) {
      const v = L.de + ((L.a - L.de) * k) / L.subdivisions;
      const ext = k === 0 || k === L.subdivisions;
      body += `<line class="f-trait" x1="${r(XL(v))}" y1="${yL - (ext ? 10 : 5.5)}" x2="${r(XL(v))}" y2="${yL + (ext ? 10 : 5.5)}" stroke-width="${ext ? 2 : 1.4}"/>`;
      if (k % tl === 0 || ext) body += txt(XL(v), yL + 29, fmt(v), { size: 13, anchor: 'middle' });
    }
    for (const p of spec.points) if (p.sur === 'loupe') body += croix(XL(pointValue(p)), yL, p, pointValue(p), yL + 58);
    H = yL + (spec.points.some((p) => p.sur === 'loupe') ? 84 : 44);
  }
  return svgWrap({
    w: W,
    h: L || nbNiv ? H : 150,
    alt: spec.alt,
    titre: spec.titre ?? (debut === 0 ? 'Demi-droite graduée' : 'Droite graduée'),
    type: 'droite-graduee',
    body,
    maxWidth: 460,
  });
}
