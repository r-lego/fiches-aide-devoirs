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

`droite-graduee` — options :
- `deplacements: [{ de: -4, a: 5 }]` : flèches au-dessus de l'axe d'une abscisse à l'autre, étiquette par défaut « + 9 » / « − 4 » (`a − de`) ou `etiquette: "…"` ; extrémités sur des graduations ; les flèches qui se recouvrent sont étagées. Quand : addition et soustraction de relatifs.
- `libellesTous` : jusqu'à 60 graduations si `libellesTous` > 1 (libellés espacés), 40 sinon.
- `loupe: { de: 7.3, a: 7.4, subdivisions: 10, libellesTous: 5 }` : sous l'axe, la portion [de ; a] (deux graduations de l'axe) agrandie et partagée en parts égales (centièmes) ; `points: [{ nom: A, valeur: 7.34, sur: loupe }]` place un point sur la loupe (vérifié sur ses graduations). Quand : lecture de centièmes, encadrement.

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
Les libellés de bandes (`periodes`, `regimes`) qui ne tiennent pas dans la bande sont placés à côté, repliés sur plusieurs lignes et recalés dans le cadre ; `pnpm content:check` signale en avertissement tout débordement hors cadre restant (`friseDebordements`).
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
  fleches: [{ de: 2, vers: 5, etiquette: "féminin pluriel" }]   # indices de mots ; le mot d'arrivée a une terminaison ; peut aussi pointer vers un mot placé avant
  retours: [6]             # indices des mots qui commencent une ligne dans la version étroite
  alt: "…"
```
Plusieurs flèches peuvent arriver au **même mot** (« un garçon et une fille attentifs » : `{ de: 1, vers: 5, etiquette: "masculin pluriel" }` et `{ de: 4, vers: 5, etiquette: "masculin pluriel" }`) : les pointes sont écartées, une **seule étiquette commune** est affichée (les autres flèches la répètent ou n'en ont pas ; des étiquettes différentes sont refusées) ; `etiquette` est facultative. Les arcs sont relevés automatiquement quand des étiquettes ou des arcs se chevauchent. La ponctuation finale d'une terminaison (`"e,"`, `"ent."`) est affichée à côté du mot, sans soulignement ni gras.
Validations : les mots recomposent la phrase, indices de flèches valides, flèche vers un mot avec terminaison, notes sans chevauchement, flèches sur une même ligne en version étroite (régler `retours`). Quand : accords (participe passé, sujet-verbe, groupe nominal). Pas pour : conjugaison, analyse de fonctions (utiliser `constituants`).

### `schema-phrase` (variante `propositions`)
Phrase complexe découpée en propositions encadrées, mots de liaison en évidence, nature du lien.

```yaml
figure:
  type: schema-phrase
  variante: propositions
  phrase: "Je pense que tu as raison, mais il hésite."
  elements:                # dans l'ordre ; propositions (cadre + étiquette) et liens hors cadre (`lien: true`)
    - { texte: "Je pense", etiquette: "proposition principale" }
    - { texte: "que tu as raison", liaison: "que", nature: subordination, etiquette: "subordonnée complétive" }
    - { texte: ",", lien: true, nature: juxtaposition }
    - { texte: "mais", lien: true, nature: coordination }
    - { texte: "il hésite.", etiquette: "proposition principale" }
  retours: []              # facultatif : indices d'éléments qui commencent une ligne en version étroite
  alt: "…"
```
`liaison` : mot de liaison compris dans la proposition (« que », « qui », « parce que »), souligné en accent ; `nature` : `juxtaposition | coordination | subordination` (affichée sous le lien). Les `texte` (joints par une espace, sauf avant une ponctuation isolée) recomposent la phrase. Étiquettes : terminologie officielle ; des numéros (« 1 », « 2 ») conviennent aussi. Validations : recomposition, `etiquette` obligatoire sur une proposition, `nature` obligatoire sur un lien, `liaison` présente dans le texte, un lien entre deux propositions. Limite : propositions contiguës (une relative enchâssée au milieu d'une principale se décrit mal : voir `groupe-nominal`). Quand : phrase complexe, juxtaposition / coordination / subordination.

### `schema-phrase` (variante `groupe-nominal`)
Noyau mis en évidence, expansions encadrées et étiquetées, flèches de rattachement au noyau.

```yaml
figure:
  type: schema-phrase
  variante: groupe-nominal
  phrase: "Le petit chat de Léa"
  mots:
    - { texte: "Le", etiquette: "déterminant" }                      # mot simple (étiquette facultative)
    - { texte: "petit", role: expansion, etiquette: "adjectif épithète" }
    - { texte: "chat", role: noyau, etiquette: "noyau" }
    - { texte: "de Léa", role: expansion, etiquette: "complément du nom" }
  retours: [3]             # facultatif (version étroite)
  alt: "…"
