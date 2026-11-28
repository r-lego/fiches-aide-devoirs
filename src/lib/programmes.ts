/**
 * Résolution programme <-> niveau <-> matière <-> année (contrat §3.6). Fonctions PURES : les
 * données sont passées en paramètre, rien n'est importé d'Astro => testable avec Vitest.
 * Pour obtenir les données depuis les collections Astro, voir `src/lib/data.ts`.
 *
 * Exports :
 *  - type AnneeScolaire (réexporté)
 *  - anneeScolaire(date: Date): AnneeScolaire             bascule le 1er septembre (fuseau Europe/Paris)
 *  - anneeCourante(now?: Date): AnneeScolaire             date du build par défaut
 *  - debutAnnee(annee): IsoDate / finAnnee(annee): IsoDate   `AAAA-09-01` / `AAAA+1-08-31`
 *  - anneeSuivante(annee) / anneePrecedente(annee)
 *  - programmeEnVigueur(niveau, matiere, annee, programmes): ProgrammeMeta | null
 *  - anneesDisponibles(programmes, now?): AnneeScolaire[]  bornées à [courante-1, courante+2]
 *  - flattenItems(referentiel): ItemResolu[]
 *  - fichesPourItem(itemId, fiches): Fiche[]
 *  - itemsSansFiche(programme, matiere, niveau, referentiels, fiches): ItemResolu[]
 *
 * Écart au contrat §3.6 : chaque fonction qui a besoin de données reçoit un paramètre
 * supplémentaire (fonctions pures). Les mêmes fonctions « sans paramètre de données » sont
 * proposées par `src/lib/data.ts` (version asynchrone, alimentée par les collections).
 */
import type { AnneeScolaire, IsoDate, ItemId, MatiereId, Niveau, ProgrammeId } from '../schemas/common';
import type { Fiche } from '../schemas/fiche';
import type { ItemResolu, ProgrammeMeta, Referentiel } from '../schemas/referentiel';

export type { AnneeScolaire };

const PARIS = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Paris',
  year: 'numeric',
  month: 'numeric',
});

/** Année scolaire d'une date : du 1er septembre au 31 août (heure de Paris). */
export function anneeScolaire(date: Date): AnneeScolaire {
  const parts = PARIS.formatToParts(date);
  const year = Number(parts.find((p) => p.type === 'year')!.value);
  const month = Number(parts.find((p) => p.type === 'month')!.value);
  const start = month >= 9 ? year : year - 1;
  return `${start}-${start + 1}`;
}

export function anneeCourante(now: Date = new Date()): AnneeScolaire {
  return anneeScolaire(now);
}

const startYear = (annee: AnneeScolaire): number => Number(annee.slice(0, 4));
const toAnnee = (y: number): AnneeScolaire => `${y}-${y + 1}`;

export const debutAnnee = (annee: AnneeScolaire): IsoDate => `${startYear(annee)}-09-01`;
export const finAnnee = (annee: AnneeScolaire): IsoDate => `${startYear(annee) + 1}-08-31`;
export const anneeSuivante = (annee: AnneeScolaire): AnneeScolaire => toAnnee(startYear(annee) + 1);
export const anneePrecedente = (annee: AnneeScolaire): AnneeScolaire => toAnnee(startYear(annee) - 1);

/**
 * Programme applicable à (niveau, matière) pendant l'année scolaire donnée.
 * Une application est en vigueur si `debut <= rentrée` et (`fin` absente ou `fin >= rentrée`),
 * la rentrée étant le 1er septembre de l'année. Le programme doit couvrir la matière.
 * En cas de chevauchement (erreur de données, signalée par content:check), l'entrée la plus récente gagne.
 */
export function programmeEnVigueur(
  niveau: Niveau,
  matiere: MatiereId,
  annee: AnneeScolaire,
  programmes: readonly ProgrammeMeta[],
): ProgrammeMeta | null {
  const rentree = debutAnnee(annee);
  let best: { prog: ProgrammeMeta; debut: IsoDate } | null = null;
  for (const prog of programmes) {
    if (!prog.matieres.includes(matiere)) continue;
    for (const app of prog.applications) {
      if (app.niveau !== niveau) continue;
      if (app.debut > rentree) continue;
      if (app.fin !== undefined && app.fin < rentree) continue;
      if (!best || app.debut > best.debut) best = { prog, debut: app.debut };
    }
  }
  return best?.prog ?? null;
}

/**
 * Années où au moins une application existe (tous niveaux/matières confondus),
 * bornées à [courante-1, courante+2].
 */
export function anneesDisponibles(
  programmes: readonly ProgrammeMeta[],
  now: Date = new Date(),
): AnneeScolaire[] {
  const cur = startYear(anneeCourante(now));
  const out: AnneeScolaire[] = [];
  for (let y = cur - 1; y <= cur + 2; y++) {
    const annee = toAnnee(y);
    const rentree = debutAnnee(annee);
    const ok = programmes.some((p) =>
      p.applications.some((a) => a.debut <= rentree && (a.fin === undefined || a.fin >= rentree)),
    );
    if (ok) out.push(annee);
  }
  return out;
}

/** Aplatit un référentiel matière en items résolus (niveau 1 uniquement). */
export function flattenItems(ref: Referentiel): ItemResolu[] {
  return ref.niveaux.flatMap((n) =>
    n.domaines.flatMap((d) =>
      d.items.map(
        (item): ItemResolu => ({
          ...item,
          itemId: `${ref.programme}.${ref.matiere}.${n.niveau}.${d.id}.${item.id}` as ItemId,
          programme: ref.programme,
          matiere: ref.matiere,
          niveau: n.niveau,
          domaine: d.id,
          domaineIntitule: d.intitule,
        }),
      ),
    ),
  );
}

/** Fiches rattachées à un item (tous statuts). */
export function fichesPourItem(itemId: ItemId, fiches: readonly Fiche[]): Fiche[] {
  return fiches.filter((f) => f.rattachements.includes(itemId));
}

/** Items d'un (programme, matière, niveau) sans aucune fiche rattachée. */
export function itemsSansFiche(
  programme: ProgrammeId,
  matiere: MatiereId,
  niveau: Niveau,
  referentiels: readonly Referentiel[],
  fiches: readonly Fiche[],
): ItemResolu[] {
  const couverts = new Set(fiches.flatMap((f) => f.rattachements));
  return referentiels
    .filter((r) => r.programme === programme && r.matiere === matiere)
    .flatMap(flattenItems)
    .filter((i) => i.niveau === niveau && !couverts.has(i.itemId));
}
