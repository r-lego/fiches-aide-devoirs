/**
 * `pnpm content:diff <ancienProgramme> <nouveauProgramme> [--matiere X] [--json] [--fixtures]`
 *
 * Compare deux versions de programme (items de niveau 1) :
 *  - ajoutés / supprimés ;
 *  - changés de niveau ;
 *  - intitulé modifié ;
 * Rapprochement par id local (même matière) puis par similarité d'intitulé (seuil `SEUIL_SIMILARITE`).
 * Liste enfin les fiches impactées (rattachées à un item supprimé, déplacé ou dont l'intitulé change).
 */
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { flattenItems } from '../src/lib/programmes';
import type { ItemResolu } from '../src/schemas';
import { loadContent, wantsFixtures, type ContentData } from './lib/load';

export const SEUIL_SIMILARITE = 0.6;

export interface ItemLite {
  itemId: string;
  id: string;
  matiere: string;
  niveau: string;
  domaine: string;
  intitule: string;
}
export const lite = (i: ItemResolu): ItemLite => ({
  itemId: i.itemId,
  id: i.id,
  matiere: i.matiere,
  niveau: i.niveau,
  domaine: i.domaine,
  intitule: i.intitule,
});

export interface Correspondance {
  ancien: ItemLite;
  nouveau: ItemLite;
  par: 'id' | 'similarite';
  score: number;
  niveauChange: boolean;
  intituleModifie: boolean;
}
export interface DiffResult {
  ajoutes: ItemLite[];
  supprimes: ItemLite[];
  changesDeNiveau: Correspondance[];
  intituleModifie: Correspondance[];
  /** Appariés, sans aucun changement de niveau ni d'intitulé. */
  inchanges: Correspondance[];
}

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** Coefficient de Dice sur les bigrammes de caractères des intitulés normalisés (0..1). */
export function similarite(a: string, b: string): number {
  const x = norm(a);
  const y = norm(b);
  if (x === y) return 1;
  if (x.length < 2 || y.length < 2) return 0;
  const grams = (s: string) => {
    const m = new Map<string, number>();
    for (let i = 0; i < s.length - 1; i++) m.set(s.slice(i, i + 2), (m.get(s.slice(i, i + 2)) ?? 0) + 1);
    return m;
  };
  const gx = grams(x);
  const gy = grams(y);
  let common = 0;
  for (const [g, c] of gx) common += Math.min(c, gy.get(g) ?? 0);
  return (2 * common) / (x.length - 1 + (y.length - 1));
}

export function diffItems(anciens: readonly ItemLite[], nouveaux: readonly ItemLite[], seuil = SEUIL_SIMILARITE): DiffResult {
  const pairs: Correspondance[] = [];
  const mk = (ancien: ItemLite, nouveau: ItemLite, par: 'id' | 'similarite', score: number): Correspondance => ({
    ancien,
    nouveau,
    par,
    score,
    niveauChange: ancien.niveau !== nouveau.niveau,
    intituleModifie: ancien.intitule.trim() !== nouveau.intitule.trim(),
  });

  const restantsAnciens = new Set(anciens);
  const restantsNouveaux = new Set(nouveaux);

  // 1. même id local dans la même matière (priorité au même niveau)
  for (const a of anciens) {
    const candidats = [...restantsNouveaux].filter((n) => n.matiere === a.matiere && n.id === a.id);
    const n = candidats.find((c) => c.niveau === a.niveau) ?? candidats[0];
    if (!n) continue;
    pairs.push(mk(a, n, 'id', 1));
    restantsAnciens.delete(a);
    restantsNouveaux.delete(n);
  }

  // 2. similarité d'intitulé, appariement glouton par meilleur score
  const cands: { a: ItemLite; n: ItemLite; s: number }[] = [];
  for (const a of restantsAnciens) {
    for (const n of restantsNouveaux) {
      if (a.matiere !== n.matiere) continue;
      const s = similarite(a.intitule, n.intitule);
      if (s >= seuil) cands.push({ a, n, s });
    }
  }
  cands.sort((p, q) => q.s - p.s || p.a.itemId.localeCompare(q.a.itemId));
  for (const { a, n, s } of cands) {
    if (!restantsAnciens.has(a) || !restantsNouveaux.has(n)) continue;
    pairs.push(mk(a, n, 'similarite', Math.round(s * 100) / 100));
    restantsAnciens.delete(a);
    restantsNouveaux.delete(n);
  }

  return {
    ajoutes: [...restantsNouveaux],
    supprimes: [...restantsAnciens],
    changesDeNiveau: pairs.filter((p) => p.niveauChange),
    intituleModifie: pairs.filter((p) => p.intituleModifie),
    inchanges: pairs.filter((p) => !p.niveauChange && !p.intituleModifie),
  };
}