```
Un seul `noyau` ; chaque `expansion` a une `etiquette` et reçoit une flèche vers le noyau. Validations : recomposition, un seul noyau, étiquettes, expansions sur la **même ligne** que le noyau dans les deux versions (version étroite : environ 4 mots courts ; sinon régler `retours` ou raccourcir). Quand : expansions du nom (épithète, complément du nom, relative).

### `schema-phrase` (variante `reprise`)
Flèche d'un pronom vers son antécédent (ou de tout mot vers un autre mot du texte).

```yaml
figure:
  type: schema-phrase
  variante: reprise
  phrase: "Ma sœur adore ce livre : elle le relit souvent."
  mots: [{ texte: "Ma" }, { texte: "sœur", accent: true }, { texte: "adore" }, { texte: "ce" }, { texte: "livre" }, { texte: ":" }, { texte: "elle", accent: true }, { texte: "le" }, { texte: "relit" }, { texte: "souvent." }]
  fleches: [{ de: 6, vers: 1, etiquette: "reprend" }]    # du pronom vers l'antécédent
  retours: [5]
  alt: "…"
```
`accent: true` encadre le mot ; notes et flèches multiples comme pour `accord` (mots sans terminaison). Validations : recomposition, indices valides, flèches sur une même ligne en version étroite. Quand : pronoms et reprises, chaînes de référence.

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
Codages : `anglesDroits: [{ en, entre: [A, C] }]` · `segmentsEgaux: [{ marque: 1, segments: [[A, B], [C, D]] }]` (1, 2 ou 3 traits) · `anglesEgaux: [{ marque: 1, angles: [{ en, entre }, …] }]` · `angles: [{ en, entre, mesure: 40 | "?", nom: "α" }]` (arc + mesure affichée) · `parallelismes: [{ marque: 1, segments: [[A, B], [D, C]] }]` (chevrons) · `longueurs: [{ de, a, texte, cote: gauche | droite }]` (« 4 cm », « ? », « x »). Un libellé se pose au milieu du segment ; s'il y gêne le nom d'un point (milieu, pied de hauteur), un autre libellé (diagonales qui se croisent) ou un trait, il est décalé le long du segment et/ou de l'autre côté.
Options : `nomsCaches: [P, Q]` (points sans nom) · `pointsInvisibles: [P, Q]` (ni marque ni nom : points d'appui d'une droite, typiquement un axe de symétrie `droites: [{ par: [P, Q], nom: "(d)" }]`) · `afficherGrille: true` (quadrillage de pas 1 = une unité de coordonnées ; le cadre est arrondi aux entiers).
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
Options : `cotes: false` (aucune dimension) · `masquer: [hauteur]` (dimension affichée « ? ») · `angle`, `coefficient` · `sommets: true` (cube, pavé, prisme, pyramide : sommets nommés, convention ABCD en bas, EFGH en haut avec E au-dessus de A ; S pour le sommet d'une pyramide ; ABC / DEF pour un prisme).
`prisme` : `profondeur` = prisme couché (défaut) ; **`hauteur` à la place = prisme debout** (triangle de base à plat ; `hauteurBase` tracée en pointillés dans la base).
`patron: true` : cube et pavé (patron en croix, faces nommées avec leurs dimensions) ; **pyramide à base carrée** (`cote` + `hauteur` ou `apotheme`, le carré entouré de 4 triangles ; `apotheme` = hauteur d'une face, vérifiée avec `hauteur` si les deux sont donnés) ; **cône** (`rayon` + `hauteur` ou `generatrice` : disque + secteur de rayon la génératrice, tangent au disque ; `generatrice` affichée si donnée ou `masquer`).
**`forme: empilement`** : cubes empilés sur une grille.
```yaml
figure:
  type: solide
  forme: empilement
  empilement: [[3, 1, 0], [2, 1, 1], [1, 0, 0]]   # hauteurs ; 1re ligne = devant, 1re colonne = à gauche ; grille ≤ 5×5, hauteurs 0 à 6
  vues: [face, dessus, gauche]                      # facultatif : vues orthogonales sous la perspective
  perspective: true                                 # facultatif ; false = uniquement les vues
  alt: "…"
