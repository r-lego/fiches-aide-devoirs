# AGENTS.md — conventions du projet Fiches Repères

Fiches pédagogiques pour les personnes qui aident aux devoirs (collège, maths + français), rattachées aux programmes officiels.
Documents de référence : [PLAN.md](PLAN.md) (le quoi/pourquoi), [IMPLEMENTATION.md](IMPLEMENTATION.md) (le comment, contrats §3, propriété des fichiers §4).

## Stack

Astro 7 (sortie statique) · TypeScript strict · pnpm · Node ≥ 22 (dev : 24) · Zod 4 · Vitest · tsx (scripts).
TypeScript est volontairement en **6.x** : `astro check` ne supporte pas encore TS 7.

## Commandes

| Commande | Rôle |
|---|---|
| `pnpm dev` / `pnpm build` / `pnpm preview` | site Astro |
| `pnpm dev:fixtures` / `pnpm build:fixtures` | idem, avec les fixtures (`FIXTURES=1`) : référentiel fictif `test-c0-2000` + 2 fiches d'exemple, chargés depuis `tests/fixtures/content/` |
| `pnpm check` | `astro check` (types + .astro) |
| `pnpm test` | Vitest (schémas, `programmes.ts`, …) |
| `pnpm content:check` | validation du contenu (`scripts/content-check.ts`) ; voir aussi `content:coverage` et `content:diff` |
| `pnpm content:figures [--fiche <id>] [--out <dossier>] [--png]` | exporte les figures en SVG autonomes (et PNG via `qlmanage`) pour la relecture visuelle ; défaut `.figures-export/` |

La validation Zod des collections est aussi faite au build : une fiche ou un référentiel invalide fait échouer `pnpm build`.

## Règles

1. **Contrats figés.** Les schémas `src/schemas/*.ts`, `src/lib/ids.ts` et `src/lib/programmes.ts` implémentent IMPLEMENTATION.md §3. Ne pas les modifier hors du lot WP1 : si un contrat bloque, le signaler dans le rapport.
2. **Propriété des fichiers** : IMPLEMENTATION.md §4. Ne pas modifier un fichier d'un autre lot ; le signaler.
3. **`meta.statut: revu` est intouchable** : une fiche relue par un humain ne doit jamais être réécrite par un agent sans demande explicite de l'utilisateur.
4. **Référentiels : fidélité absolue** au texte officiel (intitulés mot pour mot). Voir [docs/transcription-referentiel.md](docs/transcription-referentiel.md). Un id publié ne change jamais.
5. **Langue** : contenu, documentation et messages utilisateur en **français** ; code (identifiants, fonctions, types) en **anglais** quand c'est possible. Exception : les identifiants du modèle de données fixés par les contrats (`matiere`, `niveau`, `rattachements`, `enBref`, …) restent en français.
6. Pas d'E2E ni de tests de composants : tests unitaires sur la logique pure uniquement (IMPLEMENTATION.md §5).
7. Ne jamais committer `sources/*.pdf` (gitignorés) ni de secrets.

## Zod : une seule solution pour Astro et les scripts

Astro 7 dépend de `zod@^4` (et `astro/zod` ré-exporte `zod/v4`). Le projet a donc une dépendance **directe** `zod@^4` (même version, dédupliquée par pnpm : une seule instance). Tous les schémas font `import { z } from 'zod'`, ce qui fonctionne à la fois dans `src/content.config.ts` et dans les scripts Node (`tsx`) ou Vitest, sans passer par Astro. Ne pas importer `astro:content` ni `astro/zod` dans `src/schemas/` ni dans `src/lib/programmes.ts` / `ids.ts` (ils doivent rester utilisables hors Astro).

## Organisation du code

- `src/schemas/` : contrats Zod + types (`import … from '../schemas'`).
- `src/lib/figures/` : figures SVG générées au build à partir de spécifications YAML (types déduits de `src/schemas/figure.ts`) ; fonctions **pures**, sans import Astro. Référence : [docs/guide-figures.md](docs/guide-figures.md).
- `src/lib/ids.ts`, `src/lib/programmes.ts` : fonctions **pures** (les données sont passées en paramètre).
- `src/lib/data.ts` : accès aux collections Astro (pages/composants seulement) ; branche les données sur les fonctions pures.
- `content/` : données réelles. `tests/fixtures/` : données de test (jamais chargées en prod).
- Les YAML : les dates sont écrites `AAAA-MM-JJ` ; les schémas les normalisent en chaînes.

## Git

- Une branche par lot (`wp-XX`) ; les agents de lot ne mergent jamais dans `main`.
- Commits courts, à l'impératif, en français ou en anglais. Chaque commit créé par un agent se termine par la ligne :

```
Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

- `package.json` est partagé : chaque lot ajoute ses dépendances dans un commit séparé.
