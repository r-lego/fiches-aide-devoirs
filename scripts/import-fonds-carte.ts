/**
 * `pnpm content:fonds` : produit les fonds de carte compacts de src/lib/figures/fonds/ (monde, europe, france)
 * à partir des GeoJSON bruts de data-raw/cartes/ (hors dépôt, voir src/lib/figures/fonds/SOURCES.md).
 * Les GeoJSON sont lus comme des données (JSON) : rien n'en est exécuté.
 * Étapes : sélection des zones → densification → projection (src/lib/figures/projection.ts) → découpe au cadre →
 * simplification (Douglas-Peucker, deux niveaux : `d` fin, `dn` grossier pour la variante étroite) → arrondi à 0,1 px
 * → chemins SVG relatifs compacts.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { REPO_ROOT } from './lib/load';
import { project, projectRaw, type Projection, type ProjectionEqualEarth, type ProjectionLambert } from '../src/lib/figures/projection';

const RAW = join(REPO_ROOT, 'data-raw/cartes');
const OUT = join(REPO_ROOT, 'src/lib/figures/fonds');

type Pt = [number, number];
type Ring = Pt[];
interface Feature {
  properties: Record<string, unknown>;
  geometry: { type: 'Polygon' | 'MultiPolygon'; coordinates: number[][][] | number[][][][] };
}

function readGeoJson(file: string): Feature[] {
  const path = join(RAW, file);
  if (!existsSync(path)) throw new Error(`Données brutes introuvables : ${path}`);
  return (JSON.parse(readFileSync(path, 'utf8')) as { features: Feature[] }).features;
}

/** Anneaux (lon/lat) d'une géométrie, trous compris (rendu en `evenodd`). */
function rings(f: Feature): Ring[] {
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates as number[][][]] : (f.geometry.coordinates as number[][][][]);
  return polys.flatMap((p) => p.map((r) => r.map((c) => [c[0]!, c[1]!] as Pt)));
}

/** Ajoute des points sur les segments plus longs que `pas` degrés (les parallèles et méridiens se courbent à la projection). */
function densify(r: Ring, pas = 1.5): Ring {
  const out: Ring = [];
  for (let i = 0; i < r.length - 1; i++) {
    const [a, b] = [r[i]!, r[i + 1]!];
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / pas));
    for (let j = 0; j < n; j++) out.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]);
  }
  out.push(r[r.length - 1]!);
  return out;
}

interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Sutherland-Hodgman : découpe un anneau par un rectangle. */
function clip(r: Ring, c: Rect): Ring {
  const edges: [(p: Pt) => boolean, (a: Pt, b: Pt) => Pt][] = [
    [(p) => p[0] >= c.x0, (a, b) => [c.x0, a[1] + ((b[1] - a[1]) * (c.x0 - a[0])) / (b[0] - a[0])]],
    [(p) => p[0] <= c.x1, (a, b) => [c.x1, a[1] + ((b[1] - a[1]) * (c.x1 - a[0])) / (b[0] - a[0])]],
    [(p) => p[1] >= c.y0, (a, b) => [a[0] + ((b[0] - a[0]) * (c.y0 - a[1])) / (b[1] - a[1]), c.y0]],
    [(p) => p[1] <= c.y1, (a, b) => [a[0] + ((b[0] - a[0]) * (c.y1 - a[1])) / (b[1] - a[1]), c.y1]],
  ];
  let poly = r.slice(0, -1);
  for (const [inside, inter] of edges) {
    if (poly.length === 0) break;
    const next: Ring = [];
    for (let i = 0; i < poly.length; i++) {
      const cur = poly[i]!;
      const prev = poly[(i + poly.length - 1) % poly.length]!;
      if (inside(cur)) {
        if (!inside(prev)) next.push(inter(prev, cur));
        next.push(cur);
      } else if (inside(prev)) next.push(inter(prev, cur));
    }
    poly = next;
  }
  return poly.length ? [...poly, poly[0]!] : [];
}

/** Douglas-Peucker (anneau fermé : on garde le premier point et le plus éloigné). */
function simplify(r: Ring, tol: number): Ring {
  const pts = r.slice(0, -1);
  if (pts.length < 4) return r;
  let far = 0;
  let fd = -1;
  pts.forEach((p, i) => {
    const d = Math.hypot(p[0] - pts[0]![0], p[1] - pts[0]![1]);
    if (d > fd) [fd, far] = [d, i];
  });
  const dp = (a: Pt[]): Pt[] => {
    if (a.length < 3) return a;
    const [p, q] = [a[0]!, a[a.length - 1]!];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    let idx = -1;
    let dmax = 0;
    for (let i = 1; i < a.length - 1; i++) {
      const s = a[i]!;
      const d = len === 0 ? Math.hypot(s[0] - p[0], s[1] - p[1]) : Math.abs((q[0] - p[0]) * (p[1] - s[1]) - (p[0] - s[0]) * (q[1] - p[1])) / len;
      if (d > dmax) [dmax, idx] = [d, i];
    }
    if (dmax <= tol) return [p, q];
    return [...dp(a.slice(0, idx + 1)).slice(0, -1), ...dp(a.slice(idx))];
  };
  const a = pts.slice(0, far + 1);
  const b = [...pts.slice(far), pts[0]!];
  const s = [...dp(a).slice(0, -1), ...dp(b).slice(0, -1)];
  return s.length >= 3 ? [...s, s[0]!] : r;
}

