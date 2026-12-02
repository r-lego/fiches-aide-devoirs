/** Fraction de parts (type `fraction-parts`) : disque, rectangle ou barre partagés en parts égales, k parts coloriées. */
import type { FractionPartsSpec } from './types';
import { fraction, hachurePattern, r, svgWrap } from './util';

export function validateFractionParts(spec: FractionPartsSpec): string[] {
  const e: string[] = [];
  const unites = spec.unites ?? 1;
  if (!Number.isInteger(spec.parts) || spec.parts < 1) e.push('« parts » doit être un entier ≥ 1.');
  else if (spec.parts > 24) e.push('« parts » : au plus 24 parts par unité.');
  if (!Number.isInteger(unites) || unites < 1 || unites > 6) e.push('« unites » doit être un entier entre 1 et 6.');
  if (!Number.isInteger(spec.coloriees) || spec.coloriees < 0) e.push('« coloriees » doit être un entier ≥ 0.');
  else if (Number.isInteger(spec.parts) && Number.isInteger(unites) && spec.coloriees > spec.parts * unites)
    e.push(`« coloriees » (${spec.coloriees}) dépasse le nombre de parts disponibles (${spec.parts} × ${unites} = ${spec.parts * unites}).`);
  return e;
}

export function renderFractionParts(spec: FractionPartsSpec): string {
  const n = spec.parts;
  const unites = spec.unites ?? 1;
  const dims = spec.forme === 'disque' ? { w: 96, h: 96 } : spec.forme === 'rectangle' ? { w: 132, h: 84 } : { w: 252, h: 34 };
  const perRow = spec.forme === 'disque' ? 3 : spec.forme === 'rectangle' ? 2 : 1;
  const gap = spec.forme === 'barre' ? 12 : 22;
  const cols = Math.min(perRow, unites);
  const rows = Math.ceil(unites / perRow);
  const M = 14;
  const W = Math.max(cols * dims.w + (cols - 1) * gap + 2 * M, 150);
  const afficher = spec.afficherFraction !== false;
  const labelH = afficher ? 62 : 0;
  const H = rows * dims.h + (rows - 1) * gap + 2 * M + labelH;
  const pid = `fp-${spec.forme}-${n}-${spec.coloriees}-${unites}`;
  let body = `<defs>${hachurePattern(pid, 45, 6, 2)}</defs>`;
  const x0 = (W - (cols * dims.w + (cols - 1) * gap)) / 2;
  for (let u = 0; u < unites; u++) {
    const col = u % perRow;
    const row = Math.floor(u / perRow);
    const x = x0 + col * (dims.w + gap);
    const y = M + row * (dims.h + gap);
    for (let i = 0; i < n; i++) {
      const colorie = u * n + i < spec.coloriees;
      let d: string;
      if (spec.forme === 'disque') {
        const [cx, cy, R] = [x + dims.w / 2, y + dims.h / 2, dims.w / 2];
        if (n === 1) d = `M${r(cx - R)},${r(cy)} A${R},${R} 0 1 1 ${r(cx + R)},${r(cy)} A${R},${R} 0 1 1 ${r(cx - R)},${r(cy)} Z`;
        else {
          const a0 = -Math.PI / 2 + (i * 2 * Math.PI) / n;
          const a1 = -Math.PI / 2 + ((i + 1) * 2 * Math.PI) / n;
          d = `M${r(cx)},${r(cy)} L${r(cx + R * Math.cos(a0))},${r(cy + R * Math.sin(a0))} A${R},${R} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${r(cx + R * Math.cos(a1))},${r(cy + R * Math.sin(a1))} Z`;
        }
      } else {
        const pw = dims.w / n;
        d = `M${r(x + i * pw)},${r(y)} h${r(pw)} v${dims.h} h${r(-pw)} Z`;
      }
      if (colorie) body += `<path class="f-fill-acc" fill-opacity="0.35" d="${d}"/><path fill="url(#${pid})" class="f-hach" d="${d}" style="opacity:.55"/>`;
      body += `<path class="f-trait" d="${d}" stroke-width="1.8"/>`;
    }
  }
  if (afficher) body += fraction(W / 2, H - labelH + 26, spec.coloriees, n, 22, 'f-acc-txt');
  return svgWrap({ w: W, h: H, alt: spec.alt, titre: spec.titre ?? 'Fraction représentée par des parts', type: 'fraction-parts', body, maxWidth: Math.round(W * 1.5) });
}
