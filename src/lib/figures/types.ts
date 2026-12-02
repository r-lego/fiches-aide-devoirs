/**
 * Types des spécifications de figures, déduits des schémas Zod (src/schemas/figure.ts) : une seule source de vérité.
 * Une figure est décrite par des données ; les fonctions pures de ce dossier produisent le SVG.
 * Aucun import `astro:*` : tout reste utilisable en Node / Vitest.
 */
import type { z } from 'zod';
import type {
  droiteGradueeSpecSchema,
  figureBaseSchema,
  friseSpecSchema,
  paveSpecSchema,
  repereFonctionSpecSchema,
  schemaAccordSpecSchema,
  schemaConstituantsSpecSchema,
  triangleSpecSchema,
} from '../../schemas/figure';

export type FigureSpec = z.infer<typeof figureBaseSchema>;
export type TriangleSpec = z.infer<typeof triangleSpecSchema>;
export type DroiteGradueeSpec = z.infer<typeof droiteGradueeSpecSchema>;
export type PaveSpec = z.infer<typeof paveSpecSchema>;
export type RepereFonctionSpec = z.infer<typeof repereFonctionSpecSchema>;
export type FriseSpec = z.infer<typeof friseSpecSchema>;
export type SchemaConstituantsSpec = z.infer<typeof schemaConstituantsSpecSchema>;
export type SchemaAccordSpec = z.infer<typeof schemaAccordSpecSchema>;
export type SchemaPhraseSpec = SchemaConstituantsSpec | SchemaAccordSpec;

export type GroupeConstituant = SchemaConstituantsSpec['groupes'][number];
export type MotAccord = SchemaAccordSpec['mots'][number];
/** Date ISO partielle : « 1789 », « 1792-09 » ou « 1799-11-09 ». */
export type DatePartielle = string;
