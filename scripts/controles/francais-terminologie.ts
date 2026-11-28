/**
 * Contrôle déterministe : terminologie grammaticale des fiches de français.
 *
 * Lit la liste « terme à éviter → terme officiel » de `docs/terminologie-grammaticale.md`
 * (lignes `- terme à éviter → terme officiel`). Si le fichier est absent : aucun contrôle.
 * Signale (avertissement) les termes à éviter trouvés comme mots entiers, sans tenir compte de la casse.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Fiche } from '../../src/schemas';
import { REPO_ROOT, type Issue } from '../lib/load';

export interface Terme {
  aEviter: string;
  officiel: string;
}

export const TERMINOLOGIE_FILE = 'docs/terminologie-grammaticale.md';

const clean = (s: string) =>
  s
    .replace(/[`*_]/g, '')
    .replace(/^["«“'\s]+|["»”'\s]+$/g, '')
    .trim();

/** Extrait les paires de lignes `- avoid → official` (ou `->`). */
export function parseTermes(markdown: string): Terme[] {
  const out: Terme[] = [];
  for (const line of markdown.split(/\r?\n/)) {
    const m = /^\s*[-*]\s+(.+?)\s*(?:→|->)\s*(.+?)\s*$/.exec(line);
    if (!m) continue;
    const officiel = clean(m[2]!);
    for (const alt of m[1]!.split(/\s+\/\s+/)) {
      const aEviter = clean(alt);
      if (aEviter && officiel) out.push({ aEviter, officiel });
    }
  }
  return out;
}

export function loadTermes(root: string = REPO_ROOT): Terme[] {
  const abs = join(root, TERMINOLOGIE_FILE);
  return existsSync(abs) ? parseTermes(readFileSync(abs, 'utf8')) : [];
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const termeRegExp = (t: string) => new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(t)}(?![\\p{L}\\p{N}])`, 'iu');

const SKIP_KEYS = new Set(['id', 'matiere', 'rattachements', 'prerequis', 'voirAussi', 'meta']);

function* strings(v: unknown, path: string[]): Generator<[string, string]> {
  if (typeof v === 'string') yield [path.join('.'), v];
  else if (Array.isArray(v)) for (let i = 0; i < v.length; i++) yield* strings(v[i], [...path, String(i)]);
  else if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v)) if (!(path.length === 0 && SKIP_KEYS.has(k))) yield* strings(x, [...path, k]);
  }
}

export function checkTerminologie(fiche: Fiche, file: string, termes: readonly Terme[]): Issue[] {
  if (fiche.matiere !== 'francais' || termes.length === 0) return [];
  const issues: Issue[] = [];
  const res = termes.map((t) => ({ t, re: termeRegExp(t.aEviter) }));
  for (const [path, text] of strings(fiche, [])) {
    for (const { t, re } of res) {
      if (re.test(text)) {
        issues.push({
          file,
          path,
          message: `terminologie : « ${t.aEviter} » est à éviter, utiliser « ${t.officiel} »`,
          severity: 'warning',
        });
      }
    }
  }
  return issues;
}
