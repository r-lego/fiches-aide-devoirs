/**
 * Schémas des figures (docs/guide-figures.md ; IMPLEMENTATION.md §3.5).
 * Une figure est une spécification déclarative ; `src/lib/figures/` calcule le SVG au build.
 *
 *  - figureBaseSchema : structure seule (union discriminée sur `type`, puis sur `variante` pour `schema-phrase`).
 *    Les types TypeScript de `src/lib/figures/types.ts` en sont déduits (`z.infer`) : une seule source de vérité.
 *  - figureSchema     : structure + cohérence sémantique (`validateFigure` : angle droit réellement droit,
 *    dates triées, mots qui recomposent la phrase…). Utilisé par le schéma des fiches : le build échoue sur une
 *    figure incohérente.
 *
 * Dépendance : `validateFigure` vient de `src/lib/figures` (pur, sans Astro) ; ce dossier n'importe que les
 * TYPES de ce fichier (import effacé à la compilation), donc pas de cycle à l'exécution.
 */
import { z } from 'zod';
import { validateFigure } from '../lib/figures/validate';

const txt = z.string().min(1);
const nombre = z.number();
/** Date ISO partielle, toujours entre guillemets en YAML : « 1789 », « 1792-09 », « 1799-11-09 ». */
const datePartielle = z.string().regex(/^\d{1,4}(-\d{2}(-\d{2})?)?$/, { error: 'date attendue entre guillemets : AAAA, AAAA-MM ou AAAA-MM-JJ' });

const base = {
  /** Texte alternatif (obligatoire) : décrit complètement ce que montre la figure. Devient le <desc> du SVG. */
  alt: txt.refine((s) => s.trim().length > 0, { error: 'alt ne peut pas être vide' }),
  /** Légende courte, affichée sous la figure (<figcaption>). */
  legende: txt.optional(),
  /** Titre court du SVG (<title>) ; un défaut est fourni par type. */
  titre: txt.optional(),
};

export const triangleSpecSchema = z.strictObject({
  type: z.literal('geometrie-triangle'),
  ...base,
  sommets: z.tuple([txt, txt, txt]),
  /** Sommet de l'angle droit, codé par un petit carré. */
  angleDroit: txt.optional(),
  /** Longueurs par paire de sommets, ex. { AB: 5, BC: 12, AC: 13 }. */
  cotes: z.record(z.string(), nombre),
  unite: txt.optional(),
  /** Côtés dont la longueur est affichée « ? » (la figure reste à l'échelle). */
  masquer: z.array(txt).optional(),
  /** Met en évidence l'hypoténuse (nécessite `angleDroit`). */
  hypotenuse: z.boolean().optional(),
});

export const droiteGradueeSpecSchema = z.strictObject({
  type: z.literal('droite-graduee'),
  ...base,
  /** Dernière graduation entière affichée. */
  fin: z.number().int(),
  /** Nombre de parts égales par unité. */
  subdivisions: z.number().int(),
  points: z.array(z.strictObject({ nom: txt, num: z.number().int(), den: z.number().int().optional() })),
});

export const paveSpecSchema = z.strictObject({
  type: z.literal('solide-pave'),
  ...base,
  longueur: nombre,
  largeur: nombre,
  hauteur: nombre,
  unite: txt.optional(),
  /** Angle de fuite en degrés (défaut 45). */
  angle: nombre.optional(),
  /** Coefficient de réduction de la profondeur (défaut 0,5). */
  coefficient: nombre.optional(),
});

export const repereFonctionSpecSchema = z.strictObject({
  type: z.literal('repere-fonction'),
  ...base,
  fenetre: z.strictObject({ x: z.tuple([nombre, nombre]), y: z.tuple([nombre, nombre]) }),
  a: nombre,
  b: nombre,
  /** Nom de la fonction ou de la droite (« f », « d »). */
  nom: txt,
  /** 'fonction' : « f(x) = … » ; 'droite' : « (d) : y = … ». */
  forme: z.enum(['fonction', 'droite']).optional(),
  /** Points marqués, donnés par leur abscisse (l'ordonnée est calculée ; si fournie, elle est vérifiée). */
  points: z.array(z.strictObject({ x: nombre, y: nombre.optional() })),
  /** Pas des graduations (défaut 1). */
  graduation: nombre.optional(),
});

const intervalle = { de: datePartielle, a: datePartielle, libelle: txt };

export const friseSpecSchema = z.strictObject({
  type: z.literal('frise'),
  ...base,
  debut: z.number().int(),
  fin: z.number().int(),
  /** Pas des graduations numérotées (défaut 5). */
  pas: nombre.optional(),
  reperes: z.array(z.strictObject({ date: datePartielle, titre: txt, details: z.array(txt).optional() })),
  /** Périodes affichées en bande (ex. la Terreur). `inclusive` : « a » = fin de l'année indiquée. */
  periodes: z.array(z.strictObject({ ...intervalle, inclusive: z.boolean().optional() })).optional(),
  regimes: z.array(z.strictObject(intervalle)).optional(),
});

export const schemaConstituantsSpecSchema = z.strictObject({
  type: z.literal('schema-phrase'),
  variante: z.literal('constituants'),
  ...base,
  phrase: txt,
  groupes: z.array(
    z.strictObject({
      texte: txt,
      etiquette: txt,
      /** Cadre pointillé (constituant supprimable et déplaçable). */
      pointille: z.boolean().optional(),
      /** Cadre accentué (ex. le verbe). */
      accent: z.boolean().optional(),
    }),
  ),
  /** Accolades sous les étiquettes (ex. groupe verbal) : indices de groupes contigus. */
  englobants: z.array(z.strictObject({ de: z.number().int(), a: z.number().int(), etiquette: txt })).optional(),
});

export const schemaAccordSpecSchema = z.strictObject({
  type: z.literal('schema-phrase'),
  variante: z.literal('accord'),
  ...base,
  phrase: txt,
  mots: z.array(
    z.strictObject({
      texte: txt,
      /** Terminaison accordée (mise en évidence) ; `texte` est alors le début du mot. */
      terminaison: txt.optional(),
      /** Courte note sous le mot (« | » = retour à la ligne). */
      note: txt.optional(),
    }),
  ),
  fleches: z.array(z.strictObject({ de: z.number().int(), vers: z.number().int(), etiquette: txt })),
  /** Indices des mots qui commencent une nouvelle ligne dans la version étroite (téléphone). */
  retours: z.array(z.number().int()).optional(),
});

export const schemaPhraseSpecSchema = z.discriminatedUnion('variante', [schemaConstituantsSpecSchema, schemaAccordSpecSchema]);

/** Structure seule (sert à déduire les types). */
export const figureBaseSchema = z.discriminatedUnion('type', [
  triangleSpecSchema,
  droiteGradueeSpecSchema,
  paveSpecSchema,
  repereFonctionSpecSchema,
  friseSpecSchema,
  schemaPhraseSpecSchema,
]);

export type FigureSpec = z.infer<typeof figureBaseSchema>;

/** Structure + cohérence sémantique. */
export const figureSchema = figureBaseSchema.superRefine((spec, ctx) => {
  for (const message of validateFigure(spec)) ctx.addIssue({ code: 'custom', message });
});
