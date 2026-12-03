/**
 * Vérifications inter-fichiers de `content:check` (fonctions pures sur des données déjà chargées).
 */
import { flattenItems } from '../../src/lib/programmes';
import { collectFigures } from '../../src/lib/figures/collect';
import { figureAvertissements, validateFigure } from '../../src/lib/figures/validate';
import { checkMathsCalculs } from '../controles/maths-calculs';
import { checkTerminologie, type Terme } from '../controles/francais-terminologie';
import type { ContentData, Issue } from './load';

export const COMPRENDRE_MIN_MOTS = 80;
export const COMPRENDRE_MAX_MOTS = 250;
export const MAX_FIGURES_RECOMMANDE = 4;

export const countWords = (s: string): number => s.split(/\s+/).filter(Boolean).length;

/**
 * Cycles d'un graphe orienté (id -> ids). Renvoie chaque cycle une fois, sous forme de chemin
 * fermé `[a, b, c, a]`. Les arêtes vers des nœuds absents du graphe sont ignorées.
 */
export function findCycles(graph: ReadonlyMap<string, readonly string[]>): string[][] {
  const cycles: string[][] = [];
  const state = new Map<string, 1 | 2>(); // 1 = en cours, 2 = terminé
  const stack: string[] = [];
  const visit = (n: string) => {
    state.set(n, 1);
    stack.push(n);
    for (const m of graph.get(n) ?? []) {
      if (!graph.has(m)) continue;
      const s = state.get(m);
      if (s === 1) cycles.push([...stack.slice(stack.indexOf(m)), m]);
      else if (s === undefined) visit(m);
    }
    stack.pop();
    state.set(n, 2);
  };
  for (const n of [...graph.keys()].sort()) if (!state.has(n)) visit(n);
  return cycles;
}

export interface CheckOptions {
  termes?: readonly Terme[];
}

