/**
 * Chargement de tout le contenu (hors Astro) : matieres.yaml, référentiels, fiches.
 * Valide chaque fichier avec les schémas Zod et produit des erreurs localisées (fichier + chemin du champ).
 * Les fixtures (`tests/fixtures/content/`) sont incluses avec `--fixtures` ou `FIXTURES=1`.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import type { ZodType } from 'zod';
import {
  matieresSchema,
  programmeMetaSchema,
  referentielSchema,
  ficheSchema,
  type Fiche,
  type Matiere,
  type ProgrammeMeta,
  type Referentiel,
} from '../../src/schemas';

export type Severity = 'error' | 'warning';
export interface Issue {
  /** Chemin du fichier, relatif à la racine du dépôt (séparateur `/`). */
  file: string;
  /** Chemin du champ dans le YAML (`exemples.1.solution`), vide si global au fichier. */
  path: string;
  message: string;
  severity: Severity;
}

export interface Loaded<T> {
  file: string;
  data: T;
}
export interface LoadedRef extends Loaded<Referentiel> {
  /** Nom du dossier du programme et nom du fichier (sans `.yaml`). */
  dir: string;
  name: string;
}
export interface LoadedMeta extends Loaded<ProgrammeMeta> {
  dir: string;
}
export interface LoadedFiche extends Loaded<Fiche> {
  /** Dossier (matière) et nom de fichier (slug, sans `.yaml`), déduits du chemin. `null` si l'emplacement est inattendu. */
  location: { matiere: string; slug: string } | null;
}

export interface ContentData {
  matieres: Matiere[];
  programmes: LoadedMeta[];
  referentiels: LoadedRef[];
  fiches: LoadedFiche[];
  /** Fichiers de fiche présents mais illisibles ou invalides (pour `--fiche`). */
  fichiersFicheInvalides: string[];
  /** Problèmes de lecture / validation de schéma. */
  issues: Issue[];
}

export const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url));

export interface LoadOptions {
  fixtures?: boolean;
  root?: string;
}

export const wantsFixtures = (flag: boolean | undefined): boolean =>
  Boolean(flag) || process.env.FIXTURES === '1' || process.env.FIXTURES === 'true';

const toPosix = (p: string) => p.split(sep).join('/');

function walkYaml(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walkYaml(full));
    else if (name.endsWith('.yaml') || name.endsWith('.yml')) out.push(full);
  }
  return out;
}

/** Valide `raw` avec `schema` ; ajoute une issue par problème Zod. Renvoie la donnée ou `null`. */
export function validate<T>(schema: ZodType<T>, raw: unknown, file: string, issues: Issue[]): T | null {
  const res = schema.safeParse(raw);
  if (res.success) return res.data;
  for (const i of res.error.issues) {
    let message = i.message;
    if (i.code === 'unrecognized_keys') message += ` (${(i as unknown as { keys: string[] }).keys.join(', ')})`;
    issues.push({ file, path: i.path.map(String).join('.'), message, severity: 'error' });
  }
  return null;
}

function readYaml(abs: string, file: string, issues: Issue[]): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: parse(readFileSync(abs, 'utf8')) };
  } catch (e) {
    const msg = e instanceof Error ? e.message.split('\n')[0]! : String(e);
    issues.push({ file, path: '', message: `YAML illisible : ${msg}`, severity: 'error' });
    return { ok: false };
  }
}

export function loadContent(opts: LoadOptions = {}): ContentData {
  const root = opts.root ?? REPO_ROOT;
  const roots = [join(root, 'content')];
  if (opts.fixtures) roots.push(join(root, 'tests', 'fixtures', 'content'));
  const rel = (abs: string) => toPosix(relative(root, abs));

  const data: ContentData = {
    matieres: [],
    programmes: [],
    referentiels: [],
    fiches: [],
    fichiersFicheInvalides: [],
    issues: [],
  };
  const { issues } = data;

  // matieres.yaml (racine principale uniquement)
  const matFile = join(roots[0]!, 'matieres.yaml');
  if (!existsSync(matFile)) {
    issues.push({ file: rel(matFile), path: '', message: 'fichier manquant', severity: 'error' });
  } else {
    const r = readYaml(matFile, rel(matFile), issues);
    if (r.ok) {
      const m = validate(matieresSchema, r.value, rel(matFile), issues);
      if (m) data.matieres = m;
    }
  }

  for (const base of roots) {
    // référentiels
    const refRoot = join(base, 'referentiels');
    if (existsSync(refRoot)) {
      for (const dir of readdirSync(refRoot).sort()) {
        const dirAbs = join(refRoot, dir);
        if (!statSync(dirAbs).isDirectory()) continue;
        for (const abs of walkYaml(dirAbs)) {
          const file = rel(abs);
          const name = basename(abs).replace(/\.ya?ml$/, '');
          const r = readYaml(abs, file, issues);
          if (!r.ok) continue;
          if (name === 'meta') {
            const d = validate(programmeMetaSchema, r.value, file, issues);
            if (d) data.programmes.push({ file, data: d, dir });
          } else {
            const d = validate(referentielSchema, r.value, file, issues);
            if (d) data.referentiels.push({ file, data: d, dir, name });
          }
        }
      }
    }
    // fiches
    const fichesRoot = join(base, 'fiches');
    for (const abs of walkYaml(fichesRoot)) {
      const file = rel(abs);
      const parts = toPosix(relative(fichesRoot, abs)).replace(/\.ya?ml$/, '').split('/');
      const location = parts.length === 2 ? { matiere: parts[0]!, slug: parts[1]! } : null;
      const r = readYaml(abs, file, issues);
      if (!r.ok) {
        data.fichiersFicheInvalides.push(file);
        continue;
      }
      const d = validate(ficheSchema, r.value, file, issues);
      if (d) data.fiches.push({ file, data: d, location });
      else data.fichiersFicheInvalides.push(file);
    }
  }
  return data;
}

/** Affichage groupé par fichier. Renvoie le texte. */
export function formatIssues(issues: readonly Issue[]): string {
  const byFile = new Map<string, Issue[]>();
  for (const i of issues) {
    const list = byFile.get(i.file) ?? [];
    list.push(i);
    byFile.set(i.file, list);
  }
  const lines: string[] = [];
  for (const file of [...byFile.keys()].sort()) {
    lines.push(file);
    const list = [...byFile.get(file)!].sort((a, b) =>
      a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1,
    );
    for (const i of list) {
      const tag = i.severity === 'error' ? 'erreur ' : 'avert. ';
      lines.push(`  ${tag} ${i.path ? i.path + ' : ' : ''}${i.message}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

/** Entier positif ou nul issu d'une option de ligne de commande ; `undefined` si absente. */
export function parseCount(v: string | undefined, name: string): number | undefined {
  if (v === undefined) return undefined;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0) {
    console.error(`Valeur invalide pour ${name} : ${v}`);
    process.exit(2);
  }
  return n;
}
