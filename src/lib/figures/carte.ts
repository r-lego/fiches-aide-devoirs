/**
 * Carte (type `carte`) : fond de carte (monde, europe, france) + zones à motifs, lieux étiquetés, flux, textes, légende.
 * Fonctions pures, sans import Astro. Deux variantes (large / étroite), basculées en CSS comme les frises :
 *  - large : étiquettes de lieux écrites à côté des points ;
 *  - étroite (≈ 340 px) : lieux numérotés (pastilles), noms listés sous la carte dans la légende.
 * L'information n'est jamais portée par la couleur seule : zones à motifs (hachures, points, croisillons, aplats clair/foncé)
 * toujours reprises dans la légende ; lieux nommés ou numérotés ; flèches distinguées par leur tracé.
 */
import type { CarteSpec } from './types';
import { project, type Projection } from './projection';
import { arrowHead, hash, overlap, r, svgWrap, textWidth, txt, type Rect } from './util';
import mondeJson from './fonds/monde.json';
import europeJson from './fonds/europe.json';
import franceJson from './fonds/france.json';

export interface Fond {
  id: string;
  titre: string;
  projection: Projection;
  cadre: { x: number; y: number; w: number; h: number };
  zones: { id: string; nom: string; d: string; dn: string }[];
}

export const FONDS = { monde: mondeJson, europe: europeJson, france: franceJson } as unknown as Record<CarteSpec['fond'], Fond>;

type Pt = [number, number];
type Style = NonNullable<CarteSpec['zones']>[string];
type Symbole = NonNullable<NonNullable<CarteSpec['points']>[number]['symbole']>;
type StyleFleche = NonNullable<NonNullable<CarteSpec['fleches']>[number]['style']>;

const MAX_POINTS_ETIQUETES = 12;
const R_POINT = { petit: 3.5, moyen: 5, grand: 6.5 } as const;

/** Rectangle (pixels du fond) du cadre demandé, ou du fond entier. */
export function cadreEffectif(spec: CarteSpec): { x: number; y: number; w: number; h: number } {
  const fond = FONDS[spec.fond];
  if (!spec.cadre) return fond.cadre;
  const { sud, nord, ouest, est } = spec.cadre;
  const pts: Pt[] = [];
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;
    pts.push(project(fond.projection, sud + (nord - sud) * t, ouest), project(fond.projection, sud + (nord - sud) * t, est));
    pts.push(project(fond.projection, sud, ouest + (est - ouest) * t), project(fond.projection, nord, ouest + (est - ouest) * t));
  }
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

const dansCadre = (c: { x: number; y: number; w: number; h: number }, p: Pt, tol = 0): boolean => p[0] >= c.x - tol && p[0] <= c.x + c.w + tol && p[1] >= c.y - tol && p[1] <= c.y + c.h + tol;

/** Position d'un lieu référencé (nom de point ou [lat, lon]) en pixels du fond, ou undefined. */
function lieu(spec: CarteSpec, fond: Fond, l: string | [number, number]): Pt | undefined {
  if (typeof l !== 'string') return project(fond.projection, l[0], l[1]);
  const p = spec.points?.find((q) => q.nom === l);
  return p ? project(fond.projection, p.lat, p.lon) : undefined;
}

