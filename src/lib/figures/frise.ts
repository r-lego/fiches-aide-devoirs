import type { DatePartielle, FriseSpec } from './types';
import { r, svgWrap, textWidth, txt } from './util';

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/** Année historique → position sur l'échelle continue : il n'y a pas d'année 0 (1 av. J.-C. précède 1). */
export function lin(y: number): number {
  return y < 0 ? y + 1 : y;
}

/** Année pour l'affichage : « 753 av. J.-C. » pour une année négative. */
export function formatYear(y: number): string {
  return y < 0 ? `${-y} av. J.-C.` : String(y);
}

const joursMois = (y: number, m: number): number => {
  const bissextile = (a: number) => (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0;
  return [31, bissextile(lin(y)) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]!;
};

export function parseDate(d: DatePartielle): { y: number; m?: number; d?: number } | null {
  const m = /^(-?\d{1,4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(d);
  if (!m) return null;
  const y = Number(m[1]);
  if (y === 0) return null; // pas d'année 0
  const mo = m[2] ? Number(m[2]) : undefined;
  const da = m[3] ? Number(m[3]) : undefined;
  if (mo !== undefined && (mo < 1 || mo > 12)) return null;
  if (da !== undefined && (da < 1 || da > joursMois(y, mo ?? 1))) return null;
  return { y, m: mo, d: da };
}

/** Date en année décimale (1er janvier = y.0). */
export function dateToYear(d: DatePartielle): number {
  const p = parseDate(d);
  if (!p) return NaN;
  let jours = 0;
  for (let k = 1; k < (p.m ?? 1); k++) jours += joursMois(p.y, k);
  jours += (p.d ?? 1) - 1;
  const total = [1,2,3,4,5,6,7,8,9,10,11,12].reduce((n, k) => n + joursMois(p.y, k), 0);
  return lin(p.y) + jours / total;
}

export function formatDate(d: DatePartielle): string {
  const p = parseDate(d);
  if (!p) return d;
  const an = formatYear(p.y);
  if (p.m === undefined) return an;
  if (p.d === undefined) return `${MOIS[p.m - 1]} ${an}`;
  return `${p.d === 1 ? '1er' : p.d} ${MOIS[p.m - 1]} ${an}`;
}

interface Intervalle {
  de: number;
  a: number;
  libelle: string;
}

function periodes(spec: FriseSpec): Intervalle[] {
  return (spec.periodes ?? []).map((p) => {
    const a = dateToYear(p.a);
    const pa = parseDate(p.a);
    return { de: dateToYear(p.de), a: p.inclusive && pa && pa.m === undefined ? a + 1 : a, libelle: p.libelle };
  });
}

export function validateFrise(spec: FriseSpec): string[] {
  const e: string[] = [];
  if (!(spec.debut < spec.fin)) e.push('« debut » doit être < « fin ».');
  if (spec.debut === 0 || spec.fin === 0) e.push('Il n\'y a pas d\'année 0 : après 1 av. J.-C. vient 1 (écrire -1 ou 1).');
  if ((spec.pas ?? 5) <= 0) e.push('« pas » doit être > 0.');
  const inB = (v: number, what: string) => {
    if (!(v >= lin(spec.debut) && v <= lin(spec.fin) + 1e-9)) e.push(`${what} hors des bornes ${formatYear(spec.debut)}–${formatYear(spec.fin)}.`);
  };
  let prev = -Infinity;
  for (const rp of spec.reperes) {
    const v = dateToYear(rp.date);
    if (Number.isNaN(v)) {
      e.push(`Date de repère invalide : « ${rp.date} » (formats : AAAA, AAAA-MM, AAAA-MM-JJ).`);
      continue;
    }
    inB(v, `Repère ${rp.date}`);
    if (v <= prev) e.push(`Repères non triés (ou en double) : « ${rp.date} » ne vient pas après le précédent.`);
    prev = v;
  }
  const checkIntervals = (list: { de: DatePartielle; a: DatePartielle; libelle: string }[], nom: string, incl: boolean[]) => {
    const parsed: { de: number; a: number; libelle: string }[] = [];
    list.forEach((it, i) => {
      const de = dateToYear(it.de);
      let a = dateToYear(it.a);
      const pa = parseDate(it.a);
      if (Number.isNaN(de) || Number.isNaN(a)) {
        e.push(`${nom} « ${it.libelle} » : date invalide.`);
        return;
      }
      if (incl[i] && pa && pa.m === undefined) a += 1;
      if (!(de < a)) e.push(`${nom} « ${it.libelle} » : le début doit précéder la fin.`);
      inB(de, `${nom} « ${it.libelle} » (début)`);
      inB(a, `${nom} « ${it.libelle} » (fin)`);
      parsed.push({ de, a, libelle: it.libelle });
    });
    return parsed;
  };
  checkIntervals(spec.periodes ?? [], 'Période', (spec.periodes ?? []).map((p) => !!p.inclusive));
  const reg = checkIntervals(spec.regimes ?? [], 'Régime', (spec.regimes ?? []).map(() => false));
  for (let i = 1; i < reg.length; i++) {
    if (reg[i].de < reg[i - 1].a - 1e-9) e.push(`Régimes « ${reg[i - 1].libelle} » et « ${reg[i].libelle} » : chevauchement ou ordre non chronologique.`);
  }
  if (spec.reperes.length > 10) e.push('Trop de repères pour rester lisible (max. 10).');
  return e;
}

/** Découpe en lignes d'au plus `max` caractères (approximatif, aux espaces). */
export function wrap(s: string, max: number): string[] {
  const out: string[] = [];
  let cur = '';
  for (const w of s.split(' ')) {
    if (cur && (cur + ' ' + w).length > max) {
      out.push(cur);
      cur = w;
    } else cur = cur ? cur + ' ' + w : w;
  }
  if (cur) out.push(cur);
  return out;
}

interface Ligne {
  t: string;
  b?: boolean;
  acc?: boolean;
  indent?: boolean;
  small?: boolean;
}

function lignesRepere(rp: FriseSpec['reperes'][number], wrapMax: number): Ligne[] {
  const out: Ligne[] = [{ t: formatDate(rp.date), b: true, acc: true }];
  wrap(rp.titre, wrapMax).forEach((t) => out.push({ t }));
  for (const d of rp.details ?? []) {
    wrap(d, wrapMax - 2).forEach((t, i) => out.push({ t: i === 0 ? `• ${t}` : t, indent: i > 0 }));
  }
  return out;
}

const LH = 17;

/** Ligne(s) de dates (petite police) de la version étroite : coupée après le tiret si elle dépasse la colonne. */
function lignesDates(t: string, max = 192): Ligne[] {
  if (textWidth(t, 13) <= max || !t.includes(' \u2013 ')) return [{ t, small: true }];
  const [a, b] = t.split(' \u2013 ');
  return [{ t: `${a} \u2013`, small: true }, { t: b!, small: true }];
}

function ligneSvg(x: number, y: number, l: Ligne, anchor: 'start' | 'end', size: number): string {
  const dx = l.indent ? (anchor === 'start' ? 10 : -10) : 0;
  return txt(x + dx, y, l.t, { size: l.small ? size - 1 : size, anchor, weight: l.b ? 'bold' : 'normal', cls: l.acc ? 'f-acc-txt' : '' });
}

function patternId(spec: FriseSpec): string {
  return 'hach-' + (spec.reperes.length * 31 + spec.debut).toString(36);
}

function hachure(id: string): string {
  return `<defs><pattern id="${id}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line class="f-trait" x1="0" y1="0" x2="0" y2="6" stroke-width="2"/></pattern></defs>`;
}

// ---------------------------------------------------------------- version large

interface Drapeau {
  idx: number;
  x: number;
  lignes: Ligne[];
  w: number;
  h: number;
  droite: boolean; // drapeau tourné vers la gauche (mât à droite)
  niveau: number;
  box: [number, number];
}

export interface FriseRendu {
  svg: string;
  /** Éléments qui sortent du cadre (en pratique : rien après repli des libellés ; filet de sécurité). */
  debords: string[];
}

function friseLarge(spec: FriseSpec): FriseRendu {
  const debords: string[] = [];
  const W = 900;
  const L = 44;
  const R = 852;
  const D0 = lin(spec.debut);
  const px = (R - L) / (lin(spec.fin) - D0);
  const X = (y: number) => L + (y - D0) * px;
  const fs = 13;
  let pas = spec.pas ?? 5;
  // libellés de graduation (« 500 av. J.-C. ») : assez d'espace entre deux libellés
  const largeurLib = textWidth(formatYear(spec.debut < 0 ? -888 : 8888), 14) + 14;
  if (pas * px < largeurLib) pas = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find((k) => k * px >= largeurLib && k % pas === 0) ?? pas;

  const fl: Drapeau[] = spec.reperes.map((rp, idx) => {
    const lignes = lignesRepere(rp, 25);
    const w = Math.max(...lignes.map((l) => textWidth(l.t, l.b ? fs + 1 : fs) + (l.indent ? 10 : 0))) + 4;
    const x = X(dateToYear(rp.date));
    const droite = x + 8 + w > W - 4;
    if (droite && x - 8 - w < 0) debords.push(`Repère « ${rp.titre} » : libellé trop large pour la frise (version large).`);
    return {
      idx,
      x,
      lignes,
      w,
      h: lignes.length * LH + 4,
      droite,
      niveau: 0,
      box: droite ? [x - 8 - w, x] : [x, x + 8 + w],
    };
  });
  // affectation des niveaux (de droite à gauche)
  const placed: Drapeau[] = [];
  for (const f of [...fl].sort((a, b) => b.x - a.x)) {
    const poleX = f.x;
    for (let lv = 0; ; lv++) {
      const ok =
        !placed.some((p) => p.niveau === lv && p.box[0] < f.box[1] + 8 && f.box[0] < p.box[1] + 8) &&
        !placed.some((p) => p.niveau > lv && p.x >= f.box[0] - 4 && p.x <= f.box[1] + 4) &&
        !placed.some((p) => p.niveau < lv && poleX >= p.box[0] - 4 && poleX <= p.box[1] + 4);
      if (ok || lv > 8) {
        f.niveau = lv;
        break;
      }
    }
    placed.push(f);
  }
  const nl = Math.max(0, ...fl.map((f) => f.niveau)) + 1;
  const maxH = Array.from({ length: nl }, (_, lv) => Math.max(0, ...fl.filter((f) => f.niveau === lv).map((f) => f.h)));
  const gap = 12;
  const top = 8;
  const A = top + maxH.reduce((s, h) => s + h + gap, 0) + 10;
  const base = (lv: number) => A - 14 - maxH.slice(0, lv).reduce((s, h) => s + h + gap, 0);

  let body = '';
  const pid = patternId(spec);
  body += hachure(pid);
  // axe
  body += `<line class="f-trait" x1="${L - 10}" y1="${A}" x2="${R + 10}" y2="${A}" stroke-width="2.2"/>`;
  for (let y = Math.ceil(spec.debut); y <= spec.fin; y++) {
    if (y === 0) continue;
    const major = (y - spec.debut) % pas === 0;
    if (!major && px < 4) continue; // graduations annuelles trop serrées : on ne garde que les principales
    const xt = X(lin(y));
    body += `<line class="f-trait" x1="${r(xt)}" y1="${A - (major ? 6 : 3)}" x2="${r(xt)}" y2="${A + (major ? 8 : 4)}" stroke-width="${major ? 2 : 1.2}"/>`;
    if (major) body += txt(xt, A + 25, formatYear(y), { size: 14, anchor: 'middle' });
  }
  // drapeaux
  for (const f of fl) {
    const bot = base(f.niveau);
    const topY = bot - f.h;
    body += `<line class="f-trait f-acc" x1="${r(f.x)}" y1="${A}" x2="${r(f.x)}" y2="${r(topY)}" stroke-width="2"/>`;
    f.lignes.forEach((l, i) => {
      body += ligneSvg(f.droite ? f.x - 8 : f.x + 8, topY + 13 + i * LH, l, f.droite ? 'end' : 'start', fs);
    });
  }
  for (const f of fl) body += `<circle class="f-pt" cx="${r(f.x)}" cy="${A}" r="5.5" stroke-width="2"/>`;

  // régimes
  const regimes = (spec.regimes ?? []).map((g) => ({ de: dateToYear(g.de), a: dateToYear(g.a), libelle: g.libelle }));
  const yR = A + 36;
  const hR = 40;
  const ext: { x0: number; x1: number; row: number; n: number }[] = [];
  const rows = (x0: number, x1: number, n = 1) => {
    let row = 0;
    while (ext.some((e) => row < e.row + e.n && e.row < row + n && e.x0 < x1 + 6 && x0 < e.x1 + 6)) row++;
    ext.push({ x0, x1, row, n });
    return row;
  };
  const yRow = (row: number) => yR + hR + 24 + row * 22;
  const maxW = W - 12;
  /** Libellé hors bande : une ligne si elle tient dans le cadre, sinon replié en plusieurs lignes ; recalé dans le cadre. */
  const externe = (texte: string, size: number, ancre: 'start' | 'end', x: number) => {
    let lignes = [texte];
    if (textWidth(texte, size) + 4 > maxW) {
      for (let c = 70; c >= 8; c--) {
        lignes = wrap(texte, c);
        if (lignes.every((l) => textWidth(l, size) + 4 <= maxW)) break;
      }
    }
    const lw = Math.max(...lignes.map((l) => textWidth(l, size) + 4));
    const x0 = ancre === 'start' ? x : x - lw;
    const dx = Math.max(6, Math.min(x0, W - 6 - lw));
    if (lw > maxW + 0.5) debords.push(`Libellé « ${texte} » trop large pour la frise (version large).`);
    // inchangé (une ligne, dans le cadre) : ancre d'origine ; sinon alignement à gauche du bloc recalé
    const simple = lignes.length === 1 && dx === x0;
    return { lignes, x0: dx, x1: dx + lw, simple, ancre, x };
  };
  const dessineExterne = (e: ReturnType<typeof externe>, row: number, opts: { weight: 'bold'; cls?: string }) =>
    e.lignes
      .map((l, k) =>
        e.simple
          ? txt(e.x, yRow(row + k), l, { size: 14, anchor: e.ancre, ...opts })
          : txt(e.x0, yRow(row + k), l, { size: 14, anchor: 'start', ...opts }),
      )
      .join('');
  let externes = '';
  regimes.forEach((g, i) => {
    const x0 = X(g.de);
    const x1 = X(g.a);
    body += `<rect class="f-trait f-fill-acc" fill-opacity="${i % 2 ? 0.22 : 0.1}" x="${r(x0)}" y="${yR}" width="${r(x1 - x0)}" height="${hR}" stroke-width="1.6"/>`;
    const parts = wrap(g.libelle, 14);
    const need = Math.max(...parts.map((p) => textWidth(p, 14))) + 10;
    if (need <= x1 - x0 && parts.length <= 2) {
      const y0 = yR + hR / 2 - ((parts.length - 1) * 16) / 2 + 5;
      parts.forEach((p, k) => (body += txt((x0 + x1) / 2, y0 + k * 16, p, { size: 14, anchor: 'middle', weight: 'bold' })));
    } else {
      const tw = textWidth(g.libelle, 14) + 4;
      const fitLeft = x1 - tw >= 18;
      const ax = fitLeft ? x1 : x0;
      const e = fitLeft ? externe(g.libelle, 14, 'end', x1) : externe(g.libelle, 14, 'start', Math.max(8, x1 - tw));
      const row = rows(e.x0, e.x1, e.lignes.length);
      body += `<line class="f-trait" x1="${r(ax)}" y1="${yR + hR}" x2="${r(ax)}" y2="${yRow(row) - 14}" stroke-width="1.3"/>`;
      externes += dessineExterne(e, row, { weight: 'bold' });
    }
  });
  // périodes (bandes hachurées)
  const per = periodes(spec);
  const yP = yR + hR + 8;
  per.forEach((p) => {
    const x0 = X(p.de);
    const x1 = X(p.a);
    body += `<rect class="f-trait f-acc" x="${r(x0)}" y="${yP}" width="${r(x1 - x0)}" height="10" stroke-width="1.5"/>`;
    body += `<rect fill="url(#${pid})" x="${r(x0)}" y="${yP}" width="${r(x1 - x0)}" height="10" class="f-hach"/>`;
  });
  (spec.periodes ?? []).forEach((p, i) => {
    const pp = per[i];
    const x1 = X(pp.a);
    const pa = parseDate(p.a);
    const dates = p.inclusive && pa && pa.m === undefined ? `${formatDate(p.de)}-${formatDate(p.a)}` : `${formatDate(p.de)} – ${formatDate(p.a)}`;
    const t = `${p.libelle} (${dates})`;
    // à droite de la bande ; s'il n'y a pas la place, recalé dans le cadre (et replié si nécessaire)
    const e = externe(t, 14, 'start', x1 + 8);
    const row = rows(e.x0, e.x1, e.lignes.length);
    body += dessineExterne(e, row, { weight: 'bold', cls: 'f-acc-txt' });
  });
  body += externes;
  const usedRows = Math.max(0, ...ext.map((e) => e.row + e.n - 1)) + 1;
  const H = yRow(usedRows - 1) + 16;
  const svg = svgWrap({ w: W, h: H, alt: spec.alt, titre: spec.titre ?? `Frise chronologique ${formatYear(spec.debut)}–${formatYear(spec.fin)}`, type: 'frise', cls: 'fig-h', body, maxWidth: 980, agrandissement: 1.1 });
  return { svg, debords };
}

export function renderFriseLarge(spec: FriseSpec): string {
  return friseLarge(spec).svg;
}

// -------------------------------------------------------------- version étroite

function friseEtroite(spec: FriseSpec): FriseRendu {
  const debords: string[] = [];
  const DX = spec.debut < 0 ? 22 : 0; // marge gauche pour « av. J.-C. » en deux lignes
  const W = 320 + DX;
  const top = 18;
  const span = lin(spec.fin) - lin(spec.debut);
  const pxy = Math.min(34, 1000 / span); // hauteur de l'axe bornée (~1000), quelle que soit la durée
  const AX = 48; // axe
  const B0 = 58; // bandes de régimes
  const BW = 22;
  const P0 = 84; // bandes de périodes
  const PW = 9;
  const colX = 128;
  const wrapMax = 21;
  const Y = (y: number) => top + (y - lin(spec.debut)) * pxy;
  // pas des graduations numérotées : au moins ~20 unités entre deux libellés
  let pas = spec.pas ?? 5;
  if (pas * pxy < 20) pas = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find((k) => k * pxy >= 20 && k % pas === 0) ?? [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find((k) => k * pxy >= 20)!;
  const fs = 14;
  let body = '';
  const pid = patternId(spec) + 'v';
  body += hachure(pid);
  body += `<line class="f-trait" x1="${AX}" y1="${top - 8}" x2="${AX}" y2="${Y(lin(spec.fin)) + 8}" stroke-width="2.2"/>`;
  for (let y = Math.ceil(spec.debut); y <= spec.fin; y++) {
    if (y === 0) continue;
    const major = (y - spec.debut) % pas === 0;
    if (!major && pxy < 6) continue;
    const yt = Y(lin(y));
    body += `<line class="f-trait" x1="${AX - (major ? 8 : 4)}" y1="${r(yt)}" x2="${AX + (major ? 6 : 3)}" y2="${r(yt)}" stroke-width="${major ? 2 : 1.2}"/>`;
    if (major && y < 0) {
      body += txt(AX - 12, yt + 1, String(-y), { size: 14, anchor: 'end' });
      body += txt(AX - 12, yt + 14, 'av. J.-C.', { size: 11, anchor: 'end' });
    } else if (major) body += txt(AX - 12, yt + 5, String(y), { size: 14, anchor: 'end' });
  }

  interface Etiq {
    ay: number;
    ax: number;
    lignes: Ligne[];
    h: number;
    pt: boolean;
    y?: number;
  }
  const etiqs: Etiq[] = [];
  const bandes: string[] = [];
  const regimes = (spec.regimes ?? []).map((g) => ({ ...g, de_: dateToYear(g.de), a_: dateToYear(g.a) }));
  regimes.forEach((g, i) => {
    const y0 = Y(g.de_);
    const hb = Y(g.a_) - y0;
    bandes.push(`<rect class="f-trait f-fill-acc" fill-opacity="${i % 2 ? 0.25 : 0.12}" x="${B0}" y="${r(y0)}" width="${BW}" height="${r(hb)}" stroke-width="1.5"/>`);
    if (textWidth(g.libelle, 13) * 1.12 + 14 <= hb) {
      const cx = B0 + BW / 2 + 4.5;
      const cy = y0 + hb / 2;
      bandes.push(`<text x="${r(cx)}" y="${r(cy)}" text-anchor="middle" font-size="13" font-weight="700" class="f-txt" transform="rotate(-90 ${r(cx)} ${r(cy)})">${g.libelle.replace(/&/g, '&amp;')}</text>`);
    } else {
      const lignes: Ligne[] = wrap(g.libelle, wrapMax).map((t) => ({ t, b: true }));
      lignes.push(...lignesDates(g.de_ <= lin(spec.debut) ? `jusqu'en ${formatDate(g.a)}` : `${formatDate(g.de)} \u2013 ${formatDate(g.a)}`));
      etiqs.push({ ay: y0 + hb / 2, ax: B0 + BW, lignes, h: lignes.length * LH + 4, pt: false });
    }
  });
  const per = periodes(spec);
  per.forEach((p) => {
    bandes.push(`<rect class="f-trait f-acc" x="${P0}" y="${r(Y(p.de))}" width="${PW}" height="${r(Y(p.a) - Y(p.de))}" stroke-width="1.5"/>`);
    bandes.push(`<rect fill="url(#${pid})" class="f-hach" x="${P0}" y="${r(Y(p.de))}" width="${PW}" height="${r(Y(p.a) - Y(p.de))}"/>`);
  });
  (spec.periodes ?? []).forEach((p, i) => {
    const pp = per[i];
    const pa = parseDate(p.a);
    const dates = p.inclusive && pa && pa.m === undefined ? `${formatDate(p.de)}-${formatDate(p.a)}` : `${formatDate(p.de)} \u2013 ${formatDate(p.a)}`;
    const lignes: Ligne[] = wrap(p.libelle, wrapMax).map((t) => ({ t, b: true, acc: true }));
    lignes.push(...lignesDates(dates));
    etiqs.push({ ay: (Y(pp.de) + Y(pp.a)) / 2, ax: P0 + PW, lignes, h: lignes.length * LH + 4, pt: false });
  });
  spec.reperes.forEach((rp) => {
    const lignes = lignesRepere(rp, wrapMax);
    etiqs.push({ ay: Y(dateToYear(rp.date)), ax: AX, lignes, h: lignes.length * LH + 4, pt: true });
  });
  body += bandes.join('');
  etiqs.sort((a, b) => a.ay - b.ay);
  let bas = -Infinity;
  for (const e of etiqs) {
    e.y = Math.max(e.ay - 9, bas + 8);
    bas = e.y + e.h;
  }
  // connecteurs en équerre ; couloirs verticaux décroissants pour éviter les croisements
  const deplaces = etiqs.filter((e) => Math.abs(e.y! + 9 - e.ay) > 3);
  let H2 = Y(lin(spec.fin)) + 30;
  for (const e of etiqs) {
    const y = e.y!;
    const ly = y + 9;
    const k = deplaces.indexOf(e);
    const lane = 114 - (k * 12) / Math.max(1, deplaces.length - 1);
    const d = k < 0 ? `M${e.ax},${r(e.ay)} H${colX - 7}` : `M${e.ax},${r(e.ay)} H${r(lane)} V${r(ly)} H${colX - 7}`;
    body += `<path class="f-trait${e.pt ? ' f-acc' : ''}" d="${d}" stroke-width="1.5"${e.pt ? '' : ' stroke-dasharray="3 3"'}/>`;
    e.lignes.forEach((l, i) => (body += ligneSvg(colX, y + 13 + i * LH, l, 'start', fs)));
    for (const l of e.lignes) if (colX + textWidth(l.t, l.b ? fs + 1 : l.small ? fs - 1 : fs) > 320 - 2) debords.push(`Libellé « ${l.t} » trop large pour la version étroite.`);
    H2 = Math.max(H2, y + e.h + 10);
  }
  for (const rp of spec.reperes) body += `<circle class="f-pt" cx="${AX}" cy="${r(Y(dateToYear(rp.date)))}" r="5.5" stroke-width="2"/>`;
  if (DX) body = `<g transform="translate(${DX} 0)">${body}</g>`;
  const svg = svgWrap({ w: W, h: H2, alt: spec.alt, titre: spec.titre ?? `Frise chronologique ${formatYear(spec.debut)}–${formatYear(spec.fin)}`, type: 'frise', cls: 'fig-v', body, maxWidth: 440 });
  return { svg, debords };
}

export function renderFriseEtroite(spec: FriseSpec): string {
  return friseEtroite(spec).svg;
}

/** Débordements hors cadre des deux versions (calculés au rendu). Vide = OK. Sert de contrôle de rendu (avertissement). */
export function friseDebordements(spec: FriseSpec): string[] {
  return [...friseLarge(spec).debords, ...friseEtroite(spec).debords];
}

export function renderFrise(spec: FriseSpec): string {
  return `<div class="fig-duo">${renderFriseLarge(spec)}${renderFriseEtroite(spec)}</div>`;
}
