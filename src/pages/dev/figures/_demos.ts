/**
 * Spécifications de démonstration des types de figures (galerie /dev/figures/, export `--demo`, tests).
 * Hors de content/ : exemples d'illustration des types, pas des figures de fiches.
 */
import { figureBaseSchema } from '../../../schemas/figure';
import type { FigureSpec } from '../../../schemas/figure';

export interface Demo {
  id: string;
  titre: string;
  spec: FigureSpec;
}

const SOLIDES = {
  cube: { type: 'solide', forme: 'cube', cote: 4, alt: 'Cube d\'arête 4 cm en perspective cavalière.' },
  pave: { type: 'solide', forme: 'pave', longueur: 5, largeur: 3, hauteur: 2, masquer: ['hauteur'], alt: 'Pavé droit de 5 cm de long et 3 cm de large ; la hauteur est inconnue.' },
  prisme: { type: 'solide', forme: 'prisme', base: 4, hauteurBase: 3, profondeur: 6, alt: 'Prisme droit à base triangulaire isocèle : base 4 cm, hauteur du triangle 3 cm, longueur du prisme 6 cm.' },
  cylindre: { type: 'solide', forme: 'cylindre', rayon: 3, hauteur: 5, alt: 'Cylindre de rayon 3 cm et de hauteur 5 cm.' },
  cone: { type: 'solide', forme: 'cone', rayon: 3, hauteur: 5, alt: 'Cône de révolution de rayon 3 cm et de hauteur 5 cm.' },
  pyramide: { type: 'solide', forme: 'pyramide', longueur: 4, largeur: 3, hauteur: 5, alt: 'Pyramide à base rectangulaire de 4 cm sur 3 cm et de hauteur 5 cm.' },
  boule: { type: 'solide', forme: 'boule', rayon: 3, alt: 'Boule de rayon 3 cm.' },
} satisfies Record<string, unknown>;

