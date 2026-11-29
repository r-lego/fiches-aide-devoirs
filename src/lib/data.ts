/**
 * Accès aux données chargées par les collections Astro (côté pages/composants uniquement :
 * importe `astro:content`, donc inutilisable dans Vitest ou les scripts Node).
 *
 * Exports (asynchrones, données en cache pour le build) :
 *  - loadMatieres(): Promise<Matiere[]>            triées par `ordre`
 *  - loadProgrammes(): Promise<ProgrammeMeta[]>
 *  - loadReferentiels(): Promise<Referentiel[]>
 *  - loadFiches(): Promise<Fiche[]>
 *  - getProgrammeEnVigueur(niveau, matiere, annee = anneeCourante())
 *  - getAnneesDisponibles()
 *  - getFichesPourItem(itemId)
 *  - getItemsSansFiche(programme, matiere, niveau)
 * Ce sont les fonctions de programmes.ts avec les données branchées.
 */
import { getCollection } from 'astro:content';
import type { AnneeScolaire, ItemId, MatiereId, Niveau, ProgrammeId } from '../schemas/common';
import type { Fiche } from '../schemas/fiche';
import type { Matiere } from '../schemas/matiere';
import type { ProgrammeMeta, Referentiel } from '../schemas/referentiel';
import {
  anneeCourante,
  anneesDisponibles,
  fichesPourItem,
  itemsSansFiche,
  programmeEnVigueur,
} from './programmes';
import { fichesPubliees } from './publication';

let cache: Promise<{
  matieres: Matiere[];
  programmes: ProgrammeMeta[];
  referentiels: Referentiel[];
  fiches: Fiche[];
}> | null = null;

function load() {
  cache ??= (async () => ({
    matieres: (await getCollection('matieres')).map((e) => e.data).sort((a, b) => a.ordre - b.ordre),
    programmes: (await getCollection('programmes')).map((e) => e.data),
    referentiels: (await getCollection('referentiels')).map((e) => e.data),
    fiches: fichesPubliees(
      (await getCollection('fiches')).map((e) => e.data),
      process.env.PUBLIER_TOUT === '1' || process.env.FIXTURES === '1',
    ),
  }))();
  return cache;
}

export const loadMatieres = async () => (await load()).matieres;
export const loadProgrammes = async () => (await load()).programmes;
export const loadReferentiels = async () => (await load()).referentiels;
export const loadFiches = async () => (await load()).fiches;

export async function getProgrammeEnVigueur(
  niveau: Niveau,
  matiere: MatiereId,
  annee: AnneeScolaire = anneeCourante(),
): Promise<ProgrammeMeta | null> {
  return programmeEnVigueur(niveau, matiere, annee, await loadProgrammes());
}

export async function getAnneesDisponibles(): Promise<AnneeScolaire[]> {
  return anneesDisponibles(await loadProgrammes());
}

export async function getFichesPourItem(itemId: ItemId): Promise<Fiche[]> {
  return fichesPourItem(itemId, await loadFiches());
}

export async function getItemsSansFiche(programme: ProgrammeId, matiere: MatiereId, niveau: Niveau) {
  const { referentiels, fiches } = await load();
  return itemsSansFiche(programme, matiere, niveau, referentiels, fiches);
}
