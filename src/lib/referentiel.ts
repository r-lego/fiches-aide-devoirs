/**
 * Résolution des items d'un niveau/matière/année pour les pages (WP4). Fonctions PURES : les
 * données sont passées en paramètre (les pages les obtiennent via `src/lib/data.ts`).
 *
 * Exports :
 *  - resoudreNiveauMatiere({niveau, matiere, annee, programmes, referentiels, fiches}): VueNiveauMatiere
 *  - anneesAGenerer(programmes, now?): AnneeScolaire[]    années pour lesquelles on génère `/[annee]/...`
 *  - niveauxDeFiche(fiche): Niveau[]                      niveaux déduits des rattachements
 *  - itemsDeFiche(fiche, referentiels): ItemResolu[]      items rattachés présents dans les référentiels
 *  - programmeDeFiche(fiche, programmes): ProgrammeMeta | null
 *  - anneePourProgramme(niveau, matiere, programmeId, programmes, now?): AnneeScolaire | null
 *  - types VueNiveauMatiere, VueDomaine, VueItem
 */
import { NIVEAUX, ORDRE_NIVEAUX, type AnneeScolaire, type MatiereId, type Niveau } from '../schemas/common';
import type { Fiche } from '../schemas/fiche';
import type { ItemResolu, ProgrammeMeta, Referentiel } from '../schemas/referentiel';
import { anneeCourante, anneesDisponibles, debutAnnee, flattenItems, programmeEnVigueur } from './programmes';

export interface VueItem {
  item: ItemResolu;
  fiches: Fiche[];
}
export interface VueDomaine {
  id: string;
  intitule: string;
  sousTitre: string | null;
  items: VueItem[];
}
export interface VueNiveauMatiere {
  programme: ProgrammeMeta | null;
  /** null = programme connu mais référentiel pas (encore) transcrit pour ce niveau/matière. */
  domaines: VueDomaine[] | null;
}

export function resoudreNiveauMatiere(args: {
  niveau: Niveau;
  matiere: MatiereId;
  annee: AnneeScolaire;
  programmes: readonly ProgrammeMeta[];
  referentiels: readonly Referentiel[];
  fiches: readonly Fiche[];
}): VueNiveauMatiere {
  const { niveau, matiere, annee, programmes, referentiels, fiches } = args;
  const programme = programmeEnVigueur(niveau, matiere, annee, programmes);
  if (!programme) return { programme: null, domaines: null };

  const ref = referentiels.find((r) => r.programme === programme.id && r.matiere === matiere);
  const niveauRef = ref?.niveaux.find((n) => n.niveau === niveau);
  if (!ref || !niveauRef) return { programme, domaines: null };

  const items = flattenItems(ref).filter((i) => i.niveau === niveau);
  const domaines = niveauRef.domaines.map(
    (d): VueDomaine => ({
      id: d.id,
      intitule: d.intitule,
      sousTitre: d.sousTitre ?? null,
      items: items
        .filter((i) => i.domaine === d.id)
        .map((item) => ({ item, fiches: fiches.filter((f) => f.rattachements.includes(item.itemId)) })),
    }),
  );
  return { programme, domaines };
}

/**
 * Années pour lesquelles on génère `/[annee]/[niveau]/[matiere]/` : `anneesDisponibles()` (fenêtre
 * [courante-1, courante+2]) + l'année de chaque application d'un programme qui n'est joignable par
 * aucune de ces années (ex. le programme fixture `test-c0-2000`). En production tous les
 * programmes sont joignables : le résultat est alors identique à `anneesDisponibles()`.
 */
export function anneesAGenerer(programmes: readonly ProgrammeMeta[], now: Date = new Date()): AnneeScolaire[] {
  const dispo = anneesDisponibles(programmes, now);
  const set = new Set<AnneeScolaire>(dispo);
  for (const p of programmes) {
    const joignable = p.applications.some((a) =>
      dispo.some((an) => {
        const rentree = debutAnnee(an);
        return a.debut <= rentree && (a.fin === undefined || a.fin >= rentree);
      }),
    );
    if (joignable) continue;
    for (const a of p.applications) {
      const mois = Number(String(a.debut).slice(5, 7));
      const y = Number(String(a.debut).slice(0, 4)) - (mois >= 9 ? 0 : 1);
      set.add(`${y}-${y + 1}` as AnneeScolaire);
    }
  }
  return [...set].sort();
}

