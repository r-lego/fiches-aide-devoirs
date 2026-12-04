/**
 * Types des spécifications de figures, déduits des schémas Zod (src/schemas/figure.ts) : une seule source de vérité.
 * Une figure est décrite par des données ; les fonctions pures de ce dossier produisent le SVG.
 * Aucun import `astro:*` : tout reste utilisable en Node / Vitest.
 */
import type { z } from 'zod';
import type {
  diagrammeBarresSpecSchema,
  diagrammeCirculaireSpecSchema,
  diagrammeHistogrammeSpecSchema,
  droiteGradueeSpecSchema,
  fractionPartsSpecSchema,
  geometrieSpecSchema,
  repereSpecSchema,
  solideSpecSchema,
  tableauSpecSchema,
  figureBaseSchema,
  friseSpecSchema,
  paveSpecSchema,
  repereFonctionSpecSchema,
  schemaAccordSpecSchema,
  schemaConstituantsSpecSchema,
  schemaGroupeNominalSpecSchema,
  schemaPropositionsSpecSchema,
  schemaRepriseSpecSchema,
  triangleSpecSchema,
  arbreSpecSchema,
  carteSpecSchema,
} from '../../schemas/figure';

export type FigureSpec = z.infer<typeof figureBaseSchema>;
export type TriangleSpec = z.infer<typeof triangleSpecSchema>;
export type DroiteGradueeSpec = z.infer<typeof droiteGradueeSpecSchema>;
export type PaveSpec = z.infer<typeof paveSpecSchema>;
export type RepereFonctionSpec = z.infer<typeof repereFonctionSpecSchema>;
export type FriseSpec = z.infer<typeof friseSpecSchema>;
export type SchemaConstituantsSpec = z.infer<typeof schemaConstituantsSpecSchema>;
export type SchemaAccordSpec = z.infer<typeof schemaAccordSpecSchema>;
export type SchemaPropositionsSpec = z.infer<typeof schemaPropositionsSpecSchema>;
export type SchemaGroupeNominalSpec = z.infer<typeof schemaGroupeNominalSpecSchema>;
export type SchemaRepriseSpec = z.infer<typeof schemaRepriseSpecSchema>;
export type SchemaPhraseSpec = SchemaConstituantsSpec | SchemaAccordSpec | SchemaPropositionsSpec | SchemaGroupeNominalSpec | SchemaRepriseSpec;

export type GroupeConstituant = SchemaConstituantsSpec['groupes'][number];
export type MotAccord = SchemaAccordSpec['mots'][number];
/** Date ISO partielle : « 1789 », « 1792-09 » ou « 1799-11-09 ». */
export type DatePartielle = string;

export type GeometrieSpec = z.infer<typeof geometrieSpecSchema>;
export type SolideSpec = z.infer<typeof solideSpecSchema>;
export type FractionPartsSpec = z.infer<typeof fractionPartsSpecSchema>;
export type DiagrammeBarresSpec = z.infer<typeof diagrammeBarresSpecSchema>;
export type DiagrammeCirculaireSpec = z.infer<typeof diagrammeCirculaireSpecSchema>;
export type DiagrammeHistogrammeSpec = z.infer<typeof diagrammeHistogrammeSpecSchema>;
export type DiagrammeSpec = DiagrammeBarresSpec | DiagrammeCirculaireSpec | DiagrammeHistogrammeSpec;
export type RepereSpec = z.infer<typeof repereSpecSchema>;
export type TableauSpec = z.infer<typeof tableauSpecSchema>;
export type ArbreSpec = z.infer<typeof arbreSpecSchema>;
export type CarteSpec = z.infer<typeof carteSpecSchema>;
