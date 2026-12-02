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
const datePartielle = z.string().regex(/^-?\d{1,4}(-\d{2}(-\d{2})?)?$/, { error: 'date attendue entre guillemets : AAAA, AAAA-MM ou AAAA-MM-JJ' });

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
  /** Première graduation entière affichée (défaut 0 ; négative pour les nombres relatifs). */
  debut: z.number().int().optional(),
  /** Dernière graduation entière affichée. */
  fin: z.number().int(),
  /** Nombre de parts égales par unité. */
  subdivisions: z.number().int(),
  /** Libellés sous l'axe : un toutes les `libellesTous` graduations (défaut : une par unité). */
  libellesTous: z.number().int().optional(),
  /** Point : fraction (`num`, `den`) ou nombre décimal (`valeur`) ; `etiquette` remplace le libellé (« ? »). */
  points: z.array(
    z.strictObject({
      nom: txt,
      num: z.number().int().optional(),
      den: z.number().int().optional(),
      valeur: nombre.optional(),
      etiquette: txt.optional(),
    }),
  ),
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


// ---------------------------------------------------------------------------------------------------------------
// Types pour les maths : geometrie, solide, fraction-parts, diagramme, repere, tableau.

const styleTrait = z.enum(['plein', 'pointille', 'accent']);
const coord = z.tuple([nombre, nombre]);
const paire = z.tuple([txt, txt]);
const angleRef = z.strictObject({ en: txt, entre: paire });

/** Figure plane : points nommés par coordonnées (unité abstraite, repère caché), éléments et codages. */
export const geometrieSpecSchema = z.strictObject({
  type: z.literal('geometrie'),
  ...base,
  /** Points nommés : { A: [0, 0], B: [4, 0] } (y vers le haut). */
  points: z.record(txt, coord),
  /** Points dont le nom n'est pas affiché. */
  nomsCaches: z.array(txt).optional(),
  segments: z.array(z.strictObject({ de: txt, a: txt, style: styleTrait.optional() })).optional(),
  /** Droite passant par deux points, prolongée jusqu'au cadre ; `contient` : points annoncés sur la droite (vérifiés). */
  droites: z.array(z.strictObject({ par: paire, nom: txt.optional(), contient: z.array(txt).optional(), style: styleTrait.optional() })).optional(),
  demiDroites: z.array(z.strictObject({ origine: txt, par: txt, style: styleTrait.optional() })).optional(),
  polygones: z.array(z.strictObject({ sommets: z.array(txt), style: styleTrait.optional(), remplir: z.boolean().optional() })).optional(),
  /** Cercle : centre + `rayon` (unités) ou centre + point `par` ; `contient` : points annoncés sur le cercle (vérifiés). */
  cercles: z
    .array(
      z.strictObject({
        centre: txt,
        rayon: nombre.optional(),
        par: txt.optional(),
        contient: z.array(txt).optional(),
        nom: txt.optional(),
        style: styleTrait.optional(),
      }),
    )
    .optional(),
  /** Arc de cercle de centre `centre`, du point `de` vers la demi-droite (centre, `a`) ; sens antihoraire par défaut. */
  arcs: z.array(z.strictObject({ centre: txt, de: txt, a: txt, sens: z.enum(['antihoraire', 'horaire']).optional(), style: styleTrait.optional() })).optional(),
  anglesDroits: z.array(angleRef).optional(),
  /** Segments codés de même longueur (1, 2 ou 3 traits). */
  segmentsEgaux: z.array(z.strictObject({ marque: z.number().int(), segments: z.array(paire) })).optional(),
  /** Angles codés égaux (1, 2 ou 3 arcs). */
  anglesEgaux: z.array(z.strictObject({ marque: z.number().int(), angles: z.array(angleRef) })).optional(),
  /** Marque d'angle avec sa mesure (en degrés, ou « ? ») ou un nom (« α »). */
  angles: z.array(z.strictObject({ en: txt, entre: paire, mesure: z.union([nombre, z.literal('?')]).optional(), nom: txt.optional() })).optional(),
  /** Flèches de parallélisme (1 ou 2 chevrons). */
  parallelismes: z.array(z.strictObject({ marque: z.number().int(), segments: z.array(paire) })).optional(),
  /** Libellés de longueur sur segments : « 4 cm », « ? », « x ». */
  longueurs: z.array(z.strictObject({ de: txt, a: txt, texte: txt, cote: z.enum(['gauche', 'droite']).optional() })).optional(),
  afficherGrille: z.boolean().optional(),
});

