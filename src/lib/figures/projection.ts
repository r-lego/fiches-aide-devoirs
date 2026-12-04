/**
 * Projections cartographiques (fonctions pures) : latitude/longitude (degrés) → pixels du fond de carte.
 * Utilisées à l'import des fonds (scripts/import-fonds-carte.ts) ET au rendu des points, flèches et textes
 * des cartes : une seule implémentation, donc aucun décalage entre le fond et les lieux placés dessus.
 */

export interface ProjectionEqualEarth {
  type: 'equalearth';
  /** Méridien central (degrés). */
  lam0: number;
  /** Échelle (pixels par unité de la sphère unité) et décalage en pixels. */
  k: number;
  tx: number;
  ty: number;
}

export interface ProjectionLambert {
  /** Conique conforme de Lambert (sphère). */
  type: 'lambert';
  phi1: number;
  phi2: number;
  phi0: number;
  lam0: number;
  k: number;
  tx: number;
  ty: number;
}

export type Projection = ProjectionEqualEarth | ProjectionLambert;

const RAD = Math.PI / 180;
const A1 = 1.340264;
const A2 = -0.081106;
const A3 = 0.000893;
const A4 = 0.003796;

/** Coordonnées brutes (sphère unité, y vers le haut) avant mise à l'échelle. */
export function projectRaw(p: Projection, lat: number, lon: number): [number, number] {
  const lam = (lon - p.lam0) * RAD;
  if (p.type === 'equalearth') {
    const phi = lat * RAD;
    const theta = Math.asin((Math.sqrt(3) / 2) * Math.sin(phi));
    const t2 = theta * theta;
    const t6 = t2 * t2 * t2;
    const x = (2 * Math.sqrt(3) * lam * Math.cos(theta)) / (3 * (9 * A4 * t6 * t2 + 7 * A3 * t6 + 3 * A2 * t2 + A1));
    const y = theta * (A1 + A2 * t2 + t6 * (A3 + A4 * t2));
    return [x, y];
  }
  const phi1 = p.phi1 * RAD;
  const phi2 = p.phi2 * RAD;
  const t = (phi: number) => Math.tan(Math.PI / 4 + Math.min(phi, 89.9 * RAD) / 2);
  const n = Math.log(Math.cos(phi1) / Math.cos(phi2)) / Math.log(t(phi2) / t(phi1));
  const F = (Math.cos(phi1) * Math.pow(t(phi1), n)) / n;
  const rho0 = F / Math.pow(t(p.phi0 * RAD), n);
  const rho = F / Math.pow(t(lat * RAD), n);
  return [rho * Math.sin(n * lam), rho0 - rho * Math.cos(n * lam)];
}

/** Position en pixels (x vers la droite, y vers le bas) d'un lieu donné par sa latitude et sa longitude. */
export function project(p: Projection, lat: number, lon: number): [number, number] {
  const [x, y] = projectRaw(p, lat, lon);
  return [p.tx + p.k * x, p.ty - p.k * y];
}