export function validateCarte(spec: CarteSpec): string[] {
  const e: string[] = [];
  const fond = FONDS[spec.fond];
  if (spec.cadre) {
    const { sud, nord, ouest, est } = spec.cadre;
    if (!(sud < nord) || !(ouest < est)) e.push('cadre : il faut sud < nord et ouest < est.');
    else {
      const c = cadreEffectif(spec);
      const f = fond.cadre;
      if (c.x < f.x - 1 || c.y < f.y - 1 || c.x + c.w > f.x + f.w + 1 || c.y + c.h > f.y + f.h + 1) e.push(`cadre : déborde du fond « ${spec.fond} » (zoomer à l'intérieur du fond).`);
      if (c.w < 40 || c.h < 40) e.push('cadre : trop petit.');
    }
  }
  const cad = cadreEffectif(spec);
  const ids = new Set(fond.zones.map((z) => z.id));
  const stylesUtilises = new Set<Style>();
  for (const [id, style] of Object.entries(spec.zones ?? {})) {
    if (!ids.has(id)) e.push(`zones : « ${id} » n'existe pas dans le fond « ${spec.fond} » (voir « pnpm content:figures --zones ${spec.fond} »).`);
    stylesUtilises.add(style);
  }

  const points = spec.points ?? [];
  const noms = new Set<string>();
  points.forEach((p) => {
    if (noms.has(p.nom)) e.push(`points : nom « ${p.nom} » en double.`);
    noms.add(p.nom);
    if (p.lat < -90 || p.lat > 90 || p.lon < -180 || p.lon > 180) e.push(`point « ${p.nom} » : latitude/longitude hors limites.`);
    else if (!dansCadre(cad, project(fond.projection, p.lat, p.lon))) e.push(`point « ${p.nom} » : hors du cadre de la carte (lat ${p.lat}, lon ${p.lon}).`);
  });
  if (points.length > 25) e.push(`Trop de points (${points.length}, max. 25).`);
  const etiquetes = points.filter((p) => !p.sansEtiquette).length;
  if (etiquetes > MAX_POINTS_ETIQUETES) e.push(`Trop de points étiquetés (${etiquetes}, max. ${MAX_POINTS_ETIQUETES}) : la carte deviendrait illisible.`);

  const fleches = spec.fleches ?? [];
  if (fleches.length > 8) e.push(`Trop de flèches (${fleches.length}, max. 8).`);
  fleches.forEach((f, i) => {
    for (const [k, l] of [['de', f.de], ['vers', f.vers]] as const) {
      if (typeof l === 'string' && !noms.has(l)) e.push(`flèche ${i + 1} : « ${k} » référence le point « ${l} », qui n'existe pas.`);
      else {
        const p = lieu(spec, fond, l);
        if (p && !dansCadre(cad, p)) e.push(`flèche ${i + 1} : « ${k} » est hors du cadre de la carte.`);
      }
    }
    (f.via ?? []).forEach((v, j) => {
      if (!dansCadre(cad, project(fond.projection, v[0], v[1]))) e.push(`flèche ${i + 1} : étape ${j + 1} hors du cadre de la carte.`);
    });
    if (f.epaisseur !== undefined && (f.epaisseur < 1 || f.epaisseur > 6)) e.push(`flèche ${i + 1} : épaisseur entre 1 et 6.`);
    if (f.courbure !== undefined && (f.courbure < -1 || f.courbure > 1)) e.push(`flèche ${i + 1} : courbure entre −1 et 1.`);
  });

  const textes = spec.textes ?? [];
  if (textes.length > 8) e.push(`Trop de textes libres (${textes.length}, max. 8).`);
  textes.forEach((t) => {
    if (!dansCadre(cad, project(fond.projection, t.lat, t.lon))) e.push(`texte « ${t.texte} » : hors du cadre de la carte.`);
  });

  // Légende : chaque style utilisé y figure, aucune entrée inutile, une seule nature par entrée.
  const entrees = spec.legendeCarte?.entrees ?? [];
  const symboles = new Set<Symbole>(points.map((p) => p.symbole ?? 'rond'));
  const stylesFleche = new Set<StyleFleche>(fleches.map((f) => f.style ?? 'plein'));
  const legStyles = new Set<string>();
  const legSymboles = new Set<string>();
  const legFleches = new Set<string>();
  entrees.forEach((en, i) => {
    const n = [en.style, en.symbole, en.fleche].filter((v) => v !== undefined).length;
    if (n !== 1) e.push(`legendeCarte : l'entrée ${i + 1} doit donner exactement un de « style », « symbole » ou « fleche ».`);
    if (en.style) {
      if (!stylesUtilises.has(en.style)) e.push(`legendeCarte : le style « ${en.style} » n'est utilisé par aucune zone.`);
      else if (legStyles.has(en.style)) e.push(`legendeCarte : le style « ${en.style} » est décrit deux fois.`);
      legStyles.add(en.style);
    }
    if (en.symbole) {
      if (!symboles.has(en.symbole)) e.push(`legendeCarte : le symbole « ${en.symbole} » n'est utilisé par aucun point.`);
      legSymboles.add(en.symbole);
    }
    if (en.fleche) {
      if (!stylesFleche.has(en.fleche)) e.push(`legendeCarte : le style de flèche « ${en.fleche} » n'est utilisé par aucune flèche.`);
      legFleches.add(en.fleche);
    }
  });
  for (const s of stylesUtilises) if (!legStyles.has(s)) e.push(`legendeCarte : le style de zone « ${s} » est utilisé mais absent de la légende.`);
  if (symboles.size > 1) for (const s of symboles) if (!legSymboles.has(s)) e.push(`legendeCarte : le symbole « ${s} » est utilisé mais absent de la légende (obligatoire dès qu'il y a plusieurs symboles).`);
  for (const s of stylesFleche) if (fleches.length && !legFleches.has(s)) e.push(`legendeCarte : le style de flèche « ${s} » est utilisé mais absent de la légende.`);
  return e;
}

