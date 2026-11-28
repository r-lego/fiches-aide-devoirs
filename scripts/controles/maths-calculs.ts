/**
 * Contrôle déterministe : recalcul des exemples de fiches de maths.
 *
 * Quand `enonce` et `solution` sont tous deux des expressions calculables simples
 * (entiers, décimaux, `\frac{a}{b}` / `\dfrac`, + − × ÷, parenthèses, puissances entières),
 * on recalcule en rationnels exacts (BigInt) et on signale toute divergence (erreur).
 * Tout ce qui n'est pas analysable est ignoré silencieusement (pas de faux positifs).
 */
import type { Fiche } from '../../src/schemas';
import type { Issue } from '../lib/load';

/* ----------------------------------------------------------------- rationnels */

export interface Rat {
  n: bigint;
  d: bigint;
}
const gcd = (a: bigint, b: bigint): bigint => {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
};
export function rat(n: bigint, d: bigint = 1n): Rat {
  if (d === 0n) throw new Error('division par zéro');
  if (d < 0n) [n, d] = [-n, -d];
  const g = gcd(n, d) || 1n;
  return { n: n / g, d: d / g };
}
const add = (a: Rat, b: Rat) => rat(a.n * b.d + b.n * a.d, a.d * b.d);
const sub = (a: Rat, b: Rat) => rat(a.n * b.d - b.n * a.d, a.d * b.d);
const mul = (a: Rat, b: Rat) => rat(a.n * b.n, a.d * b.d);
const div = (a: Rat, b: Rat) => rat(a.n * b.d, a.d * b.n);
function pow(a: Rat, e: bigint): Rat {
  if (e > 64n || e < -64n) throw new Error('exposant trop grand');
  const k = e < 0n ? -e : e;
  const r = rat(a.n ** k, a.d ** k);
  return e < 0n ? rat(r.d, r.n) : r;
}
export const ratEquals = (a: Rat, b: Rat) => a.n === b.n && a.d === b.d;
export const ratToString = (r: Rat) => (r.d === 1n ? `${r.n}` : `${r.n}/${r.d}`);

/* ------------------------------------------------------------------ lexer */

type Tok =
  | { t: 'num'; v: Rat; int: boolean }
  | { t: 'op'; v: '+' | '-' | '*' | '/' | '^' | '(' | ')' | '{' | '}' }
  | { t: 'frac' };

function normalize(src: string): string {
  let s = src
    .replace(/\\left|\\right|\\displaystyle|\\textstyle|\\big|\\Big/g, '')
    .replace(/\{,\}/g, ',')
    .replace(/\\[,;:! ]|~|[  ]/g, ' ')
    .replace(/[−–]/g, '-')
    .replace(/\\times|\\cdot|[×·*]/g, '*')
    .replace(/\\div|÷/g, '/')
    .replace(/\\[dt]?frac/g, '\\frac')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3');
  // séparateur de milliers : « 1 000 » -> 1000
  while (/(\d) (\d{3})(?!\d)/.test(s)) s = s.replace(/(\d) (\d{3})(?!\d)/g, '$1$2');
  return s;
}

function tokenize(src: string): Tok[] | null {
  const s = normalize(src);
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i]!;
    if (c === ' ') {
      i++;
    } else if (/\d/.test(c)) {
      const m = /^\d+(?:[.,]\d+)?/.exec(s.slice(i))!;
      const txt = m[0].replace(',', '.');
      const [ent, dec = ''] = txt.split('.');
      out.push({ t: 'num', v: rat(BigInt(ent! + dec), 10n ** BigInt(dec.length)), int: dec === '' });
      i += m[0].length;
    } else if ('+-*/^(){}'.includes(c)) {
      out.push({ t: 'op', v: c as '+' });
      i++;
    } else if (s.startsWith('\\frac', i)) {
      out.push({ t: 'frac' });
      i += 5;
    } else {
      return null;
    }
  }
  return out;
}

/* ----------------------------------------------------------------- parseur */

