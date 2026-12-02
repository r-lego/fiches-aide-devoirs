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
];

export const DEMOS: Demo[] = brutes.map((d) => ({ id: d.id, titre: d.titre, spec: figureBaseSchema.parse(d.spec) }));
