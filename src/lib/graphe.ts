/**
 * Graphe des fiches (prérequis / suites). Fonctions PURES : les fiches sont passées en paramètre.
 *
 * Exports :
 *  - prerequis(id, fiches): FicheResume[]          prérequis directs existants (ordre du YAML)
 *  - prerequisManquants(id, fiches): FicheId[]     ids cités mais sans fiche (fiche pas encore écrite)
 *  - suites(id, fiches): FicheResume[]             fiches dont `id` est prérequis direct (triées par titre)
 *  - voirAussi(id, fiches): FicheResume[]          fiches liées existantes
 *  - detecterCycles(fiches): FicheId[][]           cycles de prérequis (chaque cycle : a -> b -> ... -> a, a répété à la fin)
 */
import type { FicheId } from '../schemas/common';
import { ficheResume, type Fiche, type FicheResume } from '../schemas/fiche';

type Noeud = Pick<Fiche, 'id' | 'titre' | 'matiere' | 'dureeLecture' | 'prerequis' | 'voirAussi'>;

const parId = (fiches: readonly Noeud[]) => new Map(fiches.map((f) => [f.id, f]));

export function prerequis(id: FicheId, fiches: readonly Noeud[]): FicheResume[] {
  const idx = parId(fiches);
  return (idx.get(id)?.prerequis ?? []).flatMap((p) => {
    const f = idx.get(p);
    return f ? [ficheResume(f)] : [];
  });
}

export function prerequisManquants(id: FicheId, fiches: readonly Noeud[]): FicheId[] {
  const idx = parId(fiches);
  return (idx.get(id)?.prerequis ?? []).filter((p) => !idx.has(p));
}

export function suites(id: FicheId, fiches: readonly Noeud[]): FicheResume[] {
  return fiches
    .filter((f) => f.prerequis.includes(id))
    .map(ficheResume)
    .sort((a, b) => a.titre.localeCompare(b.titre, 'fr'));
}

export function voirAussi(id: FicheId, fiches: readonly Noeud[]): FicheResume[] {
  const idx = parId(fiches);
  return (idx.get(id)?.voirAussi ?? []).flatMap((p) => {
    const f = idx.get(p);
    return f ? [ficheResume(f)] : [];
  });
}

/**
 * Cycles dans le graphe des prérequis (parcours en profondeur). Chaque cycle n'est renvoyé qu'une
 * fois. Les prérequis sans fiche sont ignorés. Un auto-prérequis est un cycle de longueur 1.
 */
export function detecterCycles(fiches: readonly Noeud[]): FicheId[][] {
  const idx = parId(fiches);
  const etat = new Map<FicheId, 'en-cours' | 'fini'>();
  const cycles: FicheId[][] = [];
  const pile: FicheId[] = [];

  const visiter = (id: FicheId) => {
    etat.set(id, 'en-cours');
    pile.push(id);
    for (const p of idx.get(id)?.prerequis ?? []) {
      if (!idx.has(p)) continue;
      const e = etat.get(p);
      if (e === 'en-cours') cycles.push([...pile.slice(pile.indexOf(p)), p]);
      else if (e === undefined) visiter(p);
    }
    pile.pop();
    etat.set(id, 'fini');
  };

  for (const f of fiches) if (!etat.has(f.id)) visiter(f.id);
  return cycles;
}
