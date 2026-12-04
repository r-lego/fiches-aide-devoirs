/**
 * `pnpm content:figures [--fiche <id>] [--out <dossier>] [--png] [--fixtures]`
 * Écrit chaque figure du contenu en fichier .svg autonome (thème clair, couleurs et police résolues en dur),
 * nommé `<matiere>__<slug>__<emplacement>.svg` (`__large` / `__etroite` pour les figures à deux variantes).
 * Avec `--png` : convertit en PNG pour la relecture visuelle, via Chrome/Chromium headless (taille exacte du viewBox,
 * police Luciole chargée depuis public/fonts/) ; repli sur `qlmanage` (macOS, recadre à 900×900) ; sinon prévient sans échouer.
 * `--zones <monde|europe|france>` : liste les identifiants et noms des zones d'un fond de carte.
 * `--demo [préfixe-d-id]` : exporte les démonstrations de types (src/pages/dev/figures/_demos.ts, accent des maths) au lieu des fiches.
 * Défaut de `--out` : `.figures-export/` à la racine du dépôt.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { collectFigures } from '../src/lib/figures/collect';
import { renderFigure } from '../src/lib/figures';
import { listeZones } from '../src/lib/figures/carte';
import { DEMOS } from '../src/pages/dev/figures/_demos';
import { REPO_ROOT, loadContent, wantsFixtures } from './lib/load';

const INK = '#1c2230';
const SURFACE = '#ffffff';
const FONT = "Luciole, 'Atkinson Hyperlegible', Arial, Helvetica, sans-serif";

/** Mélange `hex` avec du noir (part de la couleur : `part`), comme color-mix(in srgb, c 78%, #000). */
function darken(hex: string, part: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v * part));
  return '#' + ch.map((v) => v.toString(16).padStart(2, '0')).join('');
}

/** Mélange `hex` avec du blanc (part de la couleur : `part`). */
function lighten(hex: string, part: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v * part + 255 * (1 - part)));
  return '#' + ch.map((v) => v.toString(16).padStart(2, '0')).join('');
}

function standaloneStyle(accent: string): string {
  const accTxt = darken(accent, 0.78);
  return [
    `.f-txt{fill:${INK};font-family:${FONT}}`,
    `.f-trait{fill:none;stroke:${INK};stroke-linecap:round;stroke-linejoin:round}`,
    `.f-acc{stroke:${accent}}`,
    `.f-acc-txt{fill:${accTxt}}`,
    `.f-fill{fill:${INK};stroke:none}`,
    `.f-fill-acc{fill:${accent}}`,
    `.f-surf{fill:${SURFACE}}`,
    `.f-pt{fill:${accent};stroke:${SURFACE}}`,
    `.f-grille{stroke:${INK};stroke-opacity:.16;stroke-width:1}`,
    `.f-hach{stroke:none}`,
    `.f-halo{paint-order:stroke;stroke:${SURFACE};stroke-width:4px;stroke-linejoin:round}`,
    `.f-fin{text-decoration:underline;text-decoration-thickness:2.5px;text-underline-offset:4px}`,
    // cartes
    `.c-mer{fill:#e3edf7}.c-terre{fill:#e6e7ea}`,
    `.c-front{stroke:#9ea2aa;stroke-width:.6px;stroke-linejoin:round;vector-effect:non-scaling-stroke}.c-front-fort{stroke:#4b505a;stroke-width:.9px}`,
    `.c-fonce{fill:${accent}}.c-clair{fill:${lighten(accent, 0.32)}}`,
    `.c-cadre{fill:none;stroke:#7e838c;stroke-width:1px}`,
    `.c-pt{fill:${INK};stroke:${SURFACE};stroke-width:1.8px;stroke-linejoin:round}.c-lien{stroke:${INK};stroke-width:1px}`,
    `.c-badge{fill:${SURFACE};stroke:${INK};stroke-width:1.4px}.c-lieu{fill:#566074}`,
    `.c-fleche{fill:none;stroke:${accTxt};stroke-linejoin:round}.c-fleche-halo{fill:none;stroke:${SURFACE};stroke-opacity:.85;stroke-linecap:round;stroke-linejoin:round}.c-tete{fill:${accTxt};stroke:${accTxt}}`,
  ].join('');
}