```
Seules les faces visibles (devant, dessus, droite) sont dessinées. Vue de gauche : de gauche à droite, du fond vers le devant.
Validations : dimensions > 0, paramètres obligatoires présents, paramètres d'une autre forme refusés, `patron` réservé au cube, au pavé, à la pyramide à base carrée et au cône, prisme avec `profondeur` ou `hauteur` (pas les deux), `sommets` hors patron, grille d'empilement rectangulaire, angle dans ]0 ; 90[, coefficient dans ]0 ; 1].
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
**Double entrée** : `doubleEntree: true` — la première ligne donne les en-têtes de colonnes (son `entete` est la case de coin : « + », « × »), chaque autre ligne a son en-tête (jusqu'à 8 lignes) ; `misesEnEvidence: [{ ligne: 1, colonne: 5 }]` colore des cases (indices de `lignes` et de `valeurs`, aussi utilisable sans double entrée). Exemple : somme de deux dés, 6×6, cases de somme 7 en diagonale.
```yaml
figure:
  type: tableau
  doubleEntree: true
  lignes:
    - { entete: "+", valeurs: [1, 2, 3, 4, 5, 6] }
    - { entete: "1", valeurs: [2, 3, 4, 5, 6, 7] }
    # … une ligne par valeur du second dé
  misesEnEvidence: [{ ligne: 1, colonne: 5 }, { ligne: 2, colonne: 4 }]
  alt: "…"
```
Une case est un nombre, un texte numérique (`"1,5"`) ou un texte libre (`"?"`, affiché en accent et gras). Validations : 1 à 4 lignes (8 en double entrée), 2 à 12 colonnes, lignes de même longueur, cases mises en évidence existantes, `doubleEntree` incompatible avec `proportionnel` ; si `proportionnel`, chaque ligne est proportionnelle à la première sur les colonnes complètes (0 ↔ 0) ; chaque flèche (même sans `proportionnel`) indique le bon coefficient sur toutes les cases connues.
Quand : proportionnalité (coefficient, passage à l'unité, quatrième proportionnelle, pourcentages), tableaux de valeurs d'une fonction, conversions. Pas pour : tableaux de données statistiques riches (utiliser `diagramme`).

### `arbre`
Arbre de choix à 1 ou 2 niveaux (probabilités), horizontal : issues sur les nœuds, probabilités sur les branches.

```yaml
figure:
  type: arbre
  racine: "Tirage"         # facultatif
  branches:
    - issue: R
      proba: "2/5"         # fraction « 2/5 », décimal (0,4) ou « ? »
      suite:               # facultatif : second niveau
        - { issue: R, proba: "1/4", resultat: "1/10" }   # resultat : texte à droite de la feuille
        - { issue: V, proba: "3/4", resultat: "3/10" }
    - issue: V
      proba: "3/5"
      suite:
        - { issue: R, proba: "2/4", resultat: "3/10" }
        - { issue: V, proba: "2/4", resultat: "3/10" }
  alt: "…"
```
Validations : 1 à 5 branches par nœud, 10 feuilles au plus, probabilités lisibles et dans [0 ; 1], **somme égale à 1 par nœud quand toutes les probabilités sont fournies** (une « ? » désactive le contrôle de ce nœud), `resultat` sur les feuilles. Mettre `?` pour une probabilité à trouver. Quand : probabilités (3e), expériences à deux épreuves, dénombrement.

### `carte`
Fond de carte (monde, Europe, France métropolitaine) avec zones à motifs, lieux étiquetés, flux, textes et légende. Fonds dans `src/lib/figures/fonds/` (sources et licences : `SOURCES.md` ; régénération : `pnpm content:fonds`). Deux variantes basculées en CSS : **large** (noms écrits à côté des points) et **étroite** (~340 px : lieux numérotés, noms listés sous la carte).

```yaml
figure:
  type: carte
  fond: europe                   # monde | europe | france
  cadre: { sud: 35.5, nord: 54.5, ouest: -10, est: 19 }   # facultatif : zoom (rectangle lat/lon dans le fond)
  zones:                         # identifiant → style ; les autres zones restent en gris clair
    FRA: aplat-fonce             # aplat-fonce | aplat-clair | hachures | pointilles | croise
    DEU: hachures
  points:                        # lieux ; `nom` = identifiant et étiquette
    - { nom: Strasbourg, lat: 48.58, lon: 7.75, symbole: carre, taille: moyen, cote: se }
    - { nom: Lille, lat: 50.63, lon: 3.06 }
  fleches:                       # flux : de/vers = nom de point ou [lat, lon] ; `via` = étapes [lat, lon]
    - { de: Lille, vers: Strasbourg, epaisseur: 3, style: plein, courbure: 0.2 }
  textes:                        # mers, océans (lat/lon) ; `court` pour la variante étroite
    - { texte: Mer du Nord, lat: 56.5, lon: 3, court: Nord }
  legendeCarte:                  # légende de la carte (ordre = ordre d'affichage) ; `legende` reste la légende de la figure
    titre: Légende               # facultatif
    entrees:
      - { style: aplat-fonce, texte: France }
      - { style: hachures, texte: Allemagne }
      - { symbole: carre, texte: "Siège d'institution" }
  alt: "…"
