# Plan : ajouter des visuels aux fiches

> Statut : **proposition**, à valider après les prototypes (page `/dev/visuels/`, visible avec `PUBLIER_TOUT=1 pnpm dev`).
> Ce plan modifie un contrat figé (le schéma des fiches, IMPLEMENTATION.md §3.5) : il faut donc une décision explicite avant le lot V1.

## 1. Pourquoi, et pour quelles fiches

Aujourd'hui, les fiches sont entièrement textuelles. Or beaucoup de notions se comprennent d'abord en regardant : une figure de géométrie, une droite graduée, une frise chronologique, une carte, une phrase découpée en groupes. Pour un aidant, un bon schéma sert aussi de support à refaire à main levée avec l'élève.

Volume estimé (d'après les titres des 506 fiches) :

| Famille | Fiches concernées (ordre de grandeur) | Types de figures |
|---|---|---|
| Maths : géométrie plane et espace | ~70 | figure de géométrie codée, solide en perspective cavalière, patron |
| Maths : nombres, fonctions, statistiques | ~40 | droite graduée, parts de fraction, repère et courbe, diagrammes |
| Histoire (et EMC pour quelques repères) | ~35 | frise chronologique |
| Géographie | ~35 | carte ou croquis simplifié, schéma |
| Français : grammaire et orthographe | ~40 | schéma de phrase (groupes, chaînes d'accord) |

Pas toutes les fiches : une figure n'est ajoutée que si elle aide vraiment (une à trois par fiche au maximum).

## 2. Principe : décrire la figure, pas la dessiner

Une IA qui écrit du SVG à la main produit des figures fausses (un triangle « 3-4-5 » qui n'a pas ces proportions, un angle « droit » qui ne l'est pas, des libellés qui se chevauchent). On fait donc comme pour les formules avec KaTeX :

1. La fiche contient une **spécification déclarative** courte, en YAML (par exemple : triangle rectangle en B, AB = 5 cm, BC = 12 cm).
2. Des **fonctions TypeScript pures** (`src/lib/figures/`) calculent les coordonnées et produisent le SVG **au build** : aucun JavaScript côté navigateur, aucune bibliothèque externe.
3. Chaque type a une **validation** : la figure est cohérente avec ce qu'elle affirme (angle droit réellement droit, longueurs compatibles, dates triées, mots qui recomposent bien la phrase…). `content:check` refuse une figure incohérente, comme il refuse déjà un calcul faux.

Avantages : figures exactes par construction, style homogène, thème clair/sombre et impression gérés au même endroit, contenu modifiable par un humain sans logiciel de dessin, poids de page minime.

## 3. Types de figures

| Type | Données de la spec | Validation |
|---|---|---|
| `geometrie` (figure plane libre) ; `geometrie-triangle` (triangle défini par ses longueurs) | points nommés par coordonnées, segments, droites, cercles, arcs, polygones, codages (angle droit, longueurs et angles égaux, mesure d'angle, parallèles), libellés de longueur, quadrillage | angles codés droits, segments et angles codés égaux, mesure d'angle affichée, longueurs affichées proportionnelles au dessin, points sur un cercle ou une droite |
| `solide` (cube, pavé, prisme droit à base triangulaire, cylindre, cône, pyramide, boule ; `solide-pave` conservé) | forme, dimensions, patron (cube et pavé), cotes affichées ou masquées ; arêtes cachées calculées | dimensions positives, paramètres cohérents par forme |
| `droite-graduee` | début (négatif possible), fin, subdivisions, libellés tous les k, points (fraction ou décimal) | points dans l'intervalle, abscisses sur une graduation |
| `fraction-parts` | forme (disque, rectangle, barre), nombre de parts, parts coloriées | numérateur ≤ parts (ou plusieurs unités) |
| `repere` (généralise `repere-fonction`, conservé) | fenêtre, axes nommés, droites y = ax + b, points, lignes brisées, segments de lecture | points et lectures sur la droite ou la ligne annoncée, fenêtre cohérente |
| `tableau` | lignes et valeurs, cases « ? », flèches de coefficient | colonnes proportionnelles, coefficient des flèches exact |
| `diagramme` (barres, circulaire, histogramme) | catégories et effectifs | somme des pourcentages, angles du diagramme circulaire |
| `frise` | bornes, événements datés, périodes | dates triées, dans les bornes, conformes aux repères de la fiche |
| `schema-phrase` | phrase, groupes et fonctions, flèches d'accord | les mots recomposent la phrase, étiquettes issues de la terminologie officielle |
| `carte` (lot à part, §6) | fond de carte, lieux, zones, flux, légende | lieux connus, légende complète |

Règles communes : `alt` obligatoire (description textuelle complète, lue par les lecteurs d'écran), légende facultative, aucune information portée par la couleur seule, lisible à 320 px de large et en noir et blanc.

## 4. Modèle de données (changement de contrat)

Ajout **optionnel** au schéma des fiches : les 506 fiches existantes restent valides.

```yaml
comprendre: |
  …
figures:                 # 0 à 2 figures sous « Comprendre »
  - type: geometrie
    alt: "Triangle ABC rectangle en B : AB = 5 cm, BC = 12 cm, AC = 13 cm (hypoténuse)."
    legende: "L'hypoténuse est le côté en face de l'angle droit."
    triangle: { sommets: [A, B, C], angleDroit: B, cotes: { AB: 5, BC: 12, AC: 13 }, unite: cm }
exemples:
  - enonce: "…"
    figure: { type: geometrie, … }   # 0 ou 1 figure par exemple, contre-exemple, question
    solution: "…"
```

- `figureSchema` = union discriminée sur `type` (un sous-schéma par type), dans `src/schemas/figure.ts`.
- Champ `figure` optionnel sur `exemple`, `contreExemple`, `question` et `methode` ; champ `figures` (max 2) au niveau de la fiche, affiché sous « Comprendre ».
- Les fiches `meta.statut: revu` ne reçoivent pas de figure sans demande explicite.

## 5. Lots de travail

| Lot | Contenu | Livrable |
|---|---|---|
| **V0 Prototypes** (en cours) | 6 types en démonstration sur `/dev/visuels/` | avis de l'utilisateur sur le rendu |
| **V1 Socle** | `figureSchema` + champs optionnels, composant `Figure.astro`, intégration dans les blocs, styles (thème, impression), validations branchées sur `content:check`, tests Vitest des validations | une fiche pilote par type, site inchangé ailleurs |
| **V2 Outils de relecture** | `pnpm content:figures` : exporte chaque figure en PNG (pour la relecture visuelle par un agent multimodal ou un humain) et une page galerie `/dev/figures/` | relecture possible sans ouvrir chaque fiche |
| **V3 Maths** | types `geometrie`, `solide`, `droite-graduee`, `fraction-parts`, `repere`, `diagramme` ; ajout par lots (6e, 5e, 4e, 3e) | ~110 fiches illustrées |
| **V4 Histoire et français** | `frise` (une par chapitre d'histoire) et `schema-phrase` | ~75 fiches illustrées |
| **V5 Géographie** | `carte` (voir §6) | ~35 fiches illustrées |
| **V6 Bonus** | page « Repères chronologiques » par niveau, générée à partir des frises ; figures dans la version imprimable | — |

Ordre conseillé : V1 → V2 → V3 (le plus de valeur et le plus vérifiable) → V4 → V5.

## 6. Cartes : un lot à part

Les cartes demandent un **fond de carte** :

- source libre de droits : Natural Earth (domaine public), simplifiée une fois pour toutes et stockée dans le dépôt (monde, Europe, France métropolitaine et outre-mer), quelques dizaines de Ko par fond ;
- projection et simplification faites par un script au moment de l'import, puis rendu SVG au build comme les autres types ;
- frontières historiques (Empire romain, Europe de 1914…) : **pas en v1**, faute de source libre fiable ; en histoire, on préfère la frise et un fond actuel annoté avec prudence.

Il faudra ton accord pour télécharger les fichiers Natural Earth (taille et URL indiquées avant).

## 7. Production des figures (agents)

- Nouvel agent `illustrateur-fiche` (Sonnet) : lit la fiche, décide si une figure aide, écrit la spec (jamais de SVG brut), lance `pnpm content:check --fiche <id>`.
- Relecture : le relecteur existant vérifie la spec contre le texte, plus un contrôle visuel sur les PNG de V2 (chevauchements, lisibilité).
- Lots de 10 à 15 fiches, 5 agents en parallèle au maximum (limites d'usage), en suivant `docs/consignes-generation-masse.md`.
- Règle de charte : la figure illustre **un exemple déjà présent dans la fiche** (mêmes données) ; elle n'introduit aucune notion hors programme ni aucun fait absent du texte.

## 8. Risques

| Risque | Parade |
|---|---|
| Figure fausse ou incohérente avec le texte | spec déclarative + validations + relecture visuelle |
| Libellés qui se chevauchent, illisible sur mobile | placement automatique simple, tests visuels en V2, variante verticale pour les frises |
| Contrat figé modifié | changement optionnel et rétrocompatible, fait dans un seul lot (V1) |
| Poids des pages | SVG inline légers ; fonds de carte simplifiés |
| Droits d'auteur (photos, œuvres) | hors périmètre : uniquement des figures générées ; photos et œuvres d'art éventuellement plus tard, avec licence et crédit obligatoires |

## 9. Décisions à prendre

1. Valider le rendu des prototypes (style, taille, couleurs).
2. Valider la modification du schéma (§4).
3. Cartes : faire le lot V5 avec Natural Earth, ou s'en tenir aux frises et schémas ?
4. Priorité entre maths, histoire, français.