/** Rend un <svg> du site en SVG autonome (dimensions explicites, style embarqué, fond blanc). */
function standalone(svg: string, accent: string): string {
  const vb = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg);
  if (!vb) throw new Error('viewBox introuvable');
  const [w, h] = [Number(vb[1]), Number(vb[2])];
  const open = /^<svg [^>]*>/.exec(svg)![0];
  const cleaned = open
    .replace(/ style="[^"]*"/, '')
    .replace(/ class="[^"]*"/, '')
    .replace('<svg ', `<svg width="${w}" height="${h}" `);
  const inner = svg.slice(open.length);
  const titleEnd = inner.indexOf('</desc>') + '</desc>'.length;
  const head = inner.slice(0, titleEnd);
  const rest = inner.slice(titleEnd);
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n${cleaned}${head}<style>${standaloneStyle(accent)}</style>` +
    `<rect x="0" y="0" width="${w}" height="${h}" fill="${SURFACE}" style="stroke:none"/>${rest}`
  );
}

function slotName(path: string): string {
  return path.replace(/\[(\d+)\]/g, '-$1').replace(/\.figure$/, '').replace(/\./g, '-');
}

const { values, positionals } = parseArgs({
  options: {
    fiche: { type: 'string' },
    out: { type: 'string' },
    png: { type: 'boolean', default: false },
    fixtures: { type: 'boolean', default: false },
    demo: { type: 'boolean', default: false },
    zones: { type: 'string' },
  },
  allowPositionals: true,
});

if (values.zones) {
  if (!['monde', 'europe', 'france'].includes(values.zones)) {
    console.error('Fond inconnu : monde, europe ou france.');
    process.exit(2);
  }
  console.log(listeZones(values.zones as 'monde' | 'europe' | 'france').join('\n'));
  process.exit(0);
}

const out = values.out ? resolve(values.out) : join(REPO_ROOT, '.figures-export');
const data = loadContent({ fixtures: wantsFixtures(values.fixtures) });
const loadErrors = values.demo ? [] : data.issues.filter((i) => i.severity === 'error');
if (loadErrors.length) {
  for (const i of loadErrors) console.error(`${i.file}${i.path ? ' ' + i.path : ''} : ${i.message}`);
  console.error('Contenu invalide : corrigez d’abord (pnpm content:check).');
  process.exit(1);
}
const demoFilter = positionals[0];
const fiches = values.demo ? [] : values.fiche ? data.fiches.filter((f) => f.data.id === values.fiche) : data.fiches;
if (!values.demo && values.fiche && fiches.length === 0) {
  console.error(`Fiche introuvable : ${values.fiche}`);
  process.exit(2);
}
const couleurs = new Map(data.matieres.map((m) => [m.id as string, m.couleur as string]));

mkdirSync(out, { recursive: true });
const written: string[] = [];
for (const f of fiches) {
  const accent = couleurs.get(f.data.matiere) ?? '#1f5fbf';
  const [matiere, slug] = f.data.id.split('/') as [string, string];
  for (const fig of collectFigures(f.data)) {
    const rendered = renderFigure(fig.spec);
    const svgs = rendered.match(/<svg [\s\S]*?<\/svg>/g) ?? [];
    const base = `${matiere}__${slug}__${slotName(fig.path)}`;
    svgs.forEach((svg) => {
      const suffix = svgs.length > 1 ? (/class="[^"]*fig-h/.test(svg) ? '__large' : '__etroite') : '';
      const file = join(out, `${base}${suffix}.svg`);
      writeFileSync(file, standalone(svg, accent));
      written.push(file);
    });
  }
}

if (values.demo) {
  const accent = couleurs.get('maths') ?? '#1f5fbf';
  for (const d of DEMOS.filter((x) => !demoFilter || x.id.startsWith(demoFilter))) {
    const svgs = renderFigure(d.spec).match(/<svg [\s\S]*?<\/svg>/g) ?? [];
    svgs.forEach((svg) => {
      const suffix = svgs.length > 1 ? (/class="[^"]*fig-h/.test(svg) ? '__large' : '__etroite') : '';
      const file = join(out, `demo__${d.id}${suffix}.svg`);
      writeFileSync(file, standalone(svg, accent));
      written.push(file);
    });
  }
}

console.log(`content:figures : ${written.length} fichier(s) SVG écrit(s) dans ${out}`);

/** Chemin d'un Chrome/Chromium installé (ou undefined). */
function findChrome(): string | undefined {
  const candidates = [
    process.env.CHROME_BIN,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ].filter((c): c is string => !!c);
  for (const c of candidates) if (existsSync(c)) return c;
  for (const name of ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable']) {
    const w = spawnSync('which', [name], { encoding: 'utf8' });
    if (w.status === 0 && w.stdout.trim()) return w.stdout.trim();
  }
  return undefined;
}

/** PNG exact (taille du viewBox × 2) de chaque SVG autonome via Chrome headless. Renvoie le nombre de PNG écrits. */
function pngViaChrome(chrome: string, files: string[]): number {
  const tmp = mkdtempSync(join(tmpdir(), 'figures-png-'));
  const fonts = resolve(REPO_ROOT, 'public/fonts');
  const face = (file: string, weight: number, style: string) =>
    `@font-face{font-family:Luciole;src:url('file://${fonts}/${file}') format('woff2');font-weight:${weight};font-style:${style}}`;
  const css =
    face('Luciole-Regular.woff2', 400, 'normal') + face('Luciole-Bold.woff2', 700, 'normal') +
    face('Luciole-Italic.woff2', 400, 'italic') + face('Luciole-BoldItalic.woff2', 700, 'italic') +
    'html,body{margin:0;padding:0;background:#fff}svg{display:block}';
  let n = 0;
  for (const file of files) {
    const svg = readFileSync(file, 'utf8').replace(/^<\?xml[^>]*>\s*/, '');
    const m = /<svg width="([\d.]+)" height="([\d.]+)"/.exec(svg);
    if (!m) continue;
    const [w, h] = [Math.ceil(Number(m[1])), Math.ceil(Number(m[2]))];
    const html = join(tmp, 'page.html');
    writeFileSync(html, `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${svg}</body></html>`);
    const png = file.replace(/\.svg$/, '.png');
    spawnSync(
      chrome,
      ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-sandbox', '--force-device-scale-factor=2', '--virtual-time-budget=3000',
        `--window-size=${w},${h}`, `--screenshot=${png}`, 'file://' + html],
      { stdio: 'ignore', timeout: 30000 },
    );
    if (existsSync(png)) n++;
  }
  rmSync(tmp, { recursive: true, force: true });
  return n;
}

if (values.png && written.length > 0) {
  const chrome = findChrome();
  if (chrome) {
    const n = pngViaChrome(chrome, written);
    if (n < written.length) console.warn(`Avertissement : ${n}/${written.length} PNG générés (Chrome).`);
    else console.log(`${n} PNG générés (Chrome, taille exacte).`);
  } else {
    pngViaQlmanage();
  }
}
function pngViaQlmanage(): void {
  const ql = spawnSync('which', ['qlmanage'], { encoding: 'utf8' });
  if (ql.status !== 0) {
    console.warn('Avertissement : qlmanage introuvable (macOS uniquement) ; PNG non générés, les SVG restent disponibles.');
  } else {
    for (let i = 0; i < written.length; i += 40) {
      spawnSync('qlmanage', ['-t', '-s', '900', '-o', out, ...written.slice(i, i + 40)], { stdio: 'ignore' });
    }
    let n = 0;
    for (const name of readdirSync(out)) {
      if (name.endsWith('.svg.png')) {
        renameSync(join(out, name), join(out, name.replace(/\.svg\.png$/, '.png')));
        n++;
      }
    }
    if (n < written.length) console.warn(`Avertissement : ${n}/${written.length} PNG générés.`);
    else console.log(`${n} PNG générés.`);
  }
}
if (!existsSync(out)) process.exit(1);