export const solideSpecSchema = z.strictObject({
  type: z.literal('solide'),
  ...base,
  forme: z.enum(['cube', 'pave', 'prisme', 'cylindre', 'cone', 'pyramide', 'boule']),
  /** Arête du cube ; côté de la base carrée d'une pyramide (sinon `longueur` et `largeur`). */
  cote: nombre.optional(),
  longueur: nombre.optional(),
  largeur: nombre.optional(),
  /** Hauteur du pavé, du cylindre, du cône ou de la pyramide. */
  hauteur: nombre.optional(),
  rayon: nombre.optional(),
  /** Prisme droit à base triangulaire : côté `base` du triangle, `hauteurBase` du triangle, `decalage` du sommet (défaut : isocèle), `profondeur` du prisme. */
  base: nombre.optional(),
  hauteurBase: nombre.optional(),
  decalage: nombre.optional(),
  profondeur: nombre.optional(),
  unite: txt.optional(),
  angle: nombre.optional(),
  coefficient: nombre.optional(),
  /** Afficher les dimensions (défaut : oui). */
  cotes: z.boolean().optional(),
  /** Dimensions affichées « ? » : cote, longueur, largeur, hauteur, rayon, base, hauteurBase, profondeur. */
  masquer: z.array(txt).optional(),
  /** Cube et pavé : patron en croix au lieu de la perspective. */
  patron: z.boolean().optional(),
});

export const fractionPartsSpecSchema = z.strictObject({
  type: z.literal('fraction-parts'),
  ...base,
  forme: z.enum(['disque', 'rectangle', 'barre']),
  /** Nombre de parts égales par unité. */
  parts: z.number().int(),
  /** Nombre total de parts coloriées (peut dépasser `parts` s'il y a plusieurs unités). */
  coloriees: z.number().int(),
  /** Nombre d'unités dessinées (défaut 1). */
  unites: z.number().int().optional(),
  /** Écrit la fraction sous la figure (défaut : oui). */
  afficherFraction: z.boolean().optional(),
});

const axeDiagramme = z.strictObject({ titre: txt.optional(), max: nombre.optional(), pas: nombre.optional() });

export const diagrammeBarresSpecSchema = z.strictObject({
  type: z.literal('diagramme'),
  variante: z.literal('barres'),
  ...base,
  categories: z.array(z.strictObject({ nom: txt, valeur: nombre })),
  axeVertical: axeDiagramme.optional(),
  axeHorizontal: z.strictObject({ titre: txt.optional() }).optional(),
  afficherValeurs: z.boolean().optional(),
});

export const diagrammeCirculaireSpecSchema = z.strictObject({
  type: z.literal('diagramme'),
  variante: z.literal('circulaire'),
  ...base,
  /** Chaque secteur donne la même sorte de mesure : `valeur` (effectif), `pourcentage` (somme 100) ou `angle` (somme 360). */
  secteurs: z.array(z.strictObject({ nom: txt, valeur: nombre.optional(), pourcentage: nombre.optional(), angle: nombre.optional() })),
  /** Ce qui est écrit sur le diagramme (défaut : la mesure fournie ; `aucun` pour un diagramme à compléter). */
  afficher: z.enum(['pourcentage', 'angle', 'valeur', 'aucun']).optional(),
  /** Unité ajoutée aux valeurs (« élèves »). */
  unite: txt.optional(),
});

export const diagrammeHistogrammeSpecSchema = z.strictObject({
  type: z.literal('diagramme'),
  variante: z.literal('histogramme'),
  ...base,
  /** Classes contiguës de même amplitude : [de ; a[. */
  classes: z.array(z.strictObject({ de: nombre, a: nombre, valeur: nombre })),
  axeVertical: axeDiagramme.optional(),
  axeHorizontal: z.strictObject({ titre: txt.optional() }).optional(),
  afficherValeurs: z.boolean().optional(),
});

