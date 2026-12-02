import type { TriangleSpec } from './types';
import { dist, frNum, r, svgWrap, txt } from './util';

type Pt = [number, number];

function sideValue(spec: TriangleSpec, i: number, j: number): number | undefined {
  const [a, b] = [spec.sommets[i], spec.sommets[j]];
  return spec.cotes[a + b] ?? spec.cotes[b + a];
}

function sideKey(spec: TriangleSpec, i: number, j: number): string {
  const [a, b] = [spec.sommets[i], spec.sommets[j]];
  return a + b in spec.cotes ? a + b : b + a;
}

export function validateTriangle(spec: TriangleSpec): string[] {
  const e: string[] = [];
  const s = spec.sommets;
  if (new Set(s).size !== 3 || s.some((v) => !v)) e.push('Les trois sommets doivent avoir des noms distincts et non vides.');
  const pairs: [number, number][] = [[0, 1], [1, 2], [0, 2]];
  const known = new Set<string>();
  const v: number[] = [];
  for (const [i, j] of pairs) {
    const x = sideValue(spec, i, j);
    if (x === undefined) {
      e.push(`Longueur du côté [${s[i]}${s[j]}] manquante.`);
      v.push(NaN);
      continue;
    }
    known.add(sideKey(spec, i, j));
    if (!(Number.isFinite(x) && x > 0)) e.push(`Longueur du côté [${s[i]}${s[j]}] invalide (${x}).`);
    v.push(x);
  }
  for (const k of Object.keys(spec.cotes)) if (!known.has(k)) e.push(`Côté « ${k} » inconnu (sommets : ${s.join(', ')}).`);
  for (const k of spec.masquer ?? []) if (!(k in spec.cotes)) e.push(`« masquer » : côté « ${k} » inconnu.`);
  if (v.every(Number.isFinite)) {
    const [a, b, c] = v;
    const max = Math.max(a, b, c);
    if (max >= a + b + c - max - 1e-9) e.push('Inégalité triangulaire non respectée : le triangle est plat ou impossible.');
  }
  if (spec.angleDroit !== undefined) {
    const k = s.indexOf(spec.angleDroit);
    if (k < 0) e.push(`Sommet de l'angle droit « ${spec.angleDroit} » inconnu.`);
    else if (v.every(Number.isFinite)) {
      const [p, q] = [0, 1, 2].filter((i) => i !== k);
      const l1 = sideValue(spec, k, p)!;
      const l2 = sideValue(spec, k, q)!;
      const h = sideValue(spec, p, q)!;
      if (Math.abs(l1 * l1 + l2 * l2 - h * h) > 1e-6 * h * h) {
        e.push(
          `Triangle annoncé rectangle en ${spec.angleDroit}, mais ${l1}² + ${l2}² = ${r(l1 * l1 + l2 * l2)} ≠ ${h}² = ${r(h * h)}.`,
        );
      }
    }
  } else if (spec.hypotenuse) e.push('« hypotenuse » demande un « angleDroit ».');
  return e;
}

/** Coordonnées des sommets en unités de longueur, axe y vers le haut (exact, avant mise à l'échelle). */
export function trianglePoints(spec: TriangleSpec): Record<string, Pt> {
  const s = spec.sommets;
  const out: Record<string, Pt> = {};
  if (spec.angleDroit !== undefined) {
    const k = s.indexOf(spec.angleDroit);
    const [p, q] = [0, 1, 2].filter((i) => i !== k);
    const lp = sideValue(spec, k, p)!;
    const lq = sideValue(spec, k, q)!;
    out[s[k]] = [0, 0];
    // la jambe la plus longue à l'horizontale
    if (lp >= lq) {
      out[s[p]] = [lp, 0];
      out[s[q]] = [0, lq];
    } else {
      out[s[q]] = [lq, 0];
      out[s[p]] = [0, lp];
    }
    return out;
  }
  const pairs: [number, number][] = [[0, 1], [1, 2], [0, 2]];
  const longest = pairs.reduce((m, pr) => (sideValue(spec, ...pr)! > sideValue(spec, ...m)! ? pr : m));
  const [u, w] = longest;
  const t = [0, 1, 2].find((i) => i !== u && i !== w)!;
  const c = sideValue(spec, u, w)!;
  const p = sideValue(spec, u, t)!;
  const q = sideValue(spec, w, t)!;
  const x = (p * p - q * q + c * c) / (2 * c);
  out[s[u]] = [0, 0];
  out[s[w]] = [c, 0];
  out[s[t]] = [x, Math.sqrt(Math.max(0, p * p - x * x))];
  return out;
}