/* ---------- Rendu ---------- */

const W_ETROIT = 340;

/** Largeur de la variante large : carte pas plus haute qu'environ 520 px. */
function largeurLarge(c: { w: number; h: number }): number {
  return Math.round(Math.max(440, Math.min(780, (520 * c.w) / c.h)));
}

function coupe(texte: string, size: number, max: number): string[] {
  const mots = texte.split(/\s+/);
  const lignes: string[] = [];
  let cur = '';
  for (const m of mots) {
    const essai = cur ? `${cur} ${m}` : m;
    if (cur && textWidth(essai, size) > max) {
      lignes.push(cur);
      cur = m;
    } else cur = essai;
  }
  if (cur) lignes.push(cur);
  return lignes;
}

function marqueur(sym: Symbole, x: number, y: number, rad: number): string {
  const c = 'class="c-pt"';
  switch (sym) {
    case 'carre':
      return `<rect ${c} x="${r(x - rad * 0.9)}" y="${r(y - rad * 0.9)}" width="${r(rad * 1.8)}" height="${r(rad * 1.8)}"/>`;
    case 'triangle': {
      const q = rad * 1.25;
      return `<polygon ${c} points="${r(x)},${r(y - q)} ${r(x + q)},${r(y + q * 0.8)} ${r(x - q)},${r(y + q * 0.8)}"/>`;
    }
    case 'losange': {
      const q = rad * 1.3;
      return `<polygon ${c} points="${r(x)},${r(y - q)} ${r(x + q)},${r(y)} ${r(x)},${r(y + q)} ${r(x - q)},${r(y)}"/>`;
    }
    case 'etoile': {
      const [R, ri] = [rad * 1.55, rad * 0.65];
      const pts = Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rr = i % 2 === 0 ? R : ri;
        return `${r(x + rr * Math.cos(a))},${r(y + rr * Math.sin(a))}`;
      });
      return `<polygon ${c} points="${pts.join(' ')}"/>`;
    }
    default:
      return `<circle ${c} cx="${r(x)}" cy="${r(y)}" r="${r(rad)}"/>`;
  }
}

const rayonMarqueur = (sym: Symbole, rad: number): number => (sym === 'etoile' ? rad * 1.55 : sym === 'losange' || sym === 'triangle' ? rad * 1.3 : rad);

interface Variante {
  svg: string;
  avertissements: string[];
}

