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
      /** `loupe` : le point est placé sur la loupe (portion agrandie), pas sur l'axe principal. */
      sur: z.literal('loupe').optional(),
    }),
  ),
  /** Flèches de déplacement au-dessus de l'axe, de l'abscisse `de` à l'abscisse `a` ; étiquette par défaut « + 9 » / « − 4 » (a − de). */
  deplacements: z.array(z.strictObject({ de: nombre, a: nombre, etiquette: txt.optional() })).optional(),
  /** Loupe sous l'axe : la portion [de ; a] (deux graduations de l'axe) agrandie et partagée en `subdivisions` parts égales (ex. centièmes). */
  loupe: z.strictObject({ de: nombre, a: nombre, subdivisions: z.number().int(), libellesTous: z.number().int().optional() }).optional(),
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
  /** Flèche d'accord du mot `de` vers le mot `vers` (à terminaison), avant ou après. Plusieurs flèches peuvent arriver au même mot : une seule étiquette commune (les autres flèches la répètent ou n'en ont pas). */
  fleches: z.array(z.strictObject({ de: z.number().int(), vers: z.number().int(), etiquette: txt.optional() })),
  /** Indices des mots qui commencent une nouvelle ligne dans la version étroite (téléphone). */
  retours: z.array(z.number().int()).optional(),
});

/** Phrase complexe découpée en propositions encadrées, avec les mots de liaison et la nature du lien. */
export const schemaPropositionsSpecSchema = z.strictObject({
  type: z.literal('schema-phrase'),
  variante: z.literal('propositions'),
  ...base,
  phrase: txt,
  /** Dans l'ordre de la phrase : propositions (encadrées, `etiquette` obligatoire) et liens hors cadre (`lien: true`, `texte` = « et », « , », « ; »…, `nature` obligatoire). */
  elements: z.array(
    z.strictObject({
      texte: txt,
      /** Proposition : « proposition principale », « subordonnée relative », « 1 »… */
      etiquette: txt.optional(),
      /** Mot de liaison compris dans la proposition (« que », « qui », « parce que ») : mis en évidence ; doit figurer dans `texte`. */
      liaison: txt.optional(),
      /** Lien avec la proposition précédente (affiché sous le mot de liaison ou sous le lien). */
      nature: z.enum(['juxtaposition', 'coordination', 'subordination']).optional(),
      /** Élément hors cadre : conjonction de coordination ou ponctuation de juxtaposition. */
      lien: z.boolean().optional(),
    }),
  ),
  /** Indices d'éléments qui commencent une ligne dans la version étroite (facultatif : repli automatique). */
  retours: z.array(z.number().int()).optional(),
});

/** Groupe nominal : noyau mis en évidence, expansions encadrées et étiquetées, flèches de rattachement au noyau. */
export const schemaGroupeNominalSpecSchema = z.strictObject({
  type: z.literal('schema-phrase'),
  variante: z.literal('groupe-nominal'),
  ...base,
  phrase: txt,
  mots: z.array(
    z.strictObject({
      texte: txt,
      /** `noyau` : le nom noyau (un seul) ; `expansion` : encadrée, étiquette obligatoire, flèche vers le noyau ; sans rôle : mot simple (étiquette facultative : « déterminant »). */
      role: z.enum(['noyau', 'expansion']).optional(),
      etiquette: txt.optional(),
    }),
  ),
  retours: z.array(z.number().int()).optional(),
});

/** Reprise : flèche d'un pronom vers son antécédent (ou de tout mot vers un mot du texte). */
export const schemaRepriseSpecSchema = z.strictObject({
  type: z.literal('schema-phrase'),
  variante: z.literal('reprise'),
  ...base,
  phrase: txt,
  mots: z.array(z.strictObject({ texte: txt, /** Mot encadré (pronom, antécédent). */ accent: z.boolean().optional(), note: txt.optional() })),
  fleches: z.array(z.strictObject({ de: z.number().int(), vers: z.number().int(), etiquette: txt.optional() })),
  retours: z.array(z.number().int()).optional(),
});

