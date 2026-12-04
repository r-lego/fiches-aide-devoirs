# Fonds de carte : sources, licences, méthode

Fonds produits par `pnpm content:fonds` (script `scripts/import-fonds-carte.ts`) à partir de GeoJSON téléchargés le **2026-12-04** dans `data-raw/cartes/` (dossier ignoré par git ; ne pas committer les données brutes). Les fonds eux-mêmes (`monde.json`, `europe.json`, `france.json`) sont versionnés.

| Fond | Données | Licence | Projection | Taille |
|---|---|---|---|---|
| `monde.json` | Natural Earth, `ne_110m_admin_0_countries` (1:110 000 000), sans l'Antarctique, latitudes −57° à 84° | domaine public | Equal Earth (équivalente), méridien central 0° | ≈ 76 Ko |
| `europe.json` | Natural Earth, `ne_50m_admin_0_countries` (1:50 000 000) | domaine public | conique conforme de Lambert, parallèles 35° et 65°, origine 52° N 12° E | ≈ 94 Ko |
| `france.json` | régions : dépôt gregoiredavid/france-geojson, `regions-version-simplifiee` (données IGN) ; pays voisins : Natural Earth 1:50m | Licence ouverte Etalab 2.0 ; domaine public | conique conforme de Lambert, parallèles 44° et 49°, origine 46,5° N 3° E | ≈ 63 Ko |

## Méthode

1. Sélection des zones (identifiant : code ISO A3 pour les pays, `ADM0_A3` quand l'ISO vaut −99 ; code INSEE pour les régions ; Kosovo = `XKX`). Nom français : `NAME_FR` de Natural Earth, `nom` du fichier des régions.
2. Densification des segments (> 1,5°), projection (`src/lib/figures/projection.ts`, la même fonction sert au rendu des points et flèches), découpe au cadre du fond.
3. Simplification de Douglas-Peucker en pixels du fond : tolérance **fine** (`d` : 0,4 px monde, 0,3 px Europe, 0,25 px France) pour la variante large, **grossière** (`dn` : 0,9 / 0,7 / 0,6 px) pour la variante étroite (≈ 340 px). Coordonnées arrondies à 0,1 px, chemins SVG relatifs.
4. Les anneaux de moins de 1,5 px² sont supprimés, sauf le plus grand de chaque zone et ceux des petits États et îles listés dans le script (Malte, Chypre, Luxembourg, Andorre, Monaco, Saint-Marin, Vatican, Liechtenstein, Monténégro, Kosovo, Corse).

## Limites

- **Outre-mer** : non représentés (le fond `france` est la métropole ; le fond `monde` contient les territoires d'outre-mer à leur position réelle, minuscules). Des encarts seront ajoutés plus tard si une fiche en a besoin.
- Les **frontières** sont celles de Natural Earth (version « de facto » pour les territoires disputés : Crimée, Sahara occidental, Cachemire, Kosovo…). Une carte ne doit pas faire d'affirmation sur un territoire contesté qui ne figure pas dans la fiche.
- Pas de frontières historiques (Empire romain, Europe de 1914…) : source libre fiable manquante.
- Les petits États et îles de moins de ≈ 2 px à l'échelle du fond n'apparaissent que comme un point.
- Régénérer : placer les trois GeoJSON dans `data-raw/cartes/` (noms ci-dessus) puis `pnpm content:fonds`. Un identifiant de zone publié ne change pas.
