# Guide des figures

Une figure est une **spécification YAML** dans la fiche ; `src/lib/figures/` calcule le SVG au build (jamais de SVG écrit à la main). Le build et `pnpm content:check` refusent une figure incohérente.
Schémas : `src/schemas/figure.ts`. Relecture visuelle : `pnpm content:figures` (voir §4). Galerie : `/dev/figures/` (avec `PUBLIER_TOUT=1 pnpm dev`).

## 1. Où mettre une figure

| Emplacement | Champ | Affichage |
|---|---|---|
| Sous « Comprendre » (0 à 2) | `figures:` (liste, au niveau de la fiche) | après le texte |
| Dans un exemple | `exemples[i].figure` | entre l'énoncé et la réponse |
| Dans un contre-exemple | `contreExemples[i].figure` | entre l'énoncé et le « Pourquoi » |
| Dans une question | `questions[i].figure` | avant la réponse attendue |
| Dans la méthode | `methode.figure` | après les étapes |

Champs communs à tous les types : `type` (obligatoire), `alt` (obligatoire, non vide), `legende` (facultative, courte, affichée sous la figure), `titre` (facultatif, `<title>` du SVG). Tous les schémas sont **stricts** : un champ inconnu est une erreur. Les dates sont **toujours entre guillemets**.

## 2. Charte (à respecter à chaque figure)