export function niveauxDeFiche(fiche: Pick<Fiche, 'rattachements'>): Niveau[] {
  const set = new Set<Niveau>();
  for (const r of fiche.rattachements) {
    const n = r.split('.')[2] as Niveau;
    if ((NIVEAUX as readonly string[]).includes(n)) set.add(n);
  }
  return [...set].sort((a, b) => ORDRE_NIVEAUX[a] - ORDRE_NIVEAUX[b]);
}

export function itemsDeFiche(fiche: Pick<Fiche, 'rattachements'>, referentiels: readonly Referentiel[]): ItemResolu[] {
  const tous = referentiels.flatMap(flattenItems);
  return fiche.rattachements.flatMap((id) => {
    const it = tous.find((i) => i.itemId === id);
    return it ? [it] : [];
  });
}

export function programmeDeFiche(
  fiche: Pick<Fiche, 'rattachements'>,
  programmes: readonly ProgrammeMeta[],
): ProgrammeMeta | null {
  const id = fiche.rattachements[0]?.split('.')[0];
  return programmes.find((p) => p.id === id) ?? null;
}

/**
 * Année (parmi `anneesAGenerer`) à utiliser pour afficher le programme `programmeId` d'un
 * niveau/matière : l'année courante si ce programme y est en vigueur, sinon la première année
 * générée où il l'est. null si introuvable.
 */
export function anneePourProgramme(
  niveau: Niveau,
  matiere: MatiereId,
  programmeId: string,
  programmes: readonly ProgrammeMeta[],
  now: Date = new Date(),
): AnneeScolaire | null {
  const courante = anneeCourante(now);
  const candidates = [courante, ...anneesAGenerer(programmes, now)];
  return candidates.find((a) => programmeEnVigueur(niveau, matiere, a, programmes)?.id === programmeId) ?? null;
}

/** Tronque proprement à `max` caractères (coupe à un espace, ajoute « … »). Espaces normalisés. */
export function tronquer(texte: string, max: number): string {
  const t = texte.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const coupe = t.slice(0, max);
  const espace = coupe.lastIndexOf(' ');
  let base = espace > max * 0.5 ? coupe.slice(0, espace) : coupe;
  // Ne jamais couper au milieu d'une formule LaTeX `$…$` : on recule avant le `$` ouvrant.
  if ((base.match(/\$/g) ?? []).length % 2 === 1) base = base.slice(0, base.lastIndexOf('$'));
  return `${base.replace(/[\s,;:.\-–—(]+$/, '')}…`;
}

/** Les items « Automatismes » du référentiel n'ont pas d'intitulé propre : on les regroupe. */
export const estAutomatisme = (item: Pick<ItemResolu, 'intitule'>): boolean => item.intitule.trim() === 'Automatismes';

export interface VueDomaineFiches {
  id: string;
  intitule: string;
  sousTitre: string | null;
  /** Libellé court pour les pastilles d'ancres (sousTitre sinon intitulé, tronqué). */
  libelleCourt: string;
  /** Fiches du domaine, sans doublon, dans l'ordre du premier item rattaché. */
  fiches: Fiche[];
  /** Notions (hors « Automatismes ») du domaine sans aucune fiche. */
  nbSansFiche: number;
}

/** Regroupe, par domaine, les fiches (dédoublonnées) et compte les notions sans fiche. */
export function fichesParDomaine(domaines: readonly VueDomaine[], maxLibelle = 40): VueDomaineFiches[] {
  return domaines.map((d) => {
    const vues = new Set<string>();
    const fiches: Fiche[] = [];
    for (const { fiches: fs } of d.items) {
      for (const f of fs) {
        if (vues.has(f.id)) continue;
        vues.add(f.id);
        fiches.push(f);
      }
    }
    return {
      id: d.id,
      intitule: d.intitule,
      sousTitre: d.sousTitre,
      libelleCourt: tronquer(d.sousTitre || d.intitule, maxLibelle),
      fiches,
      nbSansFiche: d.items.filter((i) => i.fiches.length === 0 && !estAutomatisme(i.item)).length,
    };
  });
}
