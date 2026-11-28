/**
 * Construction et analyse des identifiants (contrat §3.1). Fonctions pures, sans dépendance Astro.
 *
 * Exports :
 *  - slugify(text): Slug
 *  - buildItemId(parts: ItemIdParts): ItemId        / parseItemId(id: string): ItemIdParts (lève une erreur)
 *  - isItemId(id: string): id is ItemId             / tryParseItemId(id: string): ItemIdParts | null
 *  - buildFicheId(matiere, slug): FicheId           / parseFicheId(id: string): FicheIdParts (lève une erreur)
 *  - parseProgrammeId(id: string): ProgrammeIdParts (lève une erreur)
 *  - itemIdProgramme(id: ItemId): ProgrammeId       (raccourci)
 *  - types ItemIdParts, FicheIdParts, ProgrammeIdParts
 */
import {
  FICHE_ID_RE,
  ITEM_ID_RE,
  PROGRAMME_ID_RE,
  SLUG_RE,
  type DomaineId,
  type FicheId,
  type ItemId,
  type MatiereId,
  type Niveau,
  type ProgrammeId,
  type Slug,
} from '../schemas/common';

export interface ItemIdParts {
  programme: ProgrammeId;
  matiere: MatiereId;
  niveau: Niveau;
  domaine: DomaineId;
  item: Slug;
}
export interface FicheIdParts {
  matiere: MatiereId;
  slug: Slug;
}
export interface ProgrammeIdParts {
  etape: string;
  cycle: number;
  annee: number;
}

/** « Théorème de Pythagore » -> `theoreme-de-pythagore`. */
export function slugify(text: string): Slug {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[œŒ]/g, 'oe')
    .replace(/[æÆ]/g, 'ae')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function buildItemId(p: ItemIdParts): ItemId {
  const id = `${p.programme}.${p.matiere}.${p.niveau}.${p.domaine}.${p.item}`;
  if (!ITEM_ID_RE.test(id)) throw new Error(`Identifiant d'item invalide : ${id}`);
  return id as ItemId;
}

export function isItemId(id: string): id is ItemId {
  return ITEM_ID_RE.test(id);
}

export function tryParseItemId(id: string): ItemIdParts | null {
  if (!isItemId(id)) return null;
  const [programme, matiere, niveau, domaine, item] = id.split('.') as [
    string,
    string,
    Niveau,
    string,
    string,
  ];
  return { programme, matiere, niveau, domaine, item };
}

export function parseItemId(id: string): ItemIdParts {
  const parts = tryParseItemId(id);
  if (!parts) throw new Error(`Identifiant d'item invalide : ${id}`);
  return parts;
}

export function itemIdProgramme(id: ItemId): ProgrammeId {
  return parseItemId(id).programme;
}

export function buildFicheId(matiere: MatiereId, slug: Slug): FicheId {
  if (!SLUG_RE.test(matiere) || !SLUG_RE.test(slug)) throw new Error(`Identifiant de fiche invalide : ${matiere}/${slug}`);
  return `${matiere}/${slug}`;
}

export function parseFicheId(id: string): FicheIdParts {
  if (!FICHE_ID_RE.test(id)) throw new Error(`Identifiant de fiche invalide : ${id}`);
  const [matiere, slug] = id.split('/') as [string, string];
  return { matiere, slug };
}

export function parseProgrammeId(id: string): ProgrammeIdParts {
  if (!PROGRAMME_ID_RE.test(id)) throw new Error(`Identifiant de programme invalide : ${id}`);
  const m = /^(.+)-c(\d)-(\d{4})$/.exec(id)!;
  return { etape: m[1]!, cycle: Number(m[2]), annee: Number(m[3]) };
}