export const schemaPhraseSpecSchema = z.discriminatedUnion('variante', [
  schemaConstituantsSpecSchema,
  schemaAccordSpecSchema,
  schemaPropositionsSpecSchema,
  schemaGroupeNominalSpecSchema,
  schemaRepriseSpecSchema,
]);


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
  /** Points d'appui purement géométriques : ni marque ni nom (ex. deux points qui définissent un axe de symétrie). */
  pointsInvisibles: z.array(txt).optional(),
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
  forme: z.enum(['cube', 'pave', 'prisme', 'cylindre', 'cone', 'pyramide', 'boule', 'empilement']),
  /** Arête du cube ; côté de la base carrée d'une pyramide (sinon `longueur` et `largeur`). */
  cote: nombre.optional(),
  longueur: nombre.optional(),
  largeur: nombre.optional(),
  /** Hauteur du pavé, du cylindre, du cône ou de la pyramide ; pour un prisme : hauteur d'un prisme « debout » (base triangulaire à plat), à la place de `profondeur` (prisme couché). */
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
  /** Pyramide à base carrée, patron : hauteur du triangle d'une face latérale (apothème) ; remplace `hauteur` ou la complète (cohérence vérifiée). */
  apotheme: nombre.optional(),
  /** Cône, patron : génératrice (rayon du secteur) ; remplace `hauteur` ou la complète (cohérence vérifiée). */
  generatrice: nombre.optional(),
  /** Cube, pavé, prisme, pyramide : noms des sommets (A B C D en bas, E F G H en haut ; S pour le sommet d'une pyramide). */
  sommets: z.boolean().optional(),
  /** Empilement de cubes : hauteurs (nombre de cubes) par case d'une grille ; première ligne = devant, première colonne = à gauche. */
  empilement: z.array(z.array(z.number().int())).optional(),
  /** Empilement : vues orthogonales à dessiner à côté de la perspective. */
  vues: z.array(z.enum(['face', 'dessus', 'gauche'])).optional(),
  /** Empilement : afficher la perspective (défaut : oui ; `false` pour ne montrer que les vues). */
  perspective: z.boolean().optional(),
  /** Cube et pavé : patron en croix au lieu de la perspective ; pyramide à base carrée et cône : patron (face latérale + base). */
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
  /** Tableau à double entrée : la première ligne donne les en-têtes de colonnes (son `entete` est la case de coin : « + », « × »…), chaque autre ligne a son en-tête. Jusqu'à 8 lignes. */
  doubleEntree: z.boolean().optional(),
  /** Cases mises en évidence : indices de `lignes` (0 = première ligne) et de `valeurs` (0 = première valeur). */
  misesEnEvidence: z.array(z.strictObject({ ligne: z.number().int(), colonne: z.number().int() })).optional(),
  /** Tableau de proportionnalité : les colonnes complètes doivent être proportionnelles. */
  proportionnel: z.boolean().optional(),
  /** Flèches au-dessus : de la colonne `de` à la colonne `vers`, « × coefficient » (ou « ÷ » avec `operation`). */
  flechesColonnes: z.array(z.strictObject({ de: z.number().int(), vers: z.number().int(), coefficient: nombre, operation: z.enum(['multiplier', 'diviser']).optional() })).optional(),
  /** Flèches à droite : de la ligne `de` à la ligne `vers` (coefficient de proportionnalité). */
  flechesLignes: z.array(z.strictObject({ de: z.number().int(), vers: z.number().int(), coefficient: nombre, operation: z.enum(['multiplier', 'diviser']).optional() })).optional(),
});

const probabilite = z.union([nombre, txt]);
const feuilleArbre = { issue: txt, /** Probabilité de la branche : fraction « 1/2 », décimal (0,25 ou 0.25) ou « ? ». */ proba: probabilite.optional(), /** Texte à droite de la fin de la branche (« P(R, R) = 1/4 »). */ resultat: txt.optional() };