const area = (r: Ring): number => Math.abs(r.slice(0, -1).reduce((s, p, i) => s + p[0] * r[(i + 1) % (r.length - 1)]![1] - r[(i + 1) % (r.length - 1)]![0] * p[1], 0)) / 2;

/** Chemin SVG compact : points arrondis à 0,1 px, déplacements relatifs, sans point dupliqué. */
function toPath(rs: Ring[]): string {
  const num = (v: number) => String(Math.round(v) / 10).replace(/^(-?)0\./, '$1.');
  let d = '';
  for (const r of rs) {
    const q = r.slice(0, -1).map((p) => [Math.round(p[0] * 10), Math.round(p[1] * 10)] as Pt);
    const u = q.filter((p, i) => i === 0 || p[0] !== q[i - 1]![0] || p[1] !== q[i - 1]![1]);
    if (u.length < 3) continue;
    d += `M${num(u[0]![0])} ${num(u[0]![1])}l`;
    let prev = u[0]!;
    let first = true;
    for (const p of u.slice(1)) {
      const dx = num(p[0] - prev[0]);
      const dy = num(p[1] - prev[1]);
      d += (first ? '' : dx.startsWith('-') ? '' : ' ') + dx + (dy.startsWith('-') ? '' : ' ') + dy;
      first = false;
      prev = p;
    }
    d += 'z';
  }
  return d;
}

interface Zone {
  id: string;
  nom: string;
  /** Anneaux lon/lat. */
  geo: Ring[];
}

interface Config {
  id: 'monde' | 'europe' | 'france';
  titre: string;
  projection: Omit<ProjectionEqualEarth, 'k' | 'tx' | 'ty'> | Omit<ProjectionLambert, 'k' | 'tx' | 'ty'>;
  /** Largeur du fond en pixels. */
  largeur: number;
  /** Points lat/lon dont l'enveloppe donne le cadre. */
  cadreGeo: Pt[];
  /** Tolérance de simplification (px) : fin / grossier. */
  tol: [number, number];
  zones: () => Zone[];
  /** Anneaux gardés quelle que soit leur taille pour ces zones (petits États, îles). */
  garder?: string[];
  notes: string;
}

const iso = (p: Record<string, unknown>): string => {
  const a = String(p.ISO_A3 ?? '-99');
  if (a !== '-99') return a;
  const b = String(p.ADM0_A3);
  return b === 'KOS' ? 'XKX' : b;
};

function pays(file: string, exclure: string[] = []): Zone[] {
  const byId = new Map<string, Zone>();
  for (const f of readGeoJson(file)) {
    const id = iso(f.properties);
    if (exclure.includes(id) || exclure.includes(String(f.properties.ADM0_A3))) continue;
    const nom = String(f.properties.NAME_FR || f.properties.NAME);
    const z = byId.get(id) ?? { id, nom, geo: [] };
    z.geo.push(...rings(f));
    byId.set(id, z);
  }
  return [...byId.values()];
}

function rect(lat0: number, lat1: number, lon0: number, lon1: number): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    pts.push([lat0 + (lat1 - lat0) * t, lon0], [lat0 + (lat1 - lat0) * t, lon1], [lat0, lon0 + (lon1 - lon0) * t], [lat1, lon0 + (lon1 - lon0) * t]);
  }
  return pts;
}

