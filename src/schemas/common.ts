/**
 * Briques communes des schémas (contrats IMPLEMENTATION.md §3.1).
 *
 * Exports :
 *  - NIVEAUX, Niveau, ORDRE_NIVEAUX      : niveaux scolaires gérés (collège pour la v1)
 *  - slugSchema, Slug                    : slug (minuscules, sans accents, tirets)
 *  - programmeIdSchema, ProgrammeId      : `{etape}-{cycle}-{annee}`
 *  - matiereIdSchema, MatiereId          : slug de matière
 *  - itemIdSchema, ItemId                : `{programme}.{matiere}.{niveau}.{domaine}.{item}`
 *  - ficheIdSchema, FicheId              : `{matiere}/{slug}`
 *  - isoDateSchema, IsoDate              : date `AAAA-MM-JJ` (accepte aussi un objet Date produit par le parseur YAML)
 *  - anneeScolaireSchema, AnneeScolaire  : `AAAA-AAAA`
 *  - SLUG_RE, PROGRAMME_ID_RE, ITEM_ID_RE, FICHE_ID_RE, ANNEE_SCOLAIRE_RE
 *
 * Zod : on importe `z` depuis le paquet `zod` (v4, même instance que celle d'Astro). Voir AGENTS.md.
 */
import { z } from 'zod';

export const NIVEAUX = ['6e', '5e', '4e', '3e'] as const;
export type Niveau = (typeof NIVEAUX)[number];
/** Ordre croissant des niveaux (pour trier). */
export const ORDRE_NIVEAUX: Record<Niveau, number> = { '6e': 1, '5e': 2, '4e': 3, '3e': 4 };
export const niveauSchema = z.enum(NIVEAUX);

export const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const PROGRAMME_ID_RE = /^[a-z0-9]+-c\d-\d{4}$/;
export const ITEM_ID_RE =
  /^[a-z0-9]+-c\d-\d{4}\.[a-z0-9]+(?:-[a-z0-9]+)*\.(?:6e|5e|4e|3e)(?:\.[a-z0-9]+(?:-[a-z0-9]+)*){2}$/;
export const FICHE_ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const ANNEE_SCOLAIRE_RE = /^\d{4}-\d{4}$/;

export type Slug = string;
export type ProgrammeId = string;
export type MatiereId = string;
export type DomaineId = string;
/** `{programme}.{matiere}.{niveau}.{domaine}.{item}` */
export type ItemId = `${string}.${string}.${string}.${string}.${string}`;
/** `{matiere}/{slug}` */
export type FicheId = `${string}/${string}`;
/** `AAAA-AAAA`, ex. `2026-2027` */
export type AnneeScolaire = `${number}-${number}`;
/** `AAAA-MM-JJ` */
export type IsoDate = string;

export const slugSchema = z.string().regex(SLUG_RE, 'slug attendu : minuscules, chiffres, tirets');
export const programmeIdSchema = z
  .string()
  .regex(PROGRAMME_ID_RE, 'id de programme attendu : {etape}-{cycle}-{annee}, ex. college-c4-2026');
export const matiereIdSchema = slugSchema;
export const itemIdSchema = z.custom<ItemId>(
  (v) => typeof v === 'string' && ITEM_ID_RE.test(v),
  { error: 'id d’item attendu : {programme}.{matiere}.{niveau}.{domaine}.{item}' },
);
export const ficheIdSchema = z.custom<FicheId>(
  (v) => typeof v === 'string' && FICHE_ID_RE.test(v),
  { error: 'id de fiche attendu : {matiere}/{slug}' },
);
export const anneeScolaireSchema = z.custom<AnneeScolaire>(
  (v) => {
    if (typeof v !== 'string' || !ANNEE_SCOLAIRE_RE.test(v)) return false;
    const [a, b] = v.split('-').map(Number);
    return b === a + 1;
  },
  { error: 'année scolaire attendue : AAAA-AAAA consécutives, ex. 2026-2027' },
);

/** Date ISO ; le parseur YAML peut fournir un objet Date (UTC) qu'on normalise. */
export const isoDateSchema = z.preprocess(
  (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v),
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'date attendue : AAAA-MM-JJ')
    .refine((s) => !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s, 'date invalide'),
) as z.ZodType<IsoDate, unknown>;
