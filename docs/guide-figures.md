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
Demi-droite graduée d'origine 0.

```yaml
figure:
  type: droite-graduee
  fin: 2                   # dernière graduation entière affichée
  subdivisions: 4          # parts égales par unité
  points: [{ nom: A, num: 3, den: 4 }, { nom: B, num: 7, den: 4 }]   # den : 1 par défaut ; liste vide permise
  alt: "Demi-droite graduée de 0 à 2, unité partagée en quatre ; A d'abscisse 3/4, B d'abscisse 7/4."
```
Validations : `fin` et `subdivisions` entiers ≥ 1 (au plus 24 graduations), points dans [0 ; fin] et **sur une graduation**, noms distincts.
Quand : fractions, décimaux, repérage. Pas pour : nombres relatifs (origine 0 seulement), droite non graduée.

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

## 4. Vérifier

```bash
pnpm content:check --fiche <id>                      # cohérence (erreur) ; avertissement au-delà de 4 figures
pnpm content:figures --fiche <id> --png --out <dossier-hors-depot>   # SVG autonomes + PNG (macOS)
```
Regarder chaque PNG : libellés qui se chevauchent ou sortent du cadre, texte illisible, figure fausse ou trompeuse. Les fichiers sont nommés `<matiere>__<slug>__<emplacement>.png` (`__large` / `__etroite` pour les frises et schémas de phrase). Les PNG sont rendus avec une police de remplacement, donc légèrement plus étroits que sur le site : un léger écart est normal, un chevauchement ne l'est pas.
