# Fiches Repères — aide aux devoirs, de la 6e à la 3e

Des fiches courtes et claires pour les personnes qui aident un collégien à faire ses devoirs (bénévoles, étudiants, parents). Chaque fiche explique une notion **telle qu'elle est au programme officiel de l'Éducation nationale**, pour le niveau de l'élève : l'essentiel en 30 secondes, une explication, la méthode attendue en classe, des exemples, des contre-exemples, les erreurs fréquentes, des pistes pour l'expliquer et des questions pour vérifier.

**Site : https://fiches-aide-devoirs.vercel.app**

> Projet gratuit et ouvert. Les fiches sont rédigées avec l'aide d'une IA à partir des textes officiels, puis relues de façon indépendante. Une erreur ? Utilisez le bouton « Signaler une erreur » de la fiche ou ouvrez une [issue](https://github.com/r-lego/fiches-aide-devoirs/issues).

## Contenu actuel

| Matière (programme en vigueur en 2026-2027) | 6e | 5e | 4e | 3e |
|---|---|---|---|---|
| Mathématiques | ✅ 2025 | ✅ 2026 | ✅ 2020 | ✅ 2020 |
| Français | ✅ 2025 | ✅ 2026 | ✅ 2020 | ✅ 2020 |
| Histoire-géographie | ✅ 2020 | ✅ 2020 | ✅ 2020 | ✅ 2020 |
| Enseignement moral et civique | ✅ 2024 | ✅ 2024 | ✅ 2024 | ✅ 2024 |

- **506 fiches** (199 en maths, 200 en français, 70 en histoire-géographie, 37 en EMC), couvrant toutes les notions des programmes en vigueur en 2026-2027.
- Les **programmes officiels** sont recopiés mot pour mot dans `content/referentiels/` (dont le programme 2026 de maths et français de 4e et 3e, qui s'appliquera en 2027 et 2028).
- Le site affiche automatiquement le programme en vigueur selon le niveau et l'année scolaire.

## Démarrer

Prérequis : Node 24, pnpm 10.

```bash
pnpm install
pnpm dev          # site en développement (http://localhost:4321)
pnpm build        # site statique dans dist/ + index de recherche
pnpm preview      # sert dist/
```

| Commande | Rôle |
|---|---|
| `pnpm test` | tests unitaires (Vitest) |
| `pnpm check` | vérification des types (`astro check`) |
| `pnpm content:check` | validation de tout le contenu (schémas, liens, rattachements, calculs) |
| `pnpm content:coverage` | couverture du programme par les fiches (`--echantillon N` pour une relecture humaine) |
| `pnpm content:diff <ancien> <nouveau>` | différences entre deux versions d'un programme |
| `PUBLIER_TOUT=1 pnpm dev` | affiche aussi les fiches pas encore validées |

## Organisation

```
content/
  matieres.yaml              matières (couleurs, ordre)
  referentiels/<programme>/  programmes officiels transcrits (meta.yaml + une matière par fichier)
  fiches/<matiere>/*.yaml    fiches pédagogiques (une par notion, rattachées aux items du programme)
src/                         site Astro (schémas Zod, pages, composants, styles)
scripts/                     contrôles du contenu
docs/                        charte de rédaction, procédures
```

Une fiche n'est publiée que si elle a été relue (`meta.relecture.verdict: ok`) ou revue par un humain (`meta.statut: revu`).

## Documentation

- [PLAN.md](PLAN.md) : vision, principes, modèle de contenu.
- [IMPLEMENTATION.md](IMPLEMENTATION.md) : architecture, contrats, lots de travail.
- [docs/guide-redaction.md](docs/guide-redaction.md) : charte éditoriale des fiches.
- [docs/transcription-referentiel.md](docs/transcription-referentiel.md) : règles de transcription des programmes.
- [docs/import-programme.md](docs/import-programme.md) : que faire quand un programme change.
- [AGENTS.md](AGENTS.md) : conventions pour les contributeurs et les agents IA.

## Contribuer

Les corrections sont bienvenues : ouvrez une issue ou une pull request en modifiant le fichier YAML de la fiche. Une fiche corrigée par un humain peut passer en `meta.statut: revu`. `pnpm content:check` doit passer.

## Licences

- **Code** : [MIT](LICENSE).
- **Contenu pédagogique** (`content/fiches/`, `docs/`) : [CC BY-SA 4.0](content/LICENSE.md).
- Les programmes officiels transcrits (`content/referentiels/`) sont des textes publics du ministère de l'Éducation nationale ; la source de chaque programme est indiquée dans son `meta.yaml` et dans [sources/README.md](sources/README.md).
- Police Luciole : CC BY 4.0 ([public/fonts/LICENCE.txt](public/fonts/LICENCE.txt)).