const brutes: { id: string; titre: string; spec: unknown }[] = [
  {
    id: 'geometrie-triangle-rectangle',
    titre: 'geometrie : triangle rectangle codé',
    spec: {
      type: 'geometrie',
      points: { A: [0, 0], B: [4, 0], C: [4, 3] },
      polygones: [{ sommets: ['A', 'B', 'C'], remplir: true }],
      anglesDroits: [{ en: 'B', entre: ['A', 'C'] }],
      longueurs: [
        { de: 'A', a: 'B', texte: '4 cm' },
        { de: 'B', a: 'C', texte: '3 cm' },
        { de: 'A', a: 'C', texte: '?' },
      ],
      alt: 'Triangle ABC rectangle en B, avec AB = 4 cm, BC = 3 cm ; la longueur AC est inconnue.',
    },
  },
  {
    id: 'geometrie-losange',
    titre: 'geometrie : losange, diagonales, codages',
    spec: {
      type: 'geometrie',
      points: { A: [0, 2], B: [3, 4], C: [6, 2], D: [3, 0], O: [3, 2] },
      polygones: [{ sommets: ['A', 'B', 'C', 'D'] }],
      segments: [
        { de: 'A', a: 'C', style: 'pointille' },
        { de: 'B', a: 'D', style: 'pointille' },
      ],
      segmentsEgaux: [{ marque: 1, segments: [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A']] }],
      anglesDroits: [{ en: 'O', entre: ['A', 'B'] }],
      parallelismes: [
        { marque: 1, segments: [['A', 'B'], ['D', 'C']] },
        { marque: 2, segments: [['B', 'C'], ['A', 'D']] },
      ],
      alt: 'Losange ABCD de centre O : quatre côtés égaux, côtés opposés parallèles, diagonales perpendiculaires en O.',
    },
  },
  {
    id: 'geometrie-cercle-angles',
    titre: 'geometrie : cercle, rayon, tangente-droite, angles',
    spec: {
      type: 'geometrie',
      points: { O: [0, 0], A: [2.5, 0], B: [0, 2.5], M: [-1.77, 1.77], T: [2.5, 2.5], U: [2.5, -2.5] },
      nomsCaches: [],
      cercles: [{ centre: 'O', par: 'A', contient: ['B', 'M'], nom: '(C)' }],
      segments: [
        { de: 'O', a: 'A' },
        { de: 'O', a: 'B' },
        { de: 'O', a: 'M', style: 'accent' },
      ],
      droites: [{ par: ['T', 'U'], nom: '(d)', contient: ['A'] }],
      anglesDroits: [{ en: 'O', entre: ['A', 'B'] }, { en: 'A', entre: ['O', 'T'] }],
      angles: [{ en: 'O', entre: ['B', 'M'], mesure: 45 }],
      alt: 'Cercle (C) de centre O passant par A, B et M ; OA perpendiculaire à OB ; la droite (d) passe par A et est perpendiculaire à (OA) ; l\'angle BOM mesure 45°.',
    },
  },
  {
    id: 'geometrie-symetrie-grille',
    titre: 'geometrie : symétrie sur quadrillage',
    spec: {
      type: 'geometrie',
      afficherGrille: true,
      points: { A: [1, 1], B: [4, 1], C: [2, 4], "A'": [8, 1], "B'": [5, 1], "C'": [7, 4], P: [4.5, 0], Q: [4.5, 5] },
      nomsCaches: ['P', 'Q'],
      polygones: [{ sommets: ['A', 'B', 'C'] }, { sommets: ["A'", "B'", "C'"], style: 'accent' }],
      droites: [{ par: ['P', 'Q'], nom: '(d)', style: 'pointille' }],
      alt: 'Sur quadrillage, le triangle ABC et son symétrique A\'B\'C\' par rapport à la droite verticale (d), tracée en pointillés entre eux.',
    },
  },
  {
    id: 'geometrie-thales',
    titre: 'geometrie : configuration de Thalès',
    spec: {
      type: 'geometrie',
      points: { A: [0, 0], B: [6, 0], C: [2, 5], M: [3, 0], N: [1, 2.5] },
      polygones: [{ sommets: ['A', 'B', 'C'] }],
      segments: [{ de: 'M', a: 'N', style: 'accent' }],
      parallelismes: [{ marque: 1, segments: [['M', 'N'], ['B', 'C']] }],
      longueurs: [
        { de: 'A', a: 'M', texte: '3 cm' },
        { de: 'M', a: 'B', texte: '3 cm' },
        { de: 'A', a: 'N', texte: '?' },
      ],
      angles: [{ en: 'A', entre: ['B', 'C'], nom: 'α' }],
      alt: 'Triangle ABC avec M milieu de [AB] et N milieu de [AC] ; (MN) est parallèle à (BC).',
    },
  },
  ...(['cube', 'pave', 'prisme', 'cylindre', 'cone', 'pyramide', 'boule'] as const).map((forme) => ({ id: `solide-${forme}`, titre: `solide : ${forme}`, spec: SOLIDES[forme] })),
  { id: 'solide-patron-cube', titre: 'solide : patron du cube', spec: { type: 'solide', forme: 'cube', cote: 3, patron: true, alt: 'Patron en croix d\'un cube d\'arête 3 cm : quatre faces en ligne (gauche, avant, droite, arrière), le dessus au-dessus de l\'avant et le dessous en dessous.' } },
  { id: 'solide-patron-pave', titre: 'solide : patron du pavé', spec: { type: 'solide', forme: 'pave', longueur: 5, largeur: 3, hauteur: 2, patron: true, alt: 'Patron en croix d\'un pavé droit de 5 cm sur 3 cm sur 2 cm : quatre faces latérales en ligne, le dessus et le dessous de part et d\'autre de la face avant.' } },
  { id: 'fraction-disque', titre: 'fraction-parts : disque', spec: { type: 'fraction-parts', forme: 'disque', parts: 8, coloriees: 3, alt: 'Disque partagé en 8 parts égales dont 3 sont coloriées : la fraction 3/8.' } },
  { id: 'fraction-rectangle', titre: 'fraction-parts : rectangle', spec: { type: 'fraction-parts', forme: 'rectangle', parts: 5, coloriees: 2, alt: 'Rectangle partagé en 5 parts égales dont 2 sont coloriées : 2/5.' } },
  { id: 'fraction-barre-unites', titre: 'fraction-parts : barres, fraction supérieure à 1', spec: { type: 'fraction-parts', forme: 'barre', parts: 4, coloriees: 7, unites: 2, alt: 'Deux barres unité, chacune partagée en 4 parts égales ; 7 parts sont coloriées (une barre entière et 3 parts de la seconde) : 7/4.' } },
  { id: 'fraction-disques-unites', titre: 'fraction-parts : disques, fraction supérieure à 1', spec: { type: 'fraction-parts', forme: 'disque', parts: 3, coloriees: 4, unites: 2, alt: 'Deux disques partagés en 3 parts égales ; 4 parts sont coloriées : 4/3.' } },
  { id: 'diagramme-barres', titre: 'diagramme : barres', spec: { type: 'diagramme', variante: 'barres', categories: [{ nom: 'Football', valeur: 12 }, { nom: 'Basket', valeur: 8 }, { nom: 'Natation', valeur: 5 }, { nom: 'Judo', valeur: 3 }], axeVertical: { titre: "Nombre d'élèves" }, axeHorizontal: { titre: 'Sport pratiqué' }, alt: "Diagramme en barres des sports pratiqués par 28 élèves : football 12, basket 8, natation 5, judo 3." } },
  { id: 'diagramme-circulaire', titre: 'diagramme : circulaire (pourcentages)', spec: { type: 'diagramme', variante: 'circulaire', secteurs: [{ nom: 'Maths', pourcentage: 40 }, { nom: 'Français', pourcentage: 30 }, { nom: 'Histoire-géographie', pourcentage: 20 }, { nom: 'Sciences', pourcentage: 10 }], alt: 'Diagramme circulaire : maths 40 %, français 30 %, histoire-géographie 20 %, sciences 10 %.' } },
  { id: 'diagramme-circulaire-angles', titre: 'diagramme : circulaire (angles)', spec: { type: 'diagramme', variante: 'circulaire', secteurs: [{ nom: 'Bus', angle: 150 }, { nom: 'À pied', angle: 120 }, { nom: 'Vélo', angle: 60 }, { nom: 'Voiture', angle: 30 }], alt: 'Diagramme circulaire des modes de transport : bus 150°, à pied 120°, vélo 60°, voiture 30°.' } },
  { id: 'diagramme-histogramme', titre: 'diagramme : histogramme', spec: { type: 'diagramme', variante: 'histogramme', classes: [{ de: 150, a: 160, valeur: 4 }, { de: 160, a: 170, valeur: 9 }, { de: 170, a: 180, valeur: 7 }, { de: 180, a: 190, valeur: 2 }], axeVertical: { titre: 'Effectif' }, axeHorizontal: { titre: 'Taille (cm)' }, alt: 'Histogramme des tailles de 22 élèves en classes de 10 cm : [150 ; 160[ 4, [160 ; 170[ 9, [170 ; 180[ 7, [180 ; 190[ 2.' } },
  { id: 'repere-droites', titre: 'repere : deux droites et points', spec: { type: 'repere', fenetre: { x: [-4, 5], y: [-3, 7] }, droites: [{ a: 2, b: 1, nom: 'd', forme: 'droite' }, { a: -1, b: 4, nom: 'd2', forme: 'droite' }], points: [{ nom: 'A', x: 1, y: 3, sur: 'd', coordonnees: true }, { nom: 'B', x: 0, y: 4, sur: 'd2' }], alt: 'Repère avec la droite (d) d\'équation y = 2x + 1 et la droite (d2) d\'équation y = −x + 4 ; elles se coupent au point (1 ; 3) nommé A.' } },
  { id: 'repere-grandeurs', titre: 'repere : grandeurs, ligne, lecture', spec: { type: 'repere', fenetre: { x: [0, 60], y: [0, 12] }, orthonorme: false, axes: { x: { nom: 'temps (min)', graduation: 10 }, y: { nom: 'distance (km)', graduation: 2 } }, lignes: [{ nom: 'trajet', points: [[0, 0], [20, 6], [30, 6], [60, 12]] }], lectures: [{ x: 20, y: 6, sur: 'trajet' }], alt: 'Graphique distance en fonction du temps : le cycliste parcourt 6 km en 20 minutes, s\'arrête 10 minutes, puis atteint 12 km à la minute 60. Lecture : à 20 minutes, 6 km.' } },
  { id: 'repere-nuage', titre: 'repere : nuage de points', spec: { type: 'repere', fenetre: { x: [0, 8], y: [0, 6] }, points: [{ nom: 'A', x: 1, y: 2 }, { nom: 'B', x: 3, y: 4 }, { nom: 'C', x: 5, y: 1 }, { nom: 'D', x: 7, y: 5 }], alt: 'Repère avec quatre points : A(1 ; 2), B(3 ; 4), C(5 ; 1), D(7 ; 5).' } },
  { id: 'tableau-proportionnalite', titre: 'tableau : proportionnalité avec flèches', spec: { type: 'tableau', proportionnel: true, lignes: [{ entete: 'Farine (g)', valeurs: [200, 400, 600, '?'] }, { entete: 'Œufs', valeurs: [1, 2, 3, 5] }], flechesColonnes: [{ de: 0, vers: 1, coefficient: 2 }], flechesLignes: [{ de: 0, vers: 1, coefficient: 0.005 }], alt: 'Tableau de proportionnalité : 200 g de farine pour 1 œuf, 400 g pour 2 œufs, 600 g pour 3 œufs ; la quantité de farine pour 5 œufs est inconnue. Une flèche indique × 2 de la première à la deuxième colonne.' } },
  { id: 'tableau-valeurs', titre: 'tableau : valeurs simples', spec: { type: 'tableau', lignes: [{ entete: 'x', valeurs: [-2, -1, 0, 1, 2] }, { entete: 'f(x)', valeurs: [-3, -1, 1, 3, '?'] }], alt: 'Tableau de valeurs de la fonction f : f(−2) = −3, f(−1) = −1, f(0) = 1, f(1) = 3 ; f(2) est à calculer.' } },
  { id: 'droite-relatifs', titre: 'droite-graduee : nombres relatifs', spec: { type: 'droite-graduee', debut: -3, fin: 3, subdivisions: 1, points: [{ nom: 'A', valeur: -2 }, { nom: 'B', valeur: 1 }, { nom: 'C', valeur: 3, etiquette: '?' }], alt: 'Droite graduée de −3 à 3 ; A d\'abscisse −2, B d\'abscisse 1 ; C est placé en 3, son abscisse est à donner.' } },
  { id: 'droite-decimaux', titre: 'droite-graduee : décimaux', spec: { type: 'droite-graduee', debut: 2, fin: 4, subdivisions: 10, libellesTous: 5, points: [{ nom: 'A', valeur: 2.3 }, { nom: 'B', valeur: 3.5 }], alt: 'Droite graduée de 2 à 4, chaque unité partagée en dix ; A d\'abscisse 2,3 et B d\'abscisse 3,5 ; libellé toutes les cinq graduations.' } },
  { id: 'frise-av-jc', titre: 'frise : années avant J.-C.', spec: { type: 'frise', debut: -800, fin: 100, pas: 100, reperes: [{ date: '-753', titre: 'Fondation légendaire de Rome' }, { date: '-509', titre: 'Début de la République' }, { date: '-27', titre: 'Début de l\'Empire' }], periodes: [{ de: '-509', a: '-27', libelle: 'République romaine' }], alt: 'Frise de 800 av. J.-C. à 100 : fondation légendaire de Rome en 753 av. J.-C., début de la République en 509 av. J.-C., début de l\'Empire en 27 av. J.-C.' } },
  {
    id: 'phrase-propositions',
    titre: 'schema-phrase : propositions (liens)',
    spec: {
      type: 'schema-phrase',
      variante: 'propositions',
      phrase: "Je pense que tu as raison, mais il hésite parce qu'il n'est pas sûr.",
      elements: [
        { texte: 'Je pense', etiquette: 'proposition principale' },
        { texte: 'que tu as raison', liaison: 'que', nature: 'subordination', etiquette: 'subordonnée complétive' },
        { texte: ',', lien: true, nature: 'juxtaposition' },
        { texte: 'mais', lien: true, nature: 'coordination' },
        { texte: 'il hésite', etiquette: 'proposition principale' },
        { texte: "parce qu'il n'est pas sûr.", liaison: "parce qu'", nature: 'subordination', etiquette: 'subordonnée circonstancielle' },
      ],
      alt: "Phrase complexe en quatre propositions : « Je pense » (principale) et « que tu as raison » (subordonnée complétive introduite par « que ») ; puis, après une virgule et « mais », « il hésite » (principale) et « parce qu'il n'est pas sûr » (subordonnée circonstancielle introduite par « parce que »).",
    },
  },
  {
    id: 'phrase-groupe-nominal',
    titre: 'schema-phrase : groupe nominal (noyau, expansions)',
    spec: {
      type: 'schema-phrase',
      variante: 'groupe-nominal',
      phrase: 'Le petit chat de Léa',
      mots: [
        { texte: 'Le', etiquette: 'déterminant' },
        { texte: 'petit', role: 'expansion', etiquette: 'adjectif épithète' },
        { texte: 'chat', role: 'noyau', etiquette: 'noyau' },
        { texte: 'de Léa', role: 'expansion', etiquette: 'complément du nom' },
      ],
      alt: "Groupe nominal « Le petit chat de Léa » : le noyau est « chat », précédé du déterminant « Le » ; deux expansions s'y rattachent : « petit » (adjectif épithète) et « de Léa » (complément du nom).",
    },
  },
  {
    id: 'phrase-groupe-nominal-relative',
    titre: 'schema-phrase : groupe nominal avec relative',
    spec: {
      type: 'schema-phrase',
      variante: 'groupe-nominal',
      phrase: 'Le chat qui dort',
      mots: [
        { texte: 'Le', etiquette: 'déterminant' },
        { texte: 'chat', role: 'noyau', etiquette: 'noyau' },
        { texte: 'qui dort', role: 'expansion', etiquette: 'proposition subordonnée relative' },
      ],
      alt: "Groupe nominal « Le chat qui dort » : le noyau « chat » est précédé de « Le » et complété par la proposition subordonnée relative « qui dort », rattachée au noyau.",
    },
  },
  {
    id: 'phrase-reprise',
    titre: 'schema-phrase : reprise (pronom → antécédent)',
    spec: {
      type: 'schema-phrase',
      variante: 'reprise',
      phrase: 'Ma sœur adore ce livre : elle le relit souvent.',
      mots: [{ texte: 'Ma' }, { texte: 'sœur', accent: true }, { texte: 'adore' }, { texte: 'ce' }, { texte: 'livre' }, { texte: ':' }, { texte: 'elle', accent: true }, { texte: 'le' }, { texte: 'relit' }, { texte: 'souvent.' }],
      fleches: [{ de: 6, vers: 1, etiquette: 'reprend' }],
      alt: "Dans « Ma sœur adore ce livre : elle le relit souvent. », le pronom « elle » reprend l'antécédent « sœur » : une flèche part de « elle » vers « sœur ».",
    },
  },
  {
    id: 'phrase-accord-multiple',
    titre: 'schema-phrase : accord, plusieurs flèches vers un mot, flèche arrière',
    spec: {
      type: 'schema-phrase',
      variante: 'accord',
      phrase: 'Un garçon et une fille attentifs écoutent, ravis.',
      mots: [{ texte: 'Un' }, { texte: 'garçon' }, { texte: 'et' }, { texte: 'une' }, { texte: 'fille' }, { texte: 'attentif', terminaison: 's' }, { texte: 'écout', terminaison: 'ent,' }, { texte: 'rav', terminaison: 'is.' }],
      fleches: [{ de: 1, vers: 5, etiquette: 'masculin pluriel' }, { de: 4, vers: 5, etiquette: 'masculin pluriel' }],
      retours: [6],
      alt: "Dans « Un garçon et une fille attentifs écoutent, ravis. », l'adjectif « attentifs » s'accorde avec « garçon » et « fille » : deux flèches arrivent à ce mot, avec une seule étiquette, masculin pluriel.",
    },
  },
  {
    id: 'phrase-accord-arriere',
    titre: 'schema-phrase : accord, flèche vers un mot placé avant',
    spec: {
      type: 'schema-phrase',
      variante: 'accord',
      phrase: 'Attentifs, les garçons écoutent.',
      mots: [{ texte: 'Attentif', terminaison: 's,' }, { texte: 'les' }, { texte: 'garçon', terminaison: 's' }, { texte: 'écout', terminaison: 'ent.' }],
      fleches: [{ de: 2, vers: 0, etiquette: 'masculin pluriel' }],
      alt: "Dans « Attentifs, les garçons écoutent. », l'adjectif « attentifs », placé avant le nom, s'accorde avec « garçons » : une flèche revient de « garçons » vers « attentifs » (masculin pluriel).",
    },
  },
  {
    id: 'geometrie-axe-invisible',
    titre: 'geometrie : axe de symétrie sans points d\'appui, losange avec diagonales',
    spec: {
      type: 'geometrie',
      points: { A: [0, 0], B: [2, 3], C: [4, 0], P: [5, -1], Q: [5, 4], "A'": [10, 0], "B'": [8, 3], "C'": [6, 0] },
      pointsInvisibles: ['P', 'Q'],
      polygones: [{ sommets: ['A', 'B', 'C'] }, { sommets: ["A'", "B'", "C'"], style: 'accent' }],
      droites: [{ par: ['P', 'Q'], nom: '(d)', style: 'pointille' }],
      alt: "Un triangle ABC et son symétrique A'B'C' par rapport à la droite (d), tracée en pointillés entre eux.",
    },
  },
  {
    id: 'geometrie-diagonales-longueurs',
    titre: 'geometrie : libellés de longueur sur diagonales et milieu',
    spec: {
      type: 'geometrie',
      points: { A: [0, 0], B: [6, 0], C: [6, 4], D: [0, 4], O: [3, 2], M: [3, 0] },
      polygones: [{ sommets: ['A', 'B', 'C', 'D'] }],
      segments: [{ de: 'A', a: 'C' }, { de: 'B', a: 'D' }],
      longueurs: [{ de: 'A', a: 'C', texte: '7,2 cm' }, { de: 'B', a: 'D', texte: '7,2 cm' }, { de: 'A', a: 'B', texte: '6 cm' }],
      alt: 'Rectangle ABCD de centre O, avec ses deux diagonales de 7,2 cm et le milieu M de [AB].',
    },
  },
  {
    id: 'carte-europe',
    titre: 'carte : Europe, pays à motifs, villes, légende',
    spec: {
      type: 'carte',
      fond: 'europe',
      zones: { FRA: 'aplat-fonce', DEU: 'hachures', ITA: 'hachures', ESP: 'hachures', BEL: 'pointilles', LUX: 'pointilles' },
      points: [
        { nom: 'Paris', lat: 48.86, lon: 2.35, symbole: 'etoile', cote: 'so' },
        { nom: 'Bruxelles', lat: 50.85, lon: 4.35, symbole: 'carre', cote: 'no' },
        { nom: 'Luxembourg', lat: 49.61, lon: 6.13, symbole: 'carre', cote: 'e' },
        { nom: 'Strasbourg', lat: 48.58, lon: 7.75, symbole: 'carre', cote: 'se' },
        { nom: 'Lille', lat: 50.63, lon: 3.06, cote: 'o' },
        { nom: 'Madrid', lat: 40.42, lon: -3.7 },
      ],
      textes: [{ texte: 'Mer du Nord', lat: 56.5, lon: 3 }, { texte: 'Mer Méditerranée', lat: 38, lon: 12, court: 'Méditerranée' }],
      legendeCarte: {
        entrees: [
          { style: 'aplat-fonce', texte: 'France' },
          { style: 'hachures', texte: 'Pays voisins cités' },
          { style: 'pointilles', texte: 'Belgique et Luxembourg' },
          { symbole: 'etoile', texte: 'Capitale de la France' },
          { symbole: 'carre', texte: 'Siège d’une institution' },
          { symbole: 'rond', texte: 'Autre ville' },
        ],
      },
      alt: 'Carte de l’Europe : la France en aplat foncé, l’Allemagne, l’Italie et l’Espagne hachurées, la Belgique et le Luxembourg en pointillés. Paris (étoile), Bruxelles, Luxembourg et Strasbourg (carrés), Lille et Madrid (ronds) sont placées.',
    },
  },
  {
    id: 'carte-monde-route',
    titre: 'carte : monde, ports, détroits et route maritime (flèche à étapes)',
    spec: {
      type: 'carte',
      fond: 'monde',
      points: [
        { nom: 'Shanghai', lat: 31.23, lon: 121.47, symbole: 'rond', cote: 'ne' },
        { nom: 'Singapour', lat: 1.29, lon: 103.85, cote: 'se' },
        { nom: 'Rotterdam', lat: 51.92, lon: 4.48, cote: 'ne' },
        { nom: 'Suez', lat: 30.0, lon: 32.55, symbole: 'losange', cote: 'se' },
        { nom: 'Gibraltar', lat: 35.97, lon: -5.5, symbole: 'losange', cote: 'so' },
        { nom: 'Panama', lat: 9.08, lon: -79.68, symbole: 'losange', cote: 'so' },
      ],
      fleches: [{ de: 'Shanghai', vers: 'Rotterdam', via: [[22, 115], [10, 110], [3.2, 106], [1.4, 104.2], [2.6, 101.6], [5.8, 96], [5.5, 80], [12.5, 45], [20, 38.5], [27.8, 33.7], [29.9, 32.6], [33, 30], [34.5, 20], [37, 8], [36.5, -2], [35.95, -5.5], [36.4, -9.5], [43, -10], [48.5, -6], [50.7, 0.8]], epaisseur: 3 }],
      textes: [{ texte: 'Océan Pacifique', lat: 5, lon: -140, court: 'Pacifique' }, { texte: 'Océan Atlantique', lat: 15, lon: -35, court: 'Atlantique' }, { texte: 'Océan Indien', lat: -20, lon: 78, court: 'Indien' }],
      legendeCarte: { entrees: [{ symbole: 'rond', texte: 'Grand port' }, { symbole: 'losange', texte: 'Détroit ou canal' }, { fleche: 'plein', texte: 'Route Asie–Europe (schématique)' }] },
      alt: 'Planisphère : trois ports (Shanghai, Singapour, Rotterdam) et trois passages (Suez, Gibraltar, Panama). Une flèche relie Shanghai à Rotterdam par Singapour, la mer Rouge, Suez et Gibraltar.',
    },
  },
  {
    id: 'carte-france-zoom',
    titre: 'carte : France, régions à motifs, villes, zoom sur le sud-est',
    spec: {
      type: 'carte',
      fond: 'france',
      cadre: { sud: 42, nord: 47.5, ouest: -1.5, est: 8 },
      zones: { '84': 'aplat-clair', '93': 'hachures', '76': 'pointilles' },
      points: [
        { nom: 'Lyon', lat: 45.76, lon: 4.84, symbole: 'carre' },
        { nom: 'Marseille', lat: 43.3, lon: 5.37 },
        { nom: 'Toulouse', lat: 43.6, lon: 1.44 },
      ],
      legendeCarte: { entrees: [{ style: 'aplat-clair', texte: 'Auvergne-Rhône-Alpes' }, { style: 'hachures', texte: 'Provence-Alpes-Côte d’Azur' }, { style: 'pointilles', texte: 'Occitanie' }, { symbole: 'carre', texte: 'Chef-lieu de région' }, { symbole: 'rond', texte: 'Autre ville' }] },
      alt: 'Carte du sud de la France : trois régions à motifs différents, et les villes de Lyon, Marseille et Toulouse.',
    },
  },
  { id: 'droite-deplacements', titre: 'droite-graduee : flèches de déplacement', spec: { type: 'droite-graduee', debut: -6, fin: 6, subdivisions: 1, points: [{ nom: 'A', valeur: -4 }, { nom: 'B', valeur: 5 }, { nom: 'C', valeur: 1 }], deplacements: [{ de: -4, a: 5 }, { de: 5, a: 1 }], alt: "Droite graduée de −6 à 6 ; A d'abscisse −4, B d'abscisse 5, C d'abscisse 1. Une flèche « + 9 » va de A à B (−4 + 9 = 5) et une flèche « − 4 » va de B à C (5 − 4 = 1)." } },
  { id: 'droite-loupe', titre: 'droite-graduee : loupe en centièmes', spec: { type: 'droite-graduee', debut: 7, fin: 8, subdivisions: 10, libellesTous: 5, points: [{ nom: 'A', valeur: 7.34, sur: 'loupe' }], loupe: { de: 7.3, a: 7.4, subdivisions: 10 }, alt: "Droite graduée de 7 à 8 en dixièmes ; la portion de 7,3 à 7,4 est agrandie dans une loupe partagée en dix centièmes ; le point A est placé sur la loupe, à 7,34." } },
  { id: 'tableau-double-entree', titre: 'tableau : double entrée (somme de deux dés), cases en évidence', spec: { type: 'tableau', doubleEntree: true, lignes: [{ entete: '+', valeurs: [1, 2, 3, 4, 5, 6] }, { entete: '1', valeurs: [2, 3, 4, 5, 6, 7] }, { entete: '2', valeurs: [3, 4, 5, 6, 7, 8] }, { entete: '3', valeurs: [4, 5, 6, 7, 8, 9] }, { entete: '4', valeurs: [5, 6, 7, 8, 9, 10] }, { entete: '5', valeurs: [6, 7, 8, 9, 10, 11] }, { entete: '6', valeurs: [7, 8, 9, 10, 11, 12] }], misesEnEvidence: [{ ligne: 1, colonne: 5 }, { ligne: 2, colonne: 4 }, { ligne: 3, colonne: 3 }, { ligne: 4, colonne: 2 }, { ligne: 5, colonne: 1 }, { ligne: 6, colonne: 0 }], alt: "Tableau à double entrée des sommes possibles de deux dés : les en-têtes de colonnes donnent le premier dé (1 à 6), les en-têtes de lignes le second ; chaque case donne la somme. Les six cases où la somme vaut 7 sont mises en évidence, en diagonale." } },
  { id: 'tableau-12-colonnes', titre: 'tableau : 12 colonnes (effectifs)', spec: { type: 'tableau', lignes: [{ entete: 'Valeur', valeurs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] }, { entete: 'Effectif', valeurs: [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1, 0] }], misesEnEvidence: [{ ligne: 1, colonne: 5 }], alt: "Tableau d'effectifs : pour les valeurs de 1 à 12, les effectifs sont 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1 et 0 ; l'effectif maximal, 6, est mis en évidence." } },
  { id: 'arbre-un-niveau', titre: 'arbre : un niveau', spec: { type: 'arbre', racine: 'Tirage', branches: [{ issue: 'Rouge', proba: '3/10' }, { issue: 'Bleue', proba: '5/10' }, { issue: 'Verte', proba: '2/10' }], alt: "Arbre à un niveau : on tire une bille ; rouge avec la probabilité 3/10, bleue avec 5/10, verte avec 2/10." } },
  { id: 'arbre-deux-niveaux', titre: 'arbre : deux niveaux', spec: { type: 'arbre', branches: [{ issue: 'R', proba: '2/5', suite: [{ issue: 'R', proba: '1/4', resultat: '1/10' }, { issue: 'V', proba: '3/4', resultat: '3/10' }] }, { issue: 'V', proba: '3/5', suite: [{ issue: 'R', proba: '2/4', resultat: '3/10' }, { issue: 'V', proba: '2/4', resultat: '3/10' }] }], alt: "Arbre à deux niveaux : premier tirage R avec la probabilité 2/5 ou V avec 3/5 ; après R, R avec 1/4 ou V avec 3/4 ; après V, R avec 2/4 ou V avec 2/4." } },
  { id: 'solide-empilement', titre: 'solide : empilement de cubes avec vues', spec: { type: 'solide', forme: 'empilement', empilement: [[3, 1, 0], [2, 1, 1], [1, 0, 0]], vues: ['face', 'dessus', 'gauche'], alt: "Empilement de 9 cubes sur une grille de 3 colonnes et 3 lignes. Hauteurs, de la ligne de devant à celle du fond, de gauche à droite : 3, 1, 0 ; 2, 1, 1 ; 1, 0, 0. Sont aussi dessinées les vues de face (colonnes de 3, 1 et 1 cubes), de dessus (6 cases occupées) et de gauche (colonnes de 1, 2 et 3 cubes)." } },
  { id: 'solide-pave-sommets', titre: 'solide : pavé aux sommets nommés', spec: { type: 'solide', forme: 'pave', longueur: 5, largeur: 3, hauteur: 2, sommets: true, alt: "Pavé droit ABCDEFGH de 5 cm de long, 3 cm de large et 2 cm de haut : ABCD est la base du bas, EFGH celle du haut, E au-dessus de A." } },
  { id: 'solide-pyramide-sommets', titre: 'solide : pyramide aux sommets nommés', spec: { type: 'solide', forme: 'pyramide', cote: 4, hauteur: 5, sommets: true, alt: "Pyramide SABCD à base carrée ABCD de côté 4 cm, de sommet S et de hauteur 5 cm." } },
  { id: 'solide-prisme-debout', titre: 'solide : prisme droit debout (base triangulaire)', spec: { type: 'solide', forme: 'prisme', base: 4, hauteurBase: 3, hauteur: 6, sommets: true, alt: "Prisme droit ABCDEF debout : la base ABC est un triangle isocèle de base 4 cm et de hauteur 3 cm ; la hauteur du prisme est 6 cm." } },
  { id: 'solide-patron-pyramide', titre: 'solide : patron de pyramide à base carrée', spec: { type: 'solide', forme: 'pyramide', cote: 4, apotheme: 5, patron: true, alt: "Patron d'une pyramide à base carrée de côté 4 cm : le carré de base entouré de quatre triangles isocèles de hauteur 5 cm, la hauteur d'un triangle étant tracée en pointillés." } },
  { id: 'solide-patron-cone', titre: 'solide : patron de cône', spec: { type: 'solide', forme: 'cone', rayon: 3, generatrice: 5, patron: true, alt: "Patron d'un cône de rayon 3 cm et de génératrice 5 cm : un disque de rayon 3 cm accolé à un secteur circulaire de rayon 5 cm." } },
];

export const DEMOS: Demo[] = brutes.map((d) => ({ id: d.id, titre: d.titre, spec: figureBaseSchema.parse(d.spec) }));