1. **La figure reprend les données d'un exemple ou d'un passage de la fiche** (mêmes nombres, mêmes mots). Elle n'introduit aucun fait, aucune notion, aucune date absents du texte de la fiche.
2. **Ne pas révéler une réponse que l'élève doit chercher** : si l'exemple demande de calculer BC, la figure affiche `?` (`masquer`) ; la solution reste dans le texte.
3. **`alt` décrit complètement ce que montre la figure**, lisible seul (un lecteur d'écran ne voit pas le dessin) : objets, valeurs, positions, relations. Pas de « figure de… », pas de simple répétition de la légende.
4. **1 à 3 figures par fiche** (avertissement au-delà de 4), seulement si la figure aide vraiment à comprendre ou à refaire le dessin avec l'élève. Pas de figure décorative, pas de figure quand le texte suffit.
5. Aucune information portée par la couleur seule ; la figure doit rester lisible à 320 px de large et en noir et blanc.
6. Ne jamais ajouter de figure à une fiche `meta.statut: revu` sans demande explicite.
7. Mettre à jour `meta.majLe`.

## 3. Types

### `geometrie-triangle`
Triangle, éventuellement rectangle, dessiné **à l'échelle** d'après les longueurs.

```yaml
figure:
  type: geometrie-triangle
  sommets: [A, B, C]
  angleDroit: B            # facultatif : sommet de l'angle droit (carré)
  cotes: { AB: 5, BC: 12, AC: 13 }   # les 3 côtés, obligatoires
  unite: cm                # facultatif
  masquer: [BC]            # facultatif : côtés affichés « ? » (la figure reste à l'échelle)
  hypotenuse: true         # facultatif : trait épais, étiquette « hypoténuse » (demande angleDroit)
  alt: "Triangle ABC rectangle en B. AB = 5 cm, AC = 13 cm (hypoténuse) ; BC est inconnue."
```
Validations : trois sommets distincts, trois longueurs > 0, inégalité triangulaire, côtés connus, `angleDroit` réellement droit (Pythagore vérifié, donc `cotes` doit être compatible même si le côté est masqué).
Quand : Pythagore, Thalès, périmètre/aire, construction. Pas pour : quadrilatères, cercles (non disponibles).

### `droite-graduee`
Droite graduée (demi-droite d'origine 0 par défaut ; relatifs avec `debut` négatif).

```yaml
figure:
  type: droite-graduee
  debut: -3                # facultatif (défaut 0) : première graduation entière, négative pour les relatifs
  fin: 2                   # dernière graduation entière affichée
  subdivisions: 4          # parts égales par unité
  libellesTous: 5          # facultatif : un libellé toutes les k graduations (défaut : une par unité)
  points:                  # fraction (num, den) OU décimal (valeur) ; liste vide permise
    - { nom: A, num: 3, den: 4 }
    - { nom: B, valeur: -1.5 }
    - { nom: C, valeur: 2, etiquette: "?" }   # etiquette : texte affiché à la place de la valeur
  alt: "Droite graduée de −3 à 2, unité partagée en quatre ; A d'abscisse 3/4, B d'abscisse −1,5."
```
Validations : `fin` > `debut` (entiers), `subdivisions` ≥ 1 (au plus 40 graduations), chaque point donne une fraction **ou** une valeur, est dans [debut ; fin] et **sur une graduation**, noms distincts. Les anciennes figures (sans `debut`, avec `num`/`den`) restent valides.
Quand : fractions, décimaux (« 2,3 entre 2 et 3 »), repérage, nombres relatifs, comparaison et rangement. Pas pour : droite non graduée.

### `solide-pave`
Pavé droit (ou cube) en perspective cavalière, arêtes cachées en pointillés.

```yaml
figure:
  type: solide-pave
  longueur: 5
  largeur: 4               # profondeur (fuyante)
  hauteur: 3
  unite: cm                # facultatif
  angle: 45                # facultatif (défaut 45, entre 0 et 90 exclus)
  coefficient: 0.5         # facultatif (défaut 0,5, dans ]0 ; 1])
  alt: "Pavé droit en perspective cavalière : 5 cm de long, 4 cm de large et 3 cm de haut."
```
Validations : dimensions > 0, angle et coefficient dans leurs bornes. Quand : volume, aire latérale, vocabulaire (arête, face, sommet). Pas pour : prismes quelconques, cylindres, pyramides (non disponibles).

### `repere-fonction`
Repère orthonormé et droite d'équation y = ax + b.

```yaml
figure:
  type: repere-fonction
  fenetre: { x: [-3, 4], y: [-3, 6] }
  a: 2
  b: 1
  nom: f                   # « f(x) = 2x + 1 » ; avec forme: droite : « (d) : y = 2x + 1 »
  forme: fonction          # facultatif : fonction (défaut) | droite
  points: [{ x: 0 }, { x: 2 }]       # abscisses ; y calculé (si y est donné, il est vérifié)
  graduation: 1            # facultatif (défaut 1)
  alt: "Repère avec la droite de f(x) = 2x + 1, qui monte et passe par (0 ; 1) et (2 ; 5)."
```
Validations : fenêtre valide, droite visible dans la fenêtre, au plus 4 points, points sur la droite et dans la fenêtre, pas trop de graduations. Quand : fonctions linéaires et affines, lecture de a et b. Pas pour : courbes non affines, nuages de points.

### `frise`
Frise chronologique (version large et version étroite pour téléphone, automatiquement).

```yaml
figure:
  type: frise
  debut: 1785
  fin: 1820
  pas: 5                   # facultatif : pas des graduations numérotées
  reperes:                 # triés par date, au plus 10
    - date: "1789"         # AAAA, AAAA-MM ou AAAA-MM-JJ, entre guillemets
      titre: "Début de la Révolution"
      details: ["États généraux (5 mai)"]   # facultatif
  periodes: [{ de: "1793", a: "1794", inclusive: true, libelle: "La Terreur" }]   # bande hachurée ; inclusive : « a » = fin de l'année
  regimes:                 # bandes ; sans chevauchement, ordre chronologique
    - { de: "1804", a: "1815", libelle: "Empire" }
  alt: "Frise de 1785 à 1820 : …"      # liste TOUS les repères et bandes, dans l'ordre
```
Années **avant J.-C.** : écrire l'année négative, entre guillemets pour les dates (`"-753"`, `debut: -800`) ; affichage « 753 av. J.-C. », sans année 0 (1 av. J.-C. précède 1). Les années inférieures à 1000 s'écrivent avec ou sans zéros initiaux (`"303"` ou `"0303"`). La version étroite a une hauteur bornée (≈ 1 000) : sur de longues durées, seules les graduations principales sont numérotées.
Validations : `debut` < `fin`, dates valides, triées, dans les bornes ; périodes et régimes cohérents. Les dates doivent être celles du texte de la fiche. Quand : un chapitre d'histoire (5 à 8 repères). Pas pour : une seule date, une comparaison de durées trop fines, des événements que la fiche ne cite pas.

### `schema-phrase` (variante `constituants`)
Phrase découpée en groupes encadrés, avec leur fonction.

```yaml
figure:
  type: schema-phrase
  variante: constituants
  phrase: "Ce matin, mes cousins construisent une cabane dans le jardin."
  groupes:                 # leurs textes, joints par un espace, doivent redonner exactement la phrase
    - { texte: "Ce matin,", etiquette: "complément circonstanciel", pointille: true }
    - { texte: "mes cousins", etiquette: "sujet" }
    - { texte: "construisent", etiquette: "verbe", accent: true }
    - { texte: "une cabane", etiquette: "COD" }
    - { texte: "dans le jardin.", etiquette: "complément circonstanciel", pointille: true }
  englobants: [{ de: 2, a: 3, etiquette: "groupe verbal" }]   # facultatif : indices de groupes contigus
  alt: "…"
```
Validations : les groupes recomposent la phrase, étiquettes non vides, indices d'englobants valides. Étiquettes : **terminologie officielle** (`docs/terminologie-grammaticale.md`). Quand : fonctions dans la phrase simple. Pas pour : phrases complexes très longues.

### `schema-phrase` (variante `accord`)
Mots de la phrase avec flèches d'accord.

```yaml
figure:
  type: schema-phrase
  variante: accord
  phrase: "Les fleurs que Léa a cueillies sont dans le vase."
  mots:                    # texte + terminaison, joints par un espace, redonnent la phrase
    - { texte: "Les" }
    - { texte: "fleurs" }
    - { texte: "que", note: "COD =|les fleurs" }     # note sous le mot ; « | » = retour à la ligne
    - { texte: "Léa" }
    - { texte: "a" }
    - { texte: "cueilli", terminaison: "es", note: "participe passé" }   # « es » mis en évidence
    - { texte: "sont" }
    - { texte: "dans" }
    - { texte: "le" }
    - { texte: "vase." }
  fleches: [{ de: 2, vers: 5, etiquette: "féminin pluriel" }]   # indices de mots ; le mot d'arrivée a une terminaison
  retours: [6]             # indices des mots qui commencent une ligne dans la version étroite
  alt: "…"
```
Validations : les mots recomposent la phrase, indices de flèches valides, flèche vers un mot avec terminaison, notes sans chevauchement, flèches sur une même ligne en version étroite (régler `retours`). Quand : accords (participe passé, sujet-verbe, groupe nominal). Pas pour : conjugaison, analyse de fonctions (utiliser `constituants`).

## 3 bis. Types pour les maths

Tous suivent la charte du §2 : les données de la figure sont celles d'un exemple de la fiche, `?` pour une réponse à chercher, `alt` complet. Une démonstration de chaque type est dans `src/pages/dev/figures/_demos.ts` (galerie `/dev/figures/#exemples-de-types`, ou `pnpm content:figures --demo --png`).

### `geometrie`
Figure plane générale. Les points sont donnés par des **coordonnées abstraites** (repère caché orthonormé, y vers le haut) ; le dessin est à l'échelle, donc les longueurs et angles de la figure sont ceux des coordonnées. Les noms des points sont placés automatiquement à l'extérieur de la figure.

```yaml
figure:
  type: geometrie
  points: { A: [0, 0], B: [4, 0], C: [4, 3] }
  polygones: [{ sommets: [A, B, C], remplir: true }]
  anglesDroits: [{ en: B, entre: [A, C] }]
  longueurs:
    - { de: A, a: B, texte: "4 cm" }
    - { de: B, a: C, texte: "3 cm" }
    - { de: A, a: C, texte: "?" }
  alt: "Triangle ABC rectangle en B, AB = 4 cm, BC = 3 cm ; AC est inconnue."
```
Éléments (tous facultatifs, `style: plein | pointille | accent`) :
`segments: [{ de, a }]` · `droites: [{ par: [A, B], nom: "(d)", contient: [C] }]` (prolongées jusqu'au cadre) · `demiDroites: [{ origine, par }]` · `polygones: [{ sommets, remplir }]` · `cercles: [{ centre, rayon | par, contient: [..], nom: "(C)" }]` · `arcs: [{ centre, de, a, sens }]`.
Codages : `anglesDroits: [{ en, entre: [A, C] }]` · `segmentsEgaux: [{ marque: 1, segments: [[A, B], [C, D]] }]` (1, 2 ou 3 traits) · `anglesEgaux: [{ marque: 1, angles: [{ en, entre }, …] }]` · `angles: [{ en, entre, mesure: 40 | "?", nom: "α" }]` (arc + mesure affichée) · `parallelismes: [{ marque: 1, segments: [[A, B], [D, C]] }]` (chevrons) · `longueurs: [{ de, a, texte, cote: gauche | droite }]` (« 4 cm », « ? », « x »).
Options : `nomsCaches: [P, Q]` (points sans nom, ex. pour définir un axe) · `afficherGrille: true` (quadrillage de pas 1 = une unité de coordonnées ; le cadre est arrondi aux entiers).
Validations : références existantes, points confondus refusés ; angle droit codé réellement droit (±0,5°) ; segments codés égaux réellement égaux (±1 %) ; angles codés égaux (±1°) ; mesure affichée = angle calculé (±1°) ; flèches de parallélisme : segments réellement parallèles (±0,5°) ; longueurs numériques affichées proportionnelles aux longueurs dessinées (±2 %, les « ? » et les inconnues « x » sont ignorées ; une même unité est supposée) ; point annoncé sur un cercle (`contient`, ±1 %) ou sur une droite réellement dessus.
Quand : triangles, quadrilatères usuels, cercles, médiatrice et bissectrice (construction), Pythagore, Thalès, trigonométrie, angles (somme, alternes-internes), symétries axiale et centrale, translation et rotation sur quadrillage, parallélisme et perpendicularité. Pas pour : courbes de fonctions (`repere`), solides (`solide`), figures qui exigent des constructions dont les coordonnées ne sont pas exactes (les calculer).
`geometrie-triangle` reste disponible pour un triangle défini par ses seules longueurs.

### `solide`
Solide en perspective cavalière (angle 45°, coefficient 0,5 par défaut) : cube, pavé, prisme droit à base triangulaire, cylindre, cône, pyramide, boule. Les arêtes cachées sont calculées (visibilité des faces), donc toujours justes.

```yaml
figure:
  type: solide
  forme: cylindre          # cube | pave | prisme | cylindre | cone | pyramide | boule
  rayon: 3
  hauteur: 5
  unite: cm                # facultatif (défaut cm)
  alt: "Cylindre de rayon 3 cm et de hauteur 5 cm."
```
Paramètres par forme : `cube` : `cote` · `pave` : `longueur`, `largeur`, `hauteur` · `prisme` : `base`, `hauteurBase` (hauteur du triangle de base), `profondeur`, `decalage` facultatif (position du sommet, défaut isocèle ; 0 = triangle rectangle) · `cylindre`, `cone` : `rayon`, `hauteur` · `pyramide` : `hauteur` et `cote` (base carrée) ou `longueur` + `largeur` · `boule` : `rayon`.
Options : `cotes: false` (aucune dimension) · `masquer: [hauteur]` (dimension affichée « ? ») · `angle`, `coefficient` · `patron: true` (cube et pavé : patron en croix, faces nommées avec leurs dimensions, au lieu de la perspective).
Validations : dimensions > 0, paramètres obligatoires présents, paramètres d'une autre forme refusés, `patron` réservé au cube et au pavé, angle dans ]0 ; 90[, coefficient dans ]0 ; 1].
Quand : vocabulaire des solides, volumes et aires (pavé, prisme, cylindre, pyramide, cône, boule), agrandissement-réduction, patrons. `solide-pave` reste disponible. Cylindre, cône et boule sont dessinés avec une base elliptique de rapport fixe (0,32).

### `fraction-parts`
Disque, rectangle ou barre partagés en parts égales, avec parts coloriées (couleur **et** hachures).

```yaml
figure:
  type: fraction-parts
  forme: disque            # disque | rectangle | barre
  parts: 3                 # parts égales par unité
  coloriees: 4             # parts coloriées au total (peut dépasser `parts` s'il y a plusieurs unités)
  unites: 2                # facultatif (défaut 1) : nombre d'unités dessinées, de 1 à 6
  afficherFraction: true   # facultatif (défaut oui) : « 4/3 » sous la figure
  alt: "Deux disques partagés en 3 parts égales ; 4 parts sont coloriées : 4/3."
```
Validations : `parts` entier de 1 à 24, `unites` de 1 à 6, `coloriees` ≥ 0 et ≤ `parts` × `unites`.
Quand : sens de la fraction (6e), fractions supérieures à 1, fractions égales, comparaison, fraction d'une quantité (barre). Mettre `afficherFraction: false` si la fraction est à trouver.

### `diagramme`
Trois variantes (`variante`).

```yaml
figure:                    # barres
  type: diagramme
  variante: barres
  categories: [{ nom: Football, valeur: 12 }, { nom: Basket, valeur: 8 }]
  axeVertical: { titre: "Nombre d'élèves", pas: 2, max: 12 }   # tout facultatif ; pas et max automatiques
  axeHorizontal: { titre: "Sport pratiqué" }
  afficherValeurs: true    # facultatif (défaut oui)
  alt: "…"
```
```yaml
figure:                    # circulaire : chaque secteur donne UNE mesure, la même pour tous
  type: diagramme
  variante: circulaire
  secteurs: [{ nom: Maths, pourcentage: 40 }, { nom: Français, pourcentage: 60 }]   # ou angle: 150, ou valeur: 12
  afficher: pourcentage    # facultatif : pourcentage | angle | valeur | aucun (diagramme à compléter)
  unite: élèves            # facultatif, ajoutée aux valeurs
  alt: "…"
```
```yaml
figure:                    # histogramme : classes [de ; a[ contiguës et de même amplitude
  type: diagramme
  variante: histogramme
  classes: [{ de: 150, a: 160, valeur: 4 }, { de: 160, a: 170, valeur: 9 }]
  axeVertical: { titre: "Effectif" }
  axeHorizontal: { titre: "Taille (cm)" }
  alt: "…"
```
Le diagramme circulaire a une légende avec **motifs** (hachures différentes par secteur : lisible en noir et blanc), 2 à 8 secteurs.
Validations : valeurs ≥ 0 ; `axeVertical.max` ≥ plus grande valeur, `pas` > 0, au plus 20 graduations ; circulaire : même sorte de mesure partout, somme des pourcentages = 100 (±0,01), des angles = 360° (±0,1°), `afficher: valeur` seulement avec des `valeur` ; histogramme : classes contiguës, même amplitude, début < fin.
Quand : statistiques (lecture, construction, effectifs, fréquences), proportions (pourcentages, angles). Pas pour : courbes (`repere` avec `lignes`).

### `repere`
Repère général (généralise `repere-fonction`, qui reste disponible) : droites `y = ax + b`, points nommés, ligne brisée, segments de lecture.

```yaml
figure:
  type: repere
  fenetre: { x: [0, 60], y: [0, 12] }
  orthonorme: false        # facultatif (défaut oui) : non = échelles indépendantes (grandeurs)
  axes: { x: { nom: "temps (min)", graduation: 10 }, y: { nom: "distance (km)", graduation: 2 } }   # facultatif
  grille: true             # facultatif (défaut oui)
  droites: [{ a: 2, b: 1, nom: d, forme: droite }]        # « (d) : y = 2x + 1 » ; forme: fonction → « d(x) = … »
  points: [{ nom: A, x: 1, y: 3, sur: d, coordonnees: true }]   # sur : droite ou ligne nommée (vérifié)
  lignes: [{ nom: trajet, points: [[0, 0], [20, 6], [30, 6], [60, 12]], marqueurs: true }]
  lectures: [{ x: 20, y: 6, sur: trajet, depuis: x, etiquettes: { y: "?" } }]   # pointillés + flèches
  alt: "…"
```
Les axes se croisent en (0 ; 0) si l'origine est dans la fenêtre, sinon au bord (origine non nulle : fenêtre `x: [10, 50]`). Graduations automatiques ou `axes.x.graduation`. `lectures.depuis: x` lit une image (on part de l'axe des abscisses), `depuis: y` lit un antécédent ; `etiquettes` remplace la valeur lue (« ? »).
Validations : fenêtre valide, droites visibles dans la fenêtre, points et lignes dans la fenêtre, `sur` (point ou lecture) vérifié (sur la droite, ou sur la ligne brisée, interpolation entre points), noms de droites et lignes distincts, au plus 4 droites, 3 lignes, 20 points, 4 lectures, 24 graduations par axe.
Quand : fonctions linéaires et affines, proportionnalité (droite passant par l'origine), lecture d'image et d'antécédent, graphiques de grandeurs (distance-temps, prix-quantité), repérage et nuages de points. Pas pour : courbes non affines tracées avec peu de points (utiliser `lignes` avec des points exacts).

### `tableau`
Tableau de valeurs ou de proportionnalité, avec flèches de coefficient.

```yaml
figure:
  type: tableau
  proportionnel: true      # facultatif : vérifie que les colonnes complètes sont proportionnelles
  lignes:
    - { entete: "Farine (g)", valeurs: [200, 400, 600, "?"] }
    - { entete: "Œufs", valeurs: [1, 2, 3, 5] }
  flechesColonnes: [{ de: 0, vers: 1, coefficient: 2 }]   # au-dessus : « × 2 » ; operation: diviser → « ÷ 2 »
  flechesLignes: [{ de: 0, vers: 1, coefficient: 0.005 }]  # à droite : coefficient de proportionnalité
  alt: "…"
```
Une case est un nombre, un texte numérique (`"1,5"`) ou un texte libre (`"?"`, affiché en accent et gras). Validations : 1 à 4 lignes, 2 à 8 colonnes, lignes de même longueur ; si `proportionnel`, chaque ligne est proportionnelle à la première sur les colonnes complètes (0 ↔ 0) ; chaque flèche (même sans `proportionnel`) indique le bon coefficient sur toutes les cases connues.
Quand : proportionnalité (coefficient, passage à l'unité, quatrième proportionnelle, pourcentages), tableaux de valeurs d'une fonction, conversions. Pas pour : tableaux de données statistiques riches (utiliser `diagramme`).

## 4. Vérifier

```bash
pnpm content:check --fiche <id>                      # cohérence (erreur) ; avertissement au-delà de 4 figures
pnpm content:figures --fiche <id> --png --out <dossier-hors-depot>   # SVG autonomes + PNG (macOS)
pnpm content:figures --demo [préfixe] --png --out <dossier-hors-depot>   # démonstrations de types (_demos.ts)
```
Regarder chaque PNG : libellés qui se chevauchent ou sortent du cadre, texte illisible, figure fausse ou trompeuse. Les fichiers sont nommés `<matiere>__<slug>__<emplacement>.png` (`__large` / `__etroite` pour les frises et schémas de phrase). Les PNG sont rendus avec une police de remplacement, donc légèrement plus étroits que sur le site : un léger écart est normal, un chevauchement ne l'est pas.
