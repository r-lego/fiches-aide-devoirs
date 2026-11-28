/**
 * `pnpm content:coverage [--json] [--programme X --matiere Y --niveau Z] [--echantillon N] [--fixtures]`
 *
 * Couverture du référentiel par les fiches (tous statuts), par programme × matière × niveau × domaine.
 * --json : sortie JSON exacte `{ programmes: [{ programme, matiere, niveau, domaines: [{ domaine, items: [
 *          { itemId, intitule, couvert, fiches } ] }] }] }` (consommée par /generer-fiches).
 * --echantillon N : n'affiche que N fiches tirées au hasard parmi celles de statut `genere`
 *          (texte, ou tableau JSON `[{ id, titre, file }]` avec --json).
 */
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { flattenItems } from '../src/lib/programmes';
import { ORDRE_NIVEAUX, type Fiche, type Niveau } from '../src/schemas';
import { loadContent, parseCount, wantsFixtures, type ContentData } from './lib/load';

export interface CouvertureItem {
  itemId: string;
  intitule: string;
  couvert: boolean;
  fiches: string[];
}
export interface CouvertureDomaine {
  domaine: string;
  items: CouvertureItem[];
}
export interface CouvertureGroupe {
  programme: string;
  matiere: string;
  niveau: string;
  domaines: CouvertureDomaine[];
}
export interface Couverture {
  programmes: CouvertureGroupe[];
}
export interface Filtre {
  programme?: string;
  matiere?: string;
  niveau?: string;
}

export function computeCouverture(data: Pick<ContentData, 'referentiels' | 'fiches'>, filtre: Filtre = {}): Couverture {
  const ficheParItem = new Map<string, string[]>();
  for (const f of data.fiches) {
    for (const r of f.data.rattachements) {
      const list = ficheParItem.get(r) ?? [];
      if (!list.includes(f.data.id)) list.push(f.data.id);
      ficheParItem.set(r, list);
    }
  }
  const groupes = new Map<string, CouvertureGroupe>();
  const refs = [...data.referentiels].sort((a, b) => a.file.localeCompare(b.file));
  for (const r of refs) {
    if (filtre.programme && r.data.programme !== filtre.programme) continue;
    if (filtre.matiere && r.data.matiere !== filtre.matiere) continue;
    for (const item of flattenItems(r.data)) {
      if (filtre.niveau && item.niveau !== filtre.niveau) continue;
      const key = `${item.programme}|${item.matiere}|${item.niveau}`;
      let g = groupes.get(key);
      if (!g) {
        g = { programme: item.programme, matiere: item.matiere, niveau: item.niveau, domaines: [] };
        groupes.set(key, g);
      }
      let d = g.domaines.find((x) => x.domaine === item.domaine);
      if (!d) {
        d = { domaine: item.domaine, items: [] };
        g.domaines.push(d);
      }
      const fiches = ficheParItem.get(item.itemId) ?? [];
      d.items.push({ itemId: item.itemId, intitule: item.intitule, couvert: fiches.length > 0, fiches });
    }
  }
  const programmes = [...groupes.values()].sort(
    (a, b) =>
      a.programme.localeCompare(b.programme) ||
      a.matiere.localeCompare(b.matiere) ||
      (ORDRE_NIVEAUX[a.niveau as Niveau] ?? 9) - (ORDRE_NIVEAUX[b.niveau as Niveau] ?? 9),
  );
  return { programmes };
}

/** Tire `n` éléments au hasard sans remise (Fisher-Yates partiel). */
export function sample<T>(list: readonly T[], n: number, rng: () => number = Math.random): T[] {
  const a = [...list];
  const k = Math.min(n, a.length);
  for (let i = 0; i < k; i++) {
    const j = i + Math.floor(rng() * (a.length - i));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a.slice(0, k);
}

function formatText(cov: Couverture, statutParFiche: Map<string, Fiche['meta']['statut']>): string {
  const lines: string[] = [];
  let totalItems = 0;
  let totalCouverts = 0;
  for (const g of cov.programmes) {
    lines.push(`${g.programme} · ${g.matiere} · ${g.niveau}`);
    let gi = 0;
    let gc = 0;
    for (const d of g.domaines) {
      const couverts = d.items.filter((i) => i.couvert);
      const aRevoir = couverts.filter((i) => i.fiches.some((f) => statutParFiche.get(f) === 'a-revoir'));
      lines.push(
        `  ${d.domaine.padEnd(32)} ${String(d.items.length).padStart(3)} items  ${String(couverts.length).padStart(3)} couverts  ${String(aRevoir.length).padStart(3)} a-revoir`,
      );
      for (const i of d.items.filter((x) => !x.couvert)) lines.push(`      - sans fiche : ${i.itemId}`);
      gi += d.items.length;
      gc += couverts.length;
    }
    lines.push(`  => ${gc}/${gi} items couverts (${gi ? Math.round((100 * gc) / gi) : 0} %)`, '');
    totalItems += gi;
    totalCouverts += gc;
  }
  lines.push(
    cov.programmes.length === 0
      ? 'Aucun item de référentiel (rien de transcrit pour ce filtre).'
      : `Total : ${totalCouverts}/${totalItems} items couverts. (a-revoir = items couverts par au moins une fiche a-revoir)`,
  );
  return lines.join('\n');
}

function main() {
  const { values } = parseArgs({
    options: {
      json: { type: 'boolean', default: false },
      fixtures: { type: 'boolean', default: false },
      programme: { type: 'string' },
      matiere: { type: 'string' },
      niveau: { type: 'string' },
      echantillon: { type: 'string' },
    },
    allowPositionals: false,
  });
  const data = loadContent({ fixtures: wantsFixtures(values.fixtures) });
  const invalides = data.issues.filter((i) => i.severity === 'error');
  if (invalides.length > 0) {
    console.error(`Attention : ${invalides.length} erreur(s) de schéma ignorée(s) (voir pnpm content:check).`);
  }

  const n = parseCount(values.echantillon, '--echantillon');
  if (n !== undefined) {
    const picked = sample(
      data.fiches.filter((f) => f.data.meta.statut === 'genere'),
      n,
    ).map((f) => ({ id: f.data.id, titre: f.data.titre, file: f.file }));
    if (values.json) console.log(JSON.stringify(picked, null, 2));
    else if (picked.length === 0) console.log('Aucune fiche de statut « genere ».');
    else for (const p of picked) console.log(`${p.id}  ${p.titre}  (${p.file})`);
    return;
  }

  const cov = computeCouverture(data, {
    programme: values.programme,
    matiere: values.matiere,
    niveau: values.niveau,
  });
  if (values.json) console.log(JSON.stringify(cov, null, 2));
  else console.log(formatText(cov, new Map(data.fiches.map((f) => [f.data.id, f.data.meta.statut]))));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