export function renderTriangle(spec: TriangleSpec): string {
  const pts = trianglePoints(spec);
  const names = spec.sommets;
  const P = names.map((n) => pts[n]);
  const xs = P.map((p) => p[0]);
  const ys = P.map((p) => p[1]);
  const bw = Math.max(...xs) - Math.min(...xs);
  const bh = Math.max(...ys) - Math.min(...ys);
  const s = Math.min(205 / bw, 130 / bh);
  const ML = 66;
  const MT = 44;
  const W = Math.round(bw * s + ML + 60);
  const H = Math.round(bh * s + MT + 62);
  const sx = (p: Pt): Pt => [ML + (p[0] - Math.min(...xs)) * s, MT + (Math.max(...ys) - p[1]) * s];
  const S = P.map(sx);
  const cen: Pt = [(S[0][0] + S[1][0] + S[2][0]) / 3, (S[0][1] + S[1][1] + S[2][1]) / 3];
  const unite = spec.unite ?? 'cm';
  const rect = spec.angleDroit !== undefined ? names.indexOf(spec.angleDroit) : -1;
  const hypIdx = rect >= 0 ? ([0, 1, 2].filter((i) => i !== rect) as [number, number]) : null;
  const isHyp = (i: number, j: number) => !!hypIdx && spec.hypotenuse && hypIdx.includes(i) && hypIdx.includes(j);

  let body = '';
  // côtés
  for (const [i, j] of [[0, 1], [1, 2], [2, 0]] as [number, number][]) {
    const hyp = isHyp(i, j);
    body += `<line class="f-trait${hyp ? ' f-acc' : ''}" x1="${r(S[i][0])}" y1="${r(S[i][1])}" x2="${r(S[j][0])}" y2="${r(S[j][1])}" stroke-width="${hyp ? 4 : 2}"/>`;
  }
  // angle droit
  if (rect >= 0) {
    const [p, q] = [0, 1, 2].filter((i) => i !== rect);
    const V = S[rect];
    const u = (T: Pt): Pt => {
      const d = dist(V, T);
      return [(T[0] - V[0]) / d, (T[1] - V[1]) / d];
    };
    const [up, uq] = [u(S[p]), u(S[q])];
    const k = 13;
    const a: Pt = [V[0] + up[0] * k, V[1] + up[1] * k];
    const b: Pt = [a[0] + uq[0] * k, a[1] + uq[1] * k];
    const c: Pt = [V[0] + uq[0] * k, V[1] + uq[1] * k];
    body += `<path class="f-trait" d="M${r(a[0])},${r(a[1])} L${r(b[0])},${r(b[1])} L${r(c[0])},${r(c[1])}" stroke-width="1.6"/>`;
  }
  // longueurs
  for (const [i, j] of [[0, 1], [1, 2], [2, 0]] as [number, number][]) {
    const val = sideValue(spec, i, j)!;
    const masque = (spec.masquer ?? []).includes(sideKey(spec, i, j));
    const label = masque ? '?' : `${frNum(val)} ${unite}`;
    const mid: Pt = [(S[i][0] + S[j][0]) / 2, (S[i][1] + S[j][1]) / 2];
    const d = [S[j][0] - S[i][0], S[j][1] - S[i][1]];
    const len = Math.hypot(d[0], d[1]);
    let n: Pt = [-d[1] / len, d[0] / len];
    if ((mid[0] - cen[0]) * n[0] + (mid[1] - cen[1]) * n[1] < 0) n = [-n[0], -n[1]];
    const hyp = isHyp(i, j);
    const off = hyp ? 17 : 13;
    const x = mid[0] + n[0] * off;
    const y = mid[1] + n[1] * off;
    const anchor = n[0] > 0.35 ? 'start' : n[0] < -0.35 ? 'end' : 'middle';
    const ty = Math.abs(n[1]) > 0.5 ? y + (n[1] > 0 ? 12 : -3) : y + 5;
    body += txt(x, ty, label, { size: 15, anchor, weight: hyp ? 'bold' : 'normal', cls: hyp ? 'f-acc-txt' : '' });
    if (hyp) body += txt(x, ty + 17, 'hypoténuse', { size: 13, anchor, italic: true, cls: 'f-acc-txt' });
  }
  // sommets
  S.forEach((p, i) => {
    let n: Pt = [p[0] - cen[0], p[1] - cen[1]];
    const l = Math.hypot(n[0], n[1]);
    n = [n[0] / l, n[1] / l];
    const x = p[0] + n[0] * 17;
    const y = p[1] + n[1] * 17 + 5;
    body += txt(x, y, names[i], { size: 18, anchor: 'middle', weight: 'bold' });
  });

  return svgWrap({
    w: W,
    h: H,
    alt: spec.alt,
    titre: spec.titre ?? `Triangle ${names.join('')}`,
    type: 'geometrie-triangle',
    body,
    maxWidth: Math.round(W * 1.35),
  });
}