class Parser {
  private i = 0;
  constructor(private toks: Tok[]) {}
  private peek() {
    return this.toks[this.i];
  }
  private isOp(v: string) {
    const t = this.peek();
    return t?.t === 'op' && t.v === v;
  }
  private expectOp(v: string) {
    if (!this.isOp(v)) throw new Error(`« ${v} » attendu`);
    this.i++;
  }
  parseAll(): Rat {
    const v = this.expr();
    if (this.i !== this.toks.length) throw new Error('reste non analysé');
    return v;
  }
  private expr(): Rat {
    let v = this.term();
    for (;;) {
      if (this.isOp('+')) {
        this.i++;
        v = add(v, this.term());
      } else if (this.isOp('-')) {
        this.i++;
        v = sub(v, this.term());
      } else return v;
    }
  }
  private term(): Rat {
    let v = this.unary();
    for (;;) {
      if (this.isOp('*')) {
        this.i++;
        v = mul(v, this.unary());
      } else if (this.isOp('/')) {
        this.i++;
        v = div(v, this.unary());
      } else return v;
    }
  }
  private unary(): Rat {
    if (this.isOp('-')) {
      this.i++;
      const v = this.unary();
      return rat(-v.n, v.d);
    }
    if (this.isOp('+')) {
      this.i++;
      return this.unary();
    }
    return this.power();
  }
  private power(): Rat {
    const base = this.atom();
    if (!this.isOp('^')) return base;
    this.i++;
    let e: Rat;
    if (this.isOp('{')) {
      this.i++;
      e = this.expr();
      this.expectOp('}');
    } else {
      let neg = false;
      if (this.isOp('-')) {
        this.i++;
        neg = true;
      }
      const t = this.peek();
      if (t?.t !== 'num' || !t.int) throw new Error('exposant non entier');
      // En LaTeX, `2^10` = 2^1 puis 0 : exposant non délimité à plusieurs chiffres = ambigu.
      if (t.v.n > 9n) throw new Error('exposant ambigu');
      this.i++;
      e = neg ? rat(-t.v.n) : t.v;
    }
    if (e.d !== 1n) throw new Error('exposant non entier');
    if (base.n === 0n && e.n < 0n) throw new Error('division par zéro');
    return pow(base, e.n);
  }
  private atom(): Rat {
    const t = this.peek();
    if (!t) throw new Error('fin inattendue');
    if (t.t === 'num') {
      this.i++;
      return t.v;
    }
    if (t.t === 'frac') {
      this.i++;
      this.expectOp('{');
      const a = this.expr();
      this.expectOp('}');
      this.expectOp('{');
      const b = this.expr();
      this.expectOp('}');
      return div(a, b);
    }
    if (t.v === '(' || t.v === '{') {
      this.i++;
      const v = this.expr();
      this.expectOp(t.v === '(' ? ')' : '}');
      return v;
    }
    throw new Error('atome attendu');
  }
}

/** Évalue une expression (sans `$`). `null` si elle n'est pas analysable. */
export function evalExpression(src: string): Rat | null {
  try {
    const toks = tokenize(src);
    if (!toks || toks.length === 0) return null;
    return new Parser(toks).parseAll();
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------- contrôle */

/** Retire les délimiteurs LaTeX englobants ; `null` si le texte mélange plusieurs formules. */
function stripMath(s: string): string | null {
  const t = s.trim();
  const m = /^(?:\$\$([^$]*)\$\$|\$([^$]*)\$|\\\(([\s\S]*)\\\)|\\\[([\s\S]*)\\\])$/.exec(t);
  if (m) return (m[1] ?? m[2] ?? m[3] ?? m[4] ?? '').trim();
  return t.includes('$') ? null : t;
}

const PLACEHOLDER = /^(?:\?|\.{2,}|…|\\l?dots|\\cdots|\\square|\\boxed\{\??\})*$/;

/** Valeur attendue d'un énoncé (`a + b`, `a + b =`, `a + b = ?`), sinon `null`. */
export function enonceValue(enonce: string): Rat | null {
  const body = stripMath(enonce);
  if (body === null) return null;
  const [first, ...rest] = body.split('=');
  if (!rest.every((r) => PLACEHOLDER.test(r.replace(/\\[,;: ]|\s/g, '')))) return null;
  return evalExpression(first!);
}

/**
 * Compare énoncé et solution d'un exemple. Renvoie un message si les deux sont calculables et divergent,
 * `null` sinon (accord, ou non analysable).
 */
export function compareExemple(enonce: string, solution: string): string | null {
  const expected = enonceValue(enonce);
  if (!expected) return null;
  const body = stripMath(solution);
  if (body === null) return null;
  const segs = body.split('=').map((x) => evalExpression(x));
  const last = segs[segs.length - 1];
  if (!last) return null; // solution non analysable : on ne dit rien
  for (const v of segs) {
    if (v && !ratEquals(v, expected)) {
      return `l'énoncé vaut ${ratToString(expected)} mais la solution indique ${ratToString(v)}`;
    }
  }
  return null;
}

export function checkMathsCalculs(fiche: Fiche, file: string): Issue[] {
  if (fiche.matiere !== 'maths') return [];
  const issues: Issue[] = [];
  fiche.exemples.forEach((ex, i) => {
    const msg = compareExemple(ex.enonce, ex.solution);
    if (msg) issues.push({ file, path: `exemples.${i}.solution`, message: `calcul divergent : ${msg}`, severity: 'error' });
  });
  return issues;
}