const CONFIGS: Config[] = [
  {
    id: 'monde',
    titre: 'Planisphère',
    projection: { type: 'equalearth', lam0: 0 },
    largeur: 800,
    cadreGeo: rect(-57, 84, -180, 180),
    tol: [0.4, 0.9],
    zones: () => pays('ne_110m_admin_0_countries.geojson', ['ATA']),
    notes: 'Natural Earth 1:110m, projection Equal Earth (équivalente), Antarctique omis, latitudes −57° à 84°.',
  },
  {
    id: 'europe',
    titre: 'Europe',
    projection: { type: 'lambert', phi1: 35, phi2: 65, phi0: 52, lam0: 12 },
    largeur: 760,
    cadreGeo: [[66.6, -24.5], [66.6, -14], [63.3, -24.5], [71.2, 25.8], [71.2, 31], [34.3, 32.3], [34.3, -10], [34.3, 10], [36, -9.6], [55, 48], [45, 45], [60, 48], [68, 48]],
    tol: [0.3, 0.7],
    zones: () => pays('ne_50m_admin_0_countries.geojson'),
    garder: ['MLT', 'LUX', 'CYP', 'LIE', 'SMR', 'VAT', 'MCO', 'AND', 'MNE', 'XKX', 'GIB'],
    notes: 'Natural Earth 1:50m, conique conforme de Lambert (parallèles 35° et 65°, origine 52°N 12°E).',
  },
  {
    id: 'france',
    titre: 'France métropolitaine',
    projection: { type: 'lambert', phi1: 44, phi2: 49, phi0: 46.5, lam0: 3 },
    largeur: 600,
    cadreGeo: rect(41, 51.6, -5.8, 10.2),
    tol: [0.25, 0.6],
    zones: () => {
      const regions: Zone[] = (JSON.parse(readFileSync(join(RAW, 'regions-version-simplifiee.geojson'), 'utf8')) as { features: Feature[] }).features.map((f) => ({
        id: String(f.properties.code),
        nom: String(f.properties.nom),
        geo: rings(f),
      }));
      return [...pays('ne_50m_admin_0_countries.geojson', ['FRA']), ...regions];
    },
    garder: ['AND', 'MCO', 'LUX', 'LIE', 'SMR', '94'],
    notes: 'Régions : France-GeoJSON (IGN, Licence ouverte Etalab), version simplifiée ; pays voisins : Natural Earth 1:50m ; conique conforme de Lambert (parallèles 44° et 49°, origine 46,5°N 3°E).',
  },
];

function build(c: Config) {
  // Échelle et décalage d'après le cadre (enveloppe des points `cadreGeo`).
  const base = { ...c.projection, k: 1, tx: 0, ty: 0 } as Projection;
  const raw = c.cadreGeo.map(([la, lo]) => projectRaw(base, la, lo));
  const [xs, ys] = [raw.map((p) => p[0]), raw.map((p) => p[1])];
  const [xmin, xmax, ymin, ymax] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = c.largeur / (xmax - xmin);
  const proj = { ...c.projection, k: Math.round(k * 1000) / 1000, tx: Math.round(-xmin * k * 1000) / 1000, ty: Math.round(ymax * k * 1000) / 1000 } as Projection;
  const h = Math.ceil((ymax - ymin) * k);
  const marge: Rect = { x0: -2, y0: -2, x1: c.largeur + 2, y1: h + 2 };

  const traiter = (z: Zone, tol: number): Ring[] => {
    const proj_: Ring[] = [];
    for (const r of z.geo) {
      const projected = densify(r).map(([lo, la]) => project(proj, la, lo));
      const clipped = clip(projected, marge);
      if (clipped.length >= 4) proj_.push(clipped);
    }
    if (proj_.length === 0) return [];
    const largest = proj_.reduce((m, r) => (area(r) > area(m) ? r : m));
    const garde = (c.garder ?? []).includes(z.id);
    return proj_
      .map((r) => (r === largest || garde ? r : area(r) >= 1.5 ? r : []))
      .filter((r) => r.length)
      .map((r) => simplify(r, tol))
      .filter((r) => r.length >= 4 || r === largest);
  };

  const zones: { id: string; nom: string; d: string; dn: string }[] = [];
  for (const z of c.zones()) {
    const fin = traiter(z, c.tol[0]);
    if (fin.length === 0) continue;
    // Zone minuscule (< 1 px² après découpe) : ignorée sauf si à garder.
    if (!(c.garder ?? []).includes(z.id) && fin.every((r) => area(r) < 1.5)) continue;
    zones.push({ id: z.id, nom: z.nom, d: toPath(fin), dn: toPath(traiter(z, c.tol[1])) });
  }
  zones.sort((a, b) => a.id.localeCompare(b.id));
  return { id: c.id, titre: c.titre, projection: proj, cadre: { x: 0, y: 0, w: c.largeur, h }, zones };
}

mkdirSync(OUT, { recursive: true });
for (const c of CONFIGS) {
  const fond = build(c);
  const json = JSON.stringify(fond);
  writeFileSync(join(OUT, `${c.id}.json`), json + '\n');
  const poidsD = fond.zones.reduce((s, z) => s + z.d.length, 0);
  const poidsDn = fond.zones.reduce((s, z) => s + z.dn.length, 0);
  console.log(`${c.id}.json : ${(json.length / 1024).toFixed(1)} Ko, ${fond.zones.length} zones, cadre ${fond.cadre.w}×${fond.cadre.h}, d=${(poidsD / 1024).toFixed(1)} Ko, dn=${(poidsDn / 1024).toFixed(1)} Ko — ${c.notes}`);
}