/** Arbre de choix (probabilités) à 1 ou 2 niveaux : issues sur les nœuds, probabilités sur les branches. */
export const arbreSpecSchema = z.strictObject({
  type: z.literal('arbre'),
  ...base,
  /** Texte à la racine (ex. « Départ » ; facultatif). */
  racine: txt.optional(),
  branches: z.array(z.strictObject({ ...feuilleArbre, /** Deuxième niveau : branches issues de ce nœud. */ suite: z.array(z.strictObject(feuilleArbre)).optional() })),
});

const styleZoneCarte = z.enum(['aplat-fonce', 'aplat-clair', 'hachures', 'pointilles', 'croise']);
const symboleCarte = z.enum(['rond', 'carre', 'triangle', 'losange', 'etoile']);
const styleFlecheCarte = z.enum(['plein', 'pointille']);
const lieuCarte = z.union([txt, z.tuple([nombre, nombre])]);

/**
 * Carte : fond (monde, europe, france), zones colorées par motif, lieux, flux, textes en lat/lon, légende.
 * Les fonds sont dans src/lib/figures/fonds/ (import : `pnpm content:fonds`). La clé `legende` (commune à tous les types)
 * est la légende de la figure (<figcaption>) ; la légende de la carte elle-même s'appelle `legendeCarte`.
 */
export const carteSpecSchema = z.strictObject({
  type: z.literal('carte'),
  ...base,
  fond: z.enum(['monde', 'europe', 'france']),
  /** Zoom : rectangle lat/lon contenu dans le fond (défaut : tout le fond). */
  cadre: z.strictObject({ sud: nombre, nord: nombre, ouest: nombre, est: nombre }).optional(),
  /** Zones mises en évidence : identifiant (ISO A3 pour un pays, code INSEE pour une région) → style. Les autres zones restent en gris clair. */
  zones: z.record(z.string(), styleZoneCarte).optional(),
  /** Lieux (villes, détroits…). `nom` est l'identifiant (référencé par les flèches) et le texte de l'étiquette par défaut. */
  points: z
    .array(
      z.strictObject({
        nom: txt,
        lat: nombre,
        lon: nombre,
        symbole: symboleCarte.optional(),
        taille: z.enum(['petit', 'moyen', 'grand']).optional(),
        /** Texte de l'étiquette si différent du nom. */
        etiquette: txt.optional(),
        /** Pas d'étiquette (point servant seulement d'extrémité de flèche). */
        sansEtiquette: z.boolean().optional(),
        /** Côté préféré de l'étiquette : e, o, n, s, ne, no, se, so. */
        cote: z.enum(['e', 'o', 'n', 's', 'ne', 'no', 'se', 'so']).optional(),
      }),
    )
    .optional(),
  /** Flux : de un point (nom) ou un lieu [lat, lon] vers un autre, par des étapes `via` [lat, lon] ; courbure de −1 à 1 sans étape. */
  fleches: z
    .array(
      z.strictObject({
        de: lieuCarte,
        vers: lieuCarte,
        via: z.array(z.tuple([nombre, nombre])).optional(),
        epaisseur: nombre.optional(),
        style: styleFlecheCarte.optional(),
        courbure: nombre.optional(),
      }),
    )
    .optional(),
  /** Textes libres (mers, océans) placés en lat/lon ; `court` : version pour la variante étroite ; `angle` en degrés. */
  textes: z.array(z.strictObject({ texte: txt, lat: nombre, lon: nombre, court: txt.optional(), angle: nombre.optional() })).optional(),
  /** Légende de la carte : entrées dans l'ordre d'affichage ; chaque style de zone utilisé et chaque style de flèche doivent y figurer. */
  legendeCarte: z
    .strictObject({
      titre: txt.optional(),
      entrees: z.array(z.strictObject({ style: styleZoneCarte.optional(), symbole: symboleCarte.optional(), fleche: styleFlecheCarte.optional(), texte: txt })),
    })
    .optional(),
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
  arbreSpecSchema,
  carteSpecSchema,
]);

export type FigureSpec = z.infer<typeof figureBaseSchema>;

/** Structure + cohérence sémantique. */
export const figureSchema = figureBaseSchema.superRefine((spec, ctx) => {
  for (const message of validateFigure(spec)) ctx.addIssue({ code: 'custom', message });
});
