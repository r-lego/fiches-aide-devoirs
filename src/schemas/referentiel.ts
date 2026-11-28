/**
 * Contrats §3.3 et §3.4 — référentiels officiels.
 *
 * Exports (schémas Zod) :
 *  - programmeMetaSchema   : `content/referentiels/{programme}/meta.yaml`
 *  - referentielSchema     : `content/referentiels/{programme}/{matiere}.yaml`
 *  - itemSchema / sousItemSchema / domaineSchema / niveauReferentielSchema
 * Exports (types) :
 *  - ProgrammeMeta, ProgrammeStatut, Application, Source
 *  - Referentiel, NiveauReferentiel, Domaine, Item, SousItem, SourceItem
 *  - ItemResolu : un Item enrichi de son contexte complet (id complet, programme, matière, niveau, domaine).
 *                 C'est ce que renvoient `flattenItems` / `itemsSansFiche` (src/lib/programmes.ts).
 *                 `ItemResolu` étend `Item` : il est utilisable partout où l'on attend un `Item`.
 *
 * Écart mineur aux contrats : un Item YAML ne porte que son id LOCAL (`fractions-addition`).
 * L'id complet (`ItemId`) est dans `ItemResolu.itemId`. Les sous-items ne sont pas rattachables
 * individuellement en v1 (les fiches se rattachent à des items de niveau 1).
 */
import { z } from 'zod';
import {
  isoDateSchema,
  matiereIdSchema,
  niveauSchema,
  programmeIdSchema,
  slugSchema,
  type ItemId,
  type MatiereId,
  type Niveau,
  type ProgrammeId,
} from './common';

/* ------------------------------------------------------------------ meta.yaml */

export const PROGRAMME_STATUTS = ['projet', 'a-venir', 'en-vigueur', 'abroge'] as const;
export type ProgrammeStatut = (typeof PROGRAMME_STATUTS)[number];

export const applicationSchema = z
  .strictObject({
    niveau: niveauSchema,
    /** Date d'entrée en vigueur (rentrée). */
    debut: isoDateSchema,
    /** Dernier jour d'application ; absente = toujours en vigueur. */
    fin: isoDateSchema.optional(),
  })
  .refine((a) => a.fin === undefined || a.fin >= a.debut, { error: '`fin` doit être postérieure à `debut`' });
export type Application = z.infer<typeof applicationSchema>;

export const programmeSourceSchema = z.strictObject({
  texte: z.string().min(1),
  bo: z.string().min(1),
  url: z.url(),
  /** URL de l'annexe officielle, par matière. */
  annexes: z.record(matiereIdSchema, z.url()).optional(),
});
export type Source = z.infer<typeof programmeSourceSchema>;

export const programmeMetaSchema = z
  .strictObject({
    id: programmeIdSchema,
    intitule: z.string().min(1),
    statut: z.enum(PROGRAMME_STATUTS),
    /** Matières couvertes par ce texte (ajout WP1 : nécessaire à `programmeEnVigueur`). */
    matieres: z.array(matiereIdSchema).min(1),
    source: programmeSourceSchema,
    applications: z.array(applicationSchema).min(1),
  })
  .refine(
    (m) => new Set(m.applications.map((a) => a.niveau)).size === m.applications.length,
    { error: 'une seule application par niveau dans un même programme' },
  );
export type ProgrammeMeta = z.infer<typeof programmeMetaSchema>;

/* ------------------------------------------------------------ {matiere}.yaml */

export const SOURCE_DOCS = ['annexe', 'reperes-annuels', 'autre'] as const;
export const sourceItemSchema = z.strictObject({
  doc: z.enum(SOURCE_DOCS),
  page: z.number().int().positive().optional(),
});
export type SourceItem = z.infer<typeof sourceItemSchema>;

const itemBase = {
  id: slugSchema,
  /** À l'identique du texte officiel. */
  intitule: z.string().min(1),
  /** Citation courte du texte officiel. */
  extrait: z.string().min(1).max(300),
  source: sourceItemSchema,
  motsCles: z.array(z.string().min(1)).default([]),
};

export const sousItemSchema = z.strictObject(itemBase);
export type SousItem = z.infer<typeof sousItemSchema>;

export const itemSchema = z.strictObject({
  ...itemBase,
  /** Facultatif, 1 niveau max. */
  sousItems: z.array(sousItemSchema).default([]),
});
export type Item = z.infer<typeof itemSchema>;

export const domaineSchema = z.strictObject({
  id: slugSchema,
  /** À l'identique du texte officiel. */
  intitule: z.string().min(1),
  /** Reformulation « en clair », optionnelle. */
  sousTitre: z.string().nullish(),
  items: z.array(itemSchema).min(1),
});
export type Domaine = z.infer<typeof domaineSchema>;

export const niveauReferentielSchema = z.strictObject({
  niveau: niveauSchema,
  domaines: z.array(domaineSchema).min(1),
});
export type NiveauReferentiel = z.infer<typeof niveauReferentielSchema>;

const dup = (ids: string[]) => ids.find((id, i) => ids.indexOf(id) !== i);

export const referentielSchema = z
  .strictObject({
    programme: programmeIdSchema,
    matiere: matiereIdSchema,
    niveaux: z.array(niveauReferentielSchema).min(1),
  })
  .superRefine((ref, ctx) => {
    const d = dup(ref.niveaux.map((n) => n.niveau));
    if (d) ctx.addIssue({ code: 'custom', message: `niveau en double : ${d}`, path: ['niveaux'] });
    ref.niveaux.forEach((n, ni) => {
      const dd = dup(n.domaines.map((x) => x.id));
      if (dd) ctx.addIssue({ code: 'custom', message: `domaine en double : ${dd}`, path: ['niveaux', ni, 'domaines'] });
      n.domaines.forEach((dom, di) => {
        const ids = dom.items.flatMap((i) => [i.id, ...i.sousItems.map((s) => s.id)]);
        const di2 = dup(ids);
        if (di2)
          ctx.addIssue({
            code: 'custom',
            message: `item en double : ${di2}`,
            path: ['niveaux', ni, 'domaines', di, 'items'],
          });
      });
    });
  });
export type Referentiel = z.infer<typeof referentielSchema>;

/** Item enrichi de son contexte complet. */
export type ItemResolu = Item & {
  itemId: ItemId;
  programme: ProgrammeId;
  matiere: MatiereId;
  niveau: Niveau;
  domaine: string;
  domaineIntitule: string;
};