/** Courbe lissée (Catmull-Rom) à travers les points, ou quadratique si deux points seulement. Renvoie le chemin, des échantillons et la direction finale. */
function courbe(pts: Pt[], courbure: number): { d: string; echantillons: Pt[]; fin: Pt; dir: Pt } {
  const ech: Pt[] = [];
  let d = `M${r(pts[0]![0])} ${r(pts[0]![1])}`;
  if (pts.length === 2) {
    const [a, b] = [pts[0]!, pts[1]!];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const c: Pt = [(a[0] + b[0]) / 2 + (-(b[1] - a[1]) / len) * len * courbure, (a[1] + b[1]) / 2 + ((b[0] - a[0]) / len) * len * courbure];
    d += `Q${r(c[0])} ${r(c[1])} ${r(b[0])} ${r(b[1])}`;
    for (let t = 0; t <= 1.001; t += 0.05) ech.push([(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]]);
    const dx = b[0] - c[0];
    const dy = b[1] - c[1];
    const l = Math.hypot(dx, dy) || 1;
    return { d, echantillons: ech, fin: b, dir: [dx / l, dy / l] };
  }
  let dir: Pt = [1, 0];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]!;
    const [p1, p2] = [pts[i]!, pts[i + 1]!];
    const p3 = pts[i + 2] ?? p2;
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${r(c1[0])} ${r(c1[1])} ${r(c2[0])} ${r(c2[1])} ${r(p2[0])} ${r(p2[1])}`;
    for (let t = 0; t <= 1.001; t += 0.1) {
      const u = 1 - t;
      ech.push([u ** 3 * p1[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t ** 3 * p2[0], u ** 3 * p1[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t ** 3 * p2[1]]);
    }
    const dx = p2[0] - c2[0];
    const dy = p2[1] - c2[1];
    const l = Math.hypot(dx, dy) || 1;
    dir = [dx / l, dy / l];
  }
  return { d, echantillons: ech, fin: pts[pts.length - 1]!, dir };
}

type Cote = 'e' | 'o' | 'n' | 's' | 'ne' | 'no' | 'se' | 'so';
const ORDRE: Cote[] = ['e', 'o', 'ne', 'se', 'no', 'so', 'n', 's'];

function renderVariante(spec: CarteSpec, W: number, etroit: boolean): Variante {
  const fond = FONDS[spec.fond];
  const cad = cadreEffectif(spec);
  const s = W / cad.w;
  const H = Math.round(cad.h * s);
  const avert: string[] = [];
  const FS = etroit ? 12 : 13;
  const uid = `c${hash(spec.alt + spec.fond)}${etroit ? 'e' : 'l'}`;
  const px = (lat: number, lon: number): Pt => {
    const [x, y] = project(fond.projection, lat, lon);
    return [(x - cad.x) * s, (y - cad.y) * s];
  };

  /* Motifs : définis dans l'espace utilisateur du groupe mis à l'échelle ; patternTransform ramène la maille à des pixels d'écran. */
  const besoin = new Set<Style>([...Object.values(spec.zones ?? {}), ...(spec.legendeCarte?.entrees ?? []).flatMap((en) => (en.style ? [en.style] : []))]);
  const patId = (st: Style) => `${uid}-${st}`;
  let defs = '';
  const pat = (st: Style, taille: number, contenu: string) =>
    `<pattern id="${patId(st)}" width="${taille}" height="${taille}" patternUnits="userSpaceOnUse" patternTransform="scale(${r(1 / s)})"><rect width="${taille}" height="${taille}" class="f-surf"/>${contenu}</pattern>`;
  const defsLegende = (st: Style) =>
    // même motif, mais pour des rectangles dessinés hors du groupe mis à l'échelle (pas de transformation)
    st === 'hachures'
      ? `<pattern id="${patId(st)}-l" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" class="f-surf"/><path class="f-trait" stroke-width="1.5" d="M-1 1L1 -1M0 6L6 0M5 7L7 5"/></pattern>`
      : st === 'croise'
        ? `<pattern id="${patId(st)}-l" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" class="f-surf"/><path class="f-trait" stroke-width="1.2" d="M-1 1L1 -1M0 6L6 0M5 7L7 5M-1 5L1 7M0 0L6 6M5 -1L7 1"/></pattern>`
        : st === 'pointilles'
          ? `<pattern id="${patId(st)}-l" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" class="f-surf"/><circle class="f-fill" cx="3" cy="3" r="1.3"/></pattern>`
          : '';
  for (const st of besoin) {
    if (st === 'hachures') defs += pat(st, 6, '<path class="f-trait" stroke-width="1.5" d="M-1 1L1 -1M0 6L6 0M5 7L7 5"/>');
    if (st === 'croise') defs += pat(st, 6, '<path class="f-trait" stroke-width="1.2" d="M-1 1L1 -1M0 6L6 0M5 7L7 5M-1 5L1 7M0 0L6 6M5 -1L7 1"/>');
    if (st === 'pointilles') defs += pat(st, 6, '<circle class="f-fill" cx="3" cy="3" r="1.3"/>');
    defs += defsLegende(st);
  }
  /** Classe et remplissage d'une zone selon son style (`legende` : motif des échantillons de la légende, hors du groupe mis à l'échelle). */
  const remplissage = (st: Style, legende = false): { cls: string; fill: string } =>
    st === 'aplat-fonce' ? { cls: ' c-fonce', fill: '' } : st === 'aplat-clair' ? { cls: ' c-clair', fill: '' } : { cls: '', fill: ` fill="url(#${patId(st)}${legende ? '-l' : ''})"` };

  /* Fond : zones non citées en gris, puis zones stylées par-dessus (leurs contours restent visibles). */
  const dKey = etroit ? 'dn' : 'd';
  const zonesStyle = spec.zones ?? {};
  let zonesSvg = '';
  for (const z of fond.zones) if (!zonesStyle[z.id]) zonesSvg += `<path class="c-terre c-front" d="${z[dKey]}"/>`;
  for (const z of fond.zones) {
    const st = zonesStyle[z.id];
    if (st) {
      const f = remplissage(st);
      zonesSvg += `<path class="c-front c-front-fort${f.cls}"${f.fill} d="${z[dKey]}"/>`;
    }
  }
  const tx = r(-cad.x * s);
  const ty = r(-cad.y * s);
  const carte =
    `<defs><clipPath id="${uid}-cl"><rect width="${r(W)}" height="${r(H)}"/></clipPath>${defs}</defs>` +
    `<rect class="c-mer" width="${r(W)}" height="${r(H)}"/>` +
    `<g clip-path="url(#${uid}-cl)"><g transform="translate(${tx} ${ty}) scale(${r(s)})" fill-rule="evenodd">${zonesSvg}</g>`;

  /* Obstacles pour les étiquettes. */
  const obstacles: Rect[] = [];
  const echantillonsFleches: Pt[] = [];
  const pts = spec.points ?? [];
  const posPoints = new Map<string, Pt>();
  pts.forEach((p) => posPoints.set(p.nom, px(p.lat, p.lon)));
  const rayon = (p: NonNullable<CarteSpec['points']>[number]) => rayonMarqueur(p.symbole ?? 'rond', R_POINT[p.taille ?? 'moyen']);
  pts.forEach((p) => {
    const [x, y] = posPoints.get(p.nom)!;
    const rr = rayon(p) + 1.5;
    obstacles.push([x - rr, y - rr, x + rr, y + rr]);
  });

  /* Textes libres (mers, océans) : obstacles fixes. */
  let textesSvg = '';
  for (const t of spec.textes ?? []) {
    const label = etroit && t.court ? t.court : t.texte;
    const [x, y] = px(t.lat, t.lon);
    const w = textWidth(label, FS) + 6;
    const a = ((t.angle ?? 0) * Math.PI) / 180;
    const [hw, hh] = [(Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * (FS + 4)) / 2, (Math.abs(Math.sin(a)) * w + Math.abs(Math.cos(a)) * (FS + 4)) / 2];
    obstacles.push([x - hw, y - hh, x + hw, y + hh]);
    if (x - hw < 0 || y - hh < 0 || x + hw > W || y + hh > H) avert.push(`carte (${etroit ? 'étroite' : 'large'}) : le texte « ${label} » déborde de la carte (le déplacer ou fournir une version « court »).`);
    const rot = t.angle ? ` transform="rotate(${r(-t.angle)} ${r(x)} ${r(y)})"` : '';
    textesSvg += `<g${rot}>${txt(x, y + FS * 0.35, label, { size: FS, anchor: 'middle', italic: true, cls: 'c-lieu f-halo' })}</g>`;
  }

  /* Flèches. */
  let flechesSvg = '';
  for (const f of spec.fleches ?? []) {
    const a = typeof f.de === 'string' ? posPoints.get(f.de)! : px(f.de[0], f.de[1]);
    const b = typeof f.vers === 'string' ? posPoints.get(f.vers)! : px(f.vers[0], f.vers[1]);
    const ptsF: Pt[] = [a, ...(f.via ?? []).map((v) => px(v[0], v[1])), b];
    const ep = f.epaisseur ?? 2.5;
    const tete = 7 + ep * 1.8;
    const decaler = (from: Pt, vers: Pt, d: number): Pt => {
      const l = Math.hypot(vers[0] - from[0], vers[1] - from[1]) || 1;
      return [from[0] + ((vers[0] - from[0]) / l) * d, from[1] + ((vers[1] - from[1]) / l) * d];
    };
    const rayonDe = typeof f.de === 'string' ? rayon(pts.find((p) => p.nom === f.de)!) + 2.5 : 0;
    const rayonVers = typeof f.vers === 'string' ? rayon(pts.find((p) => p.nom === f.vers)!) + 2.5 : 0;
    ptsF[0] = decaler(a, ptsF[1]!, rayonDe);
    ptsF[ptsF.length - 1] = decaler(b, ptsF[ptsF.length - 2]!, rayonVers);
    const cv = courbe(ptsF, f.courbure ?? 0.18);
    // On raccourcit la queue de la pointe : le tracé s'arrête à l'arrière de la tête.
    const pointe = cv.fin;
    const arriere: Pt = [pointe[0] - cv.dir[0] * tete * 0.7, pointe[1] - cv.dir[1] * tete * 0.7];
    const ptsTrace = [...ptsF.slice(0, -1), arriere];
    const tr = courbe(ptsTrace, f.courbure ?? 0.18);
    echantillonsFleches.push(...cv.echantillons);
    const dash = f.style === 'pointille' ? ` stroke-dasharray="${r(ep * 2.6)} ${r(ep * 2.2)}"` : '';
    const angle = Math.atan2(cv.dir[1], cv.dir[0]);
    flechesSvg +=
      `<path class="c-fleche-halo" stroke-width="${r(ep + 3.5)}" d="${tr.d}"/>` +
      `<path class="c-fleche" stroke-width="${r(ep)}"${dash} d="${tr.d}"/>` +
      arrowHead(pointe[0], pointe[1], angle, tete, 'c-tete').replace('<polygon', '<polygon stroke-linejoin="round"');
  }

  /* Étiquettes des points (placement sans chevauchement) ou pastilles numérotées. */
  let pointsSvg = '';
  let etiqSvg = '';
  const numerotes: { n: number; texte: string }[] = [];
  let n = 0;
  const dansCarte: Rect = [2, 2, W - 2, H - 2];
  for (const p of pts) {
    const [x, y] = posPoints.get(p.nom)!;
    const rad = R_POINT[p.taille ?? 'moyen'];
    const sym = p.symbole ?? 'rond';
    pointsSvg += marqueur(sym, x, y, rad);
    if (p.sansEtiquette) continue;
    const texte = p.etiquette ?? p.nom;
    n++;
    if (etroit) numerotes.push({ n, texte });
    const [bw, bh] = etroit ? [20, 20] : [textWidth(texte, FS) + 5, FS + 4];
    const rm = rayonMarqueur(sym, rad);
    const cotes = p.cote ? [p.cote, ...ORDRE.filter((c) => c !== p.cote)] : ORDRE;
    let meilleur: { box: Rect; cote: Cote; tier: number; pen: number } | undefined;
    essais: for (const tier of [0, 14, 30]) {
      const g = rm + 3 + tier;
      for (const cote of cotes) {
        let box: Rect;
        const d = g * 0.72;
        switch (cote) {
          case 'e': box = [x + g, y - bh / 2, x + g + bw, y + bh / 2]; break;
          case 'o': box = [x - g - bw, y - bh / 2, x - g, y + bh / 2]; break;
          case 'n': box = [x - bw / 2, y - g - bh, x + bw / 2, y - g]; break;
          case 's': box = [x - bw / 2, y + g, x + bw / 2, y + g + bh]; break;
          case 'ne': box = [x + d, y - d - bh, x + d + bw, y - d]; break;
          case 'no': box = [x - d - bw, y - d - bh, x - d, y - d]; break;
          case 'se': box = [x + d, y + d, x + d + bw, y + d + bh]; break;
          default: box = [x - d - bw, y + d, x - d, y + d + bh]; break;
        }
        // Les obstacles de ce point lui-même (son marqueur) ne comptent pas.
        let pen = obstacles.filter((o) => overlap(box, o) && !(o[0] <= x && o[2] >= x && o[1] <= y && o[3] >= y)).length;
        if (echantillonsFleches.some((q) => q[0] >= box[0] && q[0] <= box[2] && q[1] >= box[1] && q[1] <= box[3])) pen += 1;
        if (box[0] < dansCarte[0] || box[1] < dansCarte[1] || box[2] > dansCarte[2] || box[3] > dansCarte[3]) pen += 3;
        pen += tier / 100;
        if (!meilleur || pen < meilleur.pen) meilleur = { box, cote, tier, pen };
        if (pen < 0.5) break essais;
      }
    }
    const choix = meilleur!;
    if (choix.pen >= 0.5) avert.push(`carte (${etroit ? 'étroite' : 'large'}) : l'étiquette « ${texte} » n'a pas d'emplacement libre (chevauchement ou débordement).`);
    const box = choix.box;
    obstacles.push(box);
    const [cx, cy] = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
    if (choix.tier > 0) {
      // trait de rappel du bord de la boîte le plus proche vers le point
      const lx = Math.max(box[0], Math.min(x, box[2]));
      const ly = Math.max(box[1], Math.min(y, box[3]));
      etiqSvg += `<line class="c-lien" x1="${r(x)}" y1="${r(y)}" x2="${r(lx)}" y2="${r(ly)}"/>`;
    }
    if (etroit) {
      etiqSvg += `<circle class="c-badge" cx="${r(cx)}" cy="${r(cy)}" r="10"/>` + txt(cx, cy + 4.2, String(n), { size: 12, anchor: 'middle', weight: 'bold' });
    } else {
      const ancre = choix.cote === 'e' || choix.cote === 'ne' || choix.cote === 'se' ? 'start' : choix.cote === 'o' || choix.cote === 'no' || choix.cote === 'so' ? 'end' : 'middle';
      const tx0 = ancre === 'start' ? box[0] + 2 : ancre === 'end' ? box[2] - 2 : cx;
      etiqSvg += txt(tx0, cy + FS * 0.35, texte, { size: FS, anchor: ancre, cls: 'f-halo' });
    }
  }

  const carteFin = flechesSvg + pointsSvg + etiqSvg + textesSvg + `</g><rect class="c-cadre" width="${r(W)}" height="${r(H)}"/>`;

  /* Légende sous la carte. */
  const entrees = spec.legendeCarte?.entrees ?? [];
  let leg = '';
  let y = H + 18;
  const titre = spec.legendeCarte?.titre ?? (entrees.length || numerotes.length ? 'Légende' : undefined);
  if (entrees.length) {
    if (titre) {
      leg += txt(0, y, titre, { size: FS, weight: 'bold' });
      y += 8;
    }
    const SW = 28;
    const lh = FS + 6;
    const maxTxt = W - SW - 8;
    let x = 0;
    let ligneTop = y;
    let hauteurLigne = 0;
    const GAP = 22;
    for (const en of entrees) {
      const lignes = coupe(en.texte, FS, maxTxt);
      const wTxt = Math.max(...lignes.map((l) => textWidth(l, FS)));
      const wItem = SW + 8 + wTxt;
      const h = lignes.length * lh;
      if (etroit || (x > 0 && x + wItem > W)) {
        if (x > 0) ligneTop += hauteurLigne + 4;
        x = 0;
        hauteurLigne = 0;
      }
      const cy = ligneTop + 9;
      if (en.style) {
        const f = remplissage(en.style, true);
        leg += `<rect class="c-front-fort${f.cls}"${f.fill} x="${r(x)}" y="${r(cy - 8)}" width="${SW - 4}" height="16"/>`;
      }
      else if (en.symbole) leg += marqueur(en.symbole, x + (SW - 4) / 2, cy, 5);
      else if (en.fleche) {
        const dash = en.fleche === 'pointille' ? ' stroke-dasharray="6 5"' : '';
        leg += `<path class="c-fleche" stroke-width="2.5"${dash} d="M${r(x + 1)} ${r(cy)}H${r(x + SW - 14)}"/>` + arrowHead(x + SW - 4, cy, 0, 11, 'c-tete');
      }
      lignes.forEach((l, i) => (leg += txt(x + SW + 4, cy + 4.5 + i * lh, l, { size: FS })));
      x += wItem + GAP;
      hauteurLigne = Math.max(hauteurLigne, h);
    }
    y = ligneTop + hauteurLigne + 6;
  }
  if (etroit && numerotes.length) {
    if (!entrees.length && titre === undefined) y += 0;
    leg += txt(0, y + 12, 'Lieux', { size: FS, weight: 'bold' });
    y += 20;
    const larg = Math.max(...numerotes.map((o) => textWidth(o.texte, FS))) + 30;
    const deux = larg * 2 <= W;
    const lignes = deux ? Math.ceil(numerotes.length / 2) : numerotes.length;
    numerotes.forEach((o, i) => {
      const col = deux ? Math.floor(i / lignes) : 0;
      const row = deux ? i % lignes : i;
      const x0 = col * (W / 2);
      const yy = y + row * 22;
      leg += `<circle class="c-badge" cx="${r(x0 + 10)}" cy="${r(yy + 8)}" r="9"/>` + txt(x0 + 10, yy + 12, String(o.n), { size: 11, anchor: 'middle', weight: 'bold' });
      leg += txt(x0 + 26, yy + 12.5, o.texte, { size: FS });
    });
    y += lignes * 22;
  }

  const Htot = Math.round(y + 6);
  const svg = svgWrap({
    w: W,
    h: Htot,
    alt: spec.alt,
    titre: spec.titre ?? `Carte : ${fond.titre}`,
    type: 'carte',
    cls: etroit ? 'fig-v' : 'fig-h',
    body: carte + carteFin + leg,
    maxWidth: etroit ? Math.round(W * 1.45) : W,
  });
  return { svg, avertissements: avert };
}

export function renderCarte(spec: CarteSpec): string {
  const cad = cadreEffectif(spec);
  return `<div class="fig-duo">${renderVariante(spec, largeurLarge(cad), false).svg}${renderVariante(spec, W_ETROIT, true).svg}</div>`;
}

/** Avertissements de mise en page (étiquette sans emplacement libre…), sur une carte valide. */
export function carteAvertissements(spec: CarteSpec): string[] {
  const cad = cadreEffectif(spec);
  return [...renderVariante(spec, largeurLarge(cad), false).avertissements, ...renderVariante(spec, W_ETROIT, true).avertissements];
}

/** Liste « identifiant<TAB>nom » des zones d'un fond (aide à la rédaction). */
export function listeZones(fond: CarteSpec['fond']): string[] {
  return FONDS[fond].zones.map((z) => `${z.id}\t${z.nom}`);
}