export function checkContent(data: ContentData, opts: CheckOptions = {}): Issue[] {
  const issues: Issue[] = [];
  const err = (file: string, path: string, message: string) => issues.push({ file, path, message, severity: 'error' });
  const warn = (file: string, path: string, message: string) => issues.push({ file, path, message, severity: 'warning' });

  const matiereIds = new Set(data.matieres.map((m) => m.id));

  /* ---------------------------------------------------------- programmes (meta) */
  const metaById = new Map<string, (typeof data.programmes)[number]>();
  for (const p of data.programmes) {
    if (p.data.id !== p.dir) err(p.file, 'id', `l'id « ${p.data.id} » doit être égal au nom du dossier « ${p.dir} »`);
    if (metaById.has(p.data.id)) err(p.file, 'id', `programme en double : ${p.data.id} (déjà dans ${metaById.get(p.data.id)!.file})`);
    else metaById.set(p.data.id, p);
    p.data.matieres.forEach((m, i) => {
      if (matiereIds.size > 0 && !matiereIds.has(m)) err(p.file, `matieres.${i}`, `matière inconnue : ${m}`);
    });
    const withRef = new Set(data.referentiels.filter((r) => r.data.programme === p.data.id).map((r) => r.data.matiere));
    for (const m of p.data.matieres) {
      if (!withRef.has(m)) warn(p.file, 'matieres', `aucun référentiel ${m}.yaml transcrit pour ${p.data.id}`);
    }
  }

  /* -------------------------------------------------------------- référentiels */
  const seenRef = new Map<string, string>();
  /** itemId complet -> fichier */
  const itemFile = new Map<string, string>();
  /** ids de sous-items (non rattachables) */
  const sousItemIds = new Set<string>();
  for (const r of data.referentiels) {
    const { programme, matiere } = r.data;
    if (programme !== r.dir) err(r.file, 'programme', `« ${programme} » doit être égal au nom du dossier « ${r.dir} »`);
    if (matiere !== r.name) err(r.file, 'matiere', `« ${matiere} » doit être égal au nom du fichier « ${r.name}.yaml »`);
    const key = `${programme}/${matiere}`;
    if (seenRef.has(key)) err(r.file, '', `référentiel en double pour ${key} (déjà dans ${seenRef.get(key)})`);
    else seenRef.set(key, r.file);
    if (matiereIds.size > 0 && !matiereIds.has(matiere)) err(r.file, 'matiere', `matière inconnue : ${matiere}`);

    const meta = metaById.get(programme);
    if (!meta) err(r.file, 'programme', `pas de meta.yaml pour le programme ${programme}`);
    else {
      if (!meta.data.matieres.includes(matiere)) {
        err(r.file, 'matiere', `${matiere} n'est pas listée dans matieres de ${meta.file}`);
      }
      r.data.niveaux.forEach((n, ni) => {
        if (!meta.data.applications.some((a) => a.niveau === n.niveau)) {
          warn(r.file, `niveaux.${ni}.niveau`, `le niveau ${n.niveau} n'a pas d'application dans ${meta.file}`);
        }
      });
    }

    // unicité des ids d'items par (programme, matière, niveau) ; un item dans un seul domaine
    r.data.niveaux.forEach((n, ni) => {
      const seen = new Map<string, string>(); // id local -> domaine
      n.domaines.forEach((d, di) => {
        d.items.forEach((it, ii) => {
          for (const [loc, id, isSub] of [
            [`niveaux.${ni}.domaines.${di}.items.${ii}`, it.id, false] as const,
            ...it.sousItems.map(
              (s, si) => [`niveaux.${ni}.domaines.${di}.items.${ii}.sousItems.${si}`, s.id, true] as const,
            ),
          ]) {
            const prev = seen.get(id);
            if (prev !== undefined) {
              err(
                r.file,
                `${loc}.id`,
                prev === d.id
                  ? `id d'item en double : ${id} (niveau ${n.niveau}, domaine ${d.id})`
                  : `l'item ${id} apparaît dans deux domaines (${prev} et ${d.id}, niveau ${n.niveau})`,
              );
            } else seen.set(id, d.id);
            const full = `${programme}.${matiere}.${n.niveau}.${d.id}.${id}`;
            if (isSub) sousItemIds.add(full);
            else itemFile.set(full, r.file);
          }
        });
      });
    });
  }

  /* ---------------------------------------------------------------- applications */
  const byMN = new Map<string, { programme: string; debut: string; fin: string; file: string }[]>();
  for (const p of data.programmes) {
    for (const m of p.data.matieres) {
      for (const a of p.data.applications) {
        const k = `${m}/${a.niveau}`;
        const list = byMN.get(k) ?? [];
        list.push({ programme: p.data.id, debut: a.debut, fin: a.fin ?? '9999-12-31', file: p.file });
        byMN.set(k, list);
      }
    }
  }
  for (const [k, list] of byMN) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i]!;
        const b = list[j]!;
        if (a.programme === b.programme) continue;
        if (a.debut <= b.fin && b.debut <= a.fin) {
          err(
            b.file,
            'applications',
            `chevauchement pour ${k} entre ${a.programme} (${a.debut} → ${a.fin === '9999-12-31' ? '…' : a.fin}) et ${b.programme} (${b.debut} → ${b.fin === '9999-12-31' ? '…' : b.fin})`,
          );
        }
      }
    }
  }

  /* ---------------------------------------------------------------------- fiches */
  const ficheById = new Map<string, (typeof data.fiches)[number]>();
  for (const f of data.fiches) {
    const { id } = f.data;
    const prev = ficheById.get(id);
    if (prev) err(f.file, 'id', `id de fiche en double : ${id} (déjà dans ${prev.file})`);
    else ficheById.set(id, f);
  }
  const knownItems = new Set<string>(
    data.referentiels.flatMap((r) => flattenItems(r.data).map((i) => i.itemId as string)),
  );
  const programmeIds = new Set(data.referentiels.map((r) => r.data.programme));

  for (const f of data.fiches) {
    const fiche = f.data;
    if (!f.location) {
      err(f.file, '', `emplacement attendu : fiches/{matiere}/{slug}.yaml`);
    } else if (`${f.location.matiere}/${f.location.slug}` !== fiche.id) {
      err(f.file, 'id', `l'id « ${fiche.id} » doit correspondre au chemin du fichier (${f.location.matiere}/${f.location.slug}.yaml)`);
    }
    if (matiereIds.size > 0 && !matiereIds.has(fiche.matiere)) err(f.file, 'matiere', `matière inconnue : ${fiche.matiere}`);

    fiche.rattachements.forEach((r, i) => {
      const path = `rattachements.${i}`;
      if (knownItems.has(r)) {
        const m = r.split('.')[1];
        if (m !== fiche.matiere) err(f.file, path, `l'item ${r} est de la matière ${m}, la fiche est en ${fiche.matiere}`);
      } else if (sousItemIds.has(r)) {
        err(f.file, path, `${r} est un sous-item : une fiche se rattache à un item de niveau 1`);
      } else {
        const prog = r.split('.')[0]!;
        err(
          f.file,
          path,
          programmeIds.has(prog) ? `item inexistant dans le référentiel : ${r}` : `programme sans référentiel (${prog}) : ${r}`,
        );
      }
    });

    for (const key of ['prerequis', 'voirAussi'] as const) {
      fiche[key].forEach((ref, i) => {
        if (ref === fiche.id) err(f.file, `${key}.${i}`, `la fiche se référence elle-même`);
        else if (!ficheById.has(ref)) warn(f.file, `${key}.${i}`, `fiche inexistante (pas encore écrite ?) : ${ref}`);
      });
    }

    const mots = countWords(fiche.comprendre);
    if (mots < COMPRENDRE_MIN_MOTS || mots > COMPRENDRE_MAX_MOTS) {
      warn(f.file, 'comprendre', `${mots} mots (recommandé : ${COMPRENDRE_MIN_MOTS}-${COMPRENDRE_MAX_MOTS})`);
    }

    // figures : cohérence de chaque spécification (déjà bloquée par le schéma ; filet de sécurité) et nombre total
    const figures = collectFigures(fiche);
    for (const fig of figures) {
      const incoh = validateFigure(fig.spec);
      for (const m of incoh) err(f.file, fig.path, `figure incohérente : ${m}`);
      if (incoh.length === 0) for (const m of figureAvertissements(fig.spec)) warn(f.file, fig.path, `figure : ${m}`);
    }
    if (figures.length > MAX_FIGURES_RECOMMANDE) {
      warn(f.file, 'figures', `${figures.length} figures (recommandé : ${MAX_FIGURES_RECOMMANDE} au plus, 1 à 3 en général)`);
    }

    issues.push(...checkMathsCalculs(fiche, f.file));
    issues.push(...checkTerminologie(fiche, f.file, opts.termes ?? []));
  }

  // cycles de prérequis
  const graph = new Map<string, string[]>(data.fiches.map((f) => [f.data.id, f.data.prerequis]));
  for (const cycle of findCycles(graph)) {
    const file = ficheById.get(cycle[0]!)!.file;
    err(file, 'prerequis', `cycle de prérequis : ${cycle.join(' → ')}`);
  }

  return issues;
}

/**
 * Restreint les problèmes à une fiche et à ses références (fiches prérequises / voir aussi existantes,
 * référentiels de ses rattachements). `target` : id de fiche. `null` si la fiche est introuvable.
 */
export function issuesForFiche(data: ContentData, all: readonly Issue[], target: string): Issue[] | null {
  const suffix = `/fiches/${target}.yaml`;
  const loaded = data.fiches.find((f) => f.data.id === target || f.file.endsWith(suffix));
  const invalid = data.fichiersFicheInvalides.filter((f) => f.endsWith(suffix));
  if (!loaded && invalid.length === 0) return null;
  const files = new Set<string>(invalid);
  if (loaded) {
    files.add(loaded.file);
    const { data: fiche } = loaded;
    for (const id of [...fiche.prerequis, ...fiche.voirAussi]) {
      const ref = data.fiches.find((f) => f.data.id === id);
      if (ref) files.add(ref.file);
    }
    for (const r of fiche.rattachements) {
      const [programme, matiere] = r.split('.');
      for (const ref of data.referentiels) {
        if (ref.data.programme === programme && ref.data.matiere === matiere) files.add(ref.file);
      }
    }
  }
  return all.filter((i) => files.has(i.file));
}