```
- Identifiants de zones : code **ISO A3** pour un pays (`FRA`, `DEU`, `CHN`…), code **INSEE** pour une région du fond `france` (`84` = Auvergne-Rhône-Alpes, `93` = Provence-Alpes-Côte d'Azur…). Liste complète : `pnpm content:figures --zones monde|europe|france`.
- `symbole` : `rond` (défaut), `carre`, `triangle`, `losange`, `etoile` ; `taille` : `petit`, `moyen` (défaut), `grand` ; `cote` : côté préféré de l'étiquette (`e`, `o`, `n`, `s`, `ne`, `no`, `se`, `so`). Les étiquettes sont placées automatiquement sans chevauchement (trait de rappel si elles s'éloignent) ; `sansEtiquette: true` pour un point qui ne sert que d'extrémité de flèche.
- L'information n'est jamais portée par la couleur seule : zones à motifs reprises dans la légende, lieux nommés (large) ou numérotés (étroite).
- **Validations** : identifiants de zones existants dans le fond ; **chaque style de zone utilisé et chaque style de flèche figurent dans `legendeCarte`** (et aucune entrée inutile) ; dès qu'il y a plusieurs symboles, tous sont dans la légende ; points, étapes de flèches et textes **dans le cadre** ; flèches qui référencent des points existants ; au plus **12 points étiquetés** (25 points, 8 flèches, 8 textes). Avertissement (non bloquant) si une étiquette ne trouve pas d'emplacement libre ou si un texte déborde.
- **Charte** : chaque lieu, chiffre ou fait de la carte figure dans le texte de la fiche ; coordonnées exactes ; pas de frontière ni d'appartenance contestable non écrite dans la fiche ; pas de frontières historiques (fonds actuels seulement) ; outre-mer non représenté (v1).
- Une route maritime ou un flux est un **schéma** : le dire dans la légende (« schématique »).
- Quand : géographie (situer, repérer les lieux cités, flux, routes maritimes, croquis). Pas pour : cartes historiques (Empire romain…), cartes à très grande échelle.

## 4. Vérifier

```bash
pnpm content:check --fiche <id>                      # cohérence (erreur) ; avertissement au-delà de 4 figures
pnpm content:figures --fiche <id> --png --out <dossier-hors-depot>   # SVG autonomes + PNG (Chrome/Chromium headless si installé, à la taille exacte de la figure, police Luciole ; repli qlmanage sur macOS, qui recadre à 900×900)
pnpm content:figures --demo [préfixe] --png --out <dossier-hors-depot>   # démonstrations de types (_demos.ts)
pnpm content:figures --zones <monde|europe|france>   # identifiants et noms des zones d'un fond de carte
```
Regarder chaque PNG : libellés qui se chevauchent ou sortent du cadre, texte illisible, figure fausse ou trompeuse. Les fichiers sont nommés `<matiere>__<slug>__<emplacement>.png` (`__large` / `__etroite` pour les frises et schémas de phrase). Avec Chrome (`CHROME_BIN` pour indiquer un autre exécutable), les PNG utilisent la police Luciole du site à taille exacte : frises larges et variantes étroites ne sont plus coupées. Avec le repli `qlmanage`, la police est de remplacement (un léger écart est normal, un chevauchement ne l'est pas).