export interface FicheImpactee {
  fiche: string;
  titre: string;
  statut: string;
  items: { itemId: string; raison: 'supprime' | 'niveau-change' | 'intitule-modifie'; correspondant?: string }[];
}

export function fichesImpactees(diff: DiffResult, fiches: ContentData['fiches']): FicheImpactee[] {
  const raisons = new Map<string, FicheImpactee['items'][number]>();
  for (const i of diff.supprimes) raisons.set(i.itemId, { itemId: i.itemId, raison: 'supprime' });
  for (const p of diff.intituleModifie) {
    raisons.set(p.ancien.itemId, { itemId: p.ancien.itemId, raison: 'intitule-modifie', correspondant: p.nouveau.itemId });
  }
  for (const p of diff.changesDeNiveau) {
    raisons.set(p.ancien.itemId, { itemId: p.ancien.itemId, raison: 'niveau-change', correspondant: p.nouveau.itemId });
  }
  const out: FicheImpactee[] = [];
  for (const f of fiches) {
    const items = f.data.rattachements.flatMap((r) => (raisons.has(r) ? [raisons.get(r)!] : []));
    if (items.length > 0) out.push({ fiche: f.data.id, titre: f.data.titre, statut: f.data.meta.statut, items });
  }
  return out.sort((a, b) => a.fiche.localeCompare(b.fiche));
}

function itemsDe(data: ContentData, programme: string, matiere?: string): ItemLite[] {
  return data.referentiels
    .filter((r) => r.data.programme === programme && (!matiere || r.data.matiere === matiere))
    .flatMap((r) => flattenItems(r.data).map(lite));
}

function formatText(ancien: string, nouveau: string, diff: DiffResult, impactees: FicheImpactee[]): string {
  const L: string[] = [`Diff ${ancien} → ${nouveau}`, ''];
  const sec = (titre: string, lignes: string[]) => {
    L.push(`${titre} (${lignes.length})`);
    for (const l of lignes) L.push(`  ${l}`);
    L.push('');
  };
  sec('Items ajoutés', diff.ajoutes.map((i) => `+ ${i.itemId}  « ${i.intitule} »`));
  sec('Items supprimés', diff.supprimes.map((i) => `- ${i.itemId}  « ${i.intitule} »`));
  sec(
    'Changés de niveau',
    diff.changesDeNiveau.map((p) => `${p.ancien.itemId} (${p.ancien.niveau}) → ${p.nouveau.itemId} (${p.nouveau.niveau})  [${p.par}${p.par === 'similarite' ? ' ' + p.score : ''}]`),
  );
  sec(
    'Intitulé modifié',
    diff.intituleModifie.flatMap((p) => [
      `${p.ancien.itemId} → ${p.nouveau.itemId}  [${p.par}${p.par === 'similarite' ? ' ' + p.score : ''}]`,
      `    avant : « ${p.ancien.intitule} »`,
      `    après : « ${p.nouveau.intitule} »`,
    ]),
  );
  L.push(`Inchangés : ${diff.inchanges.length}`, '');
  sec(
    'Fiches impactées',
    impactees.flatMap((f) => [
      `${f.fiche} [${f.statut}]`,
      ...f.items.map((i) => `    ${i.raison} : ${i.itemId}${i.correspondant ? ' → ' + i.correspondant : ''}`),
    ]),
  );
  return L.join('\n');
}

function main() {
  const { values, positionals } = parseArgs({
    options: {
      matiere: { type: 'string' },
      json: { type: 'boolean', default: false },
      fixtures: { type: 'boolean', default: false },
    },
    allowPositionals: true,
  });
  if (positionals.length !== 2) {
    console.error('Usage : pnpm content:diff <ancienProgramme> <nouveauProgramme> [--matiere X] [--json] [--fixtures]');
    process.exit(2);
  }
  const [ancien, nouveau] = positionals as [string, string];
  const data = loadContent({ fixtures: wantsFixtures(values.fixtures) });
  for (const p of [ancien, nouveau]) {
    if (!data.referentiels.some((r) => r.data.programme === p)) {
      console.error(`Aucun référentiel transcrit pour le programme « ${p} ». Programmes connus : ${[...new Set(data.referentiels.map((r) => r.data.programme))].join(', ') || '(aucun)'}`);
      process.exit(2);
    }
  }
  const diff = diffItems(itemsDe(data, ancien, values.matiere), itemsDe(data, nouveau, values.matiere));
  const impactees = fichesImpactees(diff, data.fiches);
  if (values.json) console.log(JSON.stringify({ ancien, nouveau, ...diff, fichesImpactees: impactees }, null, 2));
  else console.log(formatText(ancien, nouveau, diff, impactees));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