export const diagrammeSpecSchema = z.discriminatedUnion('variante', [diagrammeBarresSpecSchema, diagrammeCirculaireSpecSchema, diagrammeHistogrammeSpecSchema]);

const axeRepere = z.strictObject({ nom: txt.optional(), graduation: nombre.optional() });

/** Repère général : droites, nuage de points, ligne brisée, segments de lecture. */
export const repereSpecSchema = z.strictObject({
  type: z.literal('repere'),
  ...base,
  fenetre: z.strictObject({ x: z.tuple([nombre, nombre]), y: z.tuple([nombre, nombre]) }),
  axes: z.strictObject({ x: axeRepere.optional(), y: axeRepere.optional() }).optional(),
  /** Repère orthonormé (défaut : oui) ; non : échelles indépendantes (grandeurs : temps, distance…). */
  orthonorme: z.boolean().optional(),
  /** Quadrillage léger (défaut : oui). */
  grille: z.boolean().optional(),
  droites: z.array(z.strictObject({ a: nombre, b: nombre, nom: txt.optional(), forme: z.enum(['fonction', 'droite']).optional(), style: styleTrait.optional() })).optional(),
  /** Points nommés ou non ; `sur` : nom d'une droite ou d'une ligne qui doit passer par le point (vérifié). */
  points: z
    .array(z.strictObject({ nom: txt.optional(), x: nombre, y: nombre, coordonnees: z.boolean().optional(), sur: txt.optional() }))
    .optional(),
  /** Ligne brisée : points [x, y] reliés (courbe donnée point par point, graphique cartésien). */
  lignes: z.array(z.strictObject({ points: z.array(coord), nom: txt.optional(), marqueurs: z.boolean().optional(), style: styleTrait.optional() })).optional(),
  /** Segments de lecture en pointillés ; `depuis` : axe d'où l'on part (x : image, y : antécédent) ; `etiquettes` remplace les valeurs lues. */
  lectures: z
    .array(
      z.strictObject({
        x: nombre,
        y: nombre,
        depuis: z.enum(['x', 'y']).optional(),
        sur: txt.optional(),
        etiquettes: z.strictObject({ x: txt.optional(), y: txt.optional() }).optional(),
      }),
    )
    .optional(),
});

export const tableauSpecSchema = z.strictObject({
  type: z.literal('tableau'),
  ...base,
  lignes: z.array(z.strictObject({ entete: txt, valeurs: z.array(z.union([nombre, txt])) })),
  /** Tableau de proportionnalité : les colonnes complètes doivent être proportionnelles. */
  proportionnel: z.boolean().optional(),
  /** Flèches au-dessus : de la colonne `de` à la colonne `vers`, « × coefficient » (ou « ÷ » avec `operation`). */
  flechesColonnes: z.array(z.strictObject({ de: z.number().int(), vers: z.number().int(), coefficient: nombre, operation: z.enum(['multiplier', 'diviser']).optional() })).optional(),
  /** Flèches à droite : de la ligne `de` à la ligne `vers` (coefficient de proportionnalité). */
  flechesLignes: z.array(z.strictObject({ de: z.number().int(), vers: z.number().int(), coefficient: nombre, operation: z.enum(['multiplier', 'diviser']).optional() })).optional(),
});

/** Structure seule (sert à déduire les types). */
export const figureBaseSchema = z.discriminatedUnion('type', [
  triangleSpecSchema,
  droiteGradueeSpecSchema,
  paveSpecSchema,
  repereFonctionSpecSchema,
  friseSpecSchema,
  schemaPhraseSpecSchema,
  geometrieSpecSchema,
  solideSpecSchema,
  fractionPartsSpecSchema,
  diagrammeSpecSchema,
  repereSpecSchema,
  tableauSpecSchema,
]);

export type FigureSpec = z.infer<typeof figureBaseSchema>;

/** Structure + cohérence sémantique. */
export const figureSchema = figureBaseSchema.superRefine((spec, ctx) => {
  for (const message of validateFigure(spec)) ctx.addIssue({ code: 'custom', message });
});
