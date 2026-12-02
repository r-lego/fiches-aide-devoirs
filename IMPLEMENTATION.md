# Plan d'implémentation — Fiches Repères (v1 collège Maths + Français)

> Complète [PLAN.md](PLAN.md) (le « quoi » et le « pourquoi »). Ce document est le « comment », découpé en **lots délégables à des agents**.
> Rédigé le 28/11/2026.

---

## 0. Comment utiliser ce document

- Chaque **lot (WP)** a un brief autonome (§6) : objectif, fichiers qu'il possède, contrats à respecter, définition de « terminé ». On peut le copier tel quel dans le prompt d'un agent.
- Les **contrats (§3)** sont figés par le lot WP1. Tant qu'un agent les respecte, il peut travailler en parallèle des autres sans se coordonner.
- **Propriété des fichiers (§4)** : un fichier n'a qu'un lot propriétaire. Un agent qui a besoin de changer un fichier qui ne lui appartient pas le signale dans son rapport au lieu de le modifier.
- **Tests légers (§5)** : pas d'E2E. Le build, la validation du contenu et quelques tests unitaires sur la logique pure suffisent.
- **Points de contrôle humains** (🧑) : 3 moments où tu relis avant de lancer la vague suivante.

---

## 1. Décisions techniques figées

| Sujet | Décision | Remarque |
|---|---|---|
| Framework | **Astro** (dernière version stable), sortie 100 % statique | Îlots (React ou vanilla) seulement pour favoris/recherche |
| Langage | TypeScript strict | |
| Gestionnaire de paquets | pnpm | |
| Contenu | **YAML** pour les référentiels **et** les fiches | Les fiches sont des données structurées (un champ par bloc du gabarit), avec du Markdown + LaTeX (`$…$`) dans les champs texte. Remplace l'idée MDX de PLAN.md : plus facile à générer, valider et afficher de façon homogène |
| Schémas | **Zod**, un seul jeu de schémas dans `src/schemas/`, importé par Astro (content collections) **et** par les scripts | |
| Markdown → HTML | Pipeline remark/rehype d'Astro + `remark-math` + `rehype-katex` | Rendu au build, zéro JS client pour les maths |
| Recherche | **Pagefind** (index généré après le build) | |
| Styles | CSS natif + variables (design tokens), pas de framework CSS | Thème matière/bloc par variables |
| Police | Luciole (auto-hébergée, `public/fonts/`) | |
| Tests | **Vitest**, uniquement sur la logique pure | §5 |
| CI | GitHub Actions : install → `astro check` → `vitest` → `content:check` → `build` | |
| Hébergement | Vercel, site statique, preview par pull request | |
| Génération du contenu | **Agents Claude Code** (rédacteur + relecteur définis dans `.claude/agents/`) + **scripts de contrôle déterministes** | Pas de code d'appel API à maintenir en v1. Un pipeline API (Batches, ~50 % moins cher) pourra être ajouté plus tard pour régénérer en masse lors d'une réforme |
| Dépôt | Git, `main` protégée, une branche par lot | |

---

## 2. Arborescence cible

```
/
├── AGENTS.md                      # conventions communes à tous les agents (WP1)
├── CLAUDE.md                      # → @AGENTS.md
├── PLAN.md / IMPLEMENTATION.md
├── .claude/
│   ├── agents/
│   │   ├── redacteur-fiche.md     # sous-agent qui écrit une fiche (WP6)
│   │   └── relecteur-fiche.md     # sous-agent qui relit une fiche (WP6)
│   └── commands/
│       └── generer-fiches.md      # /generer-fiches <programme> <matiere> <niveau> (WP6)
├── content/
│   ├── matieres.yaml              # WP1
│   ├── referentiels/
│   │   ├── college-c3-2025/       # WP2a, WP2b
│   │   │   ├── meta.yaml
│   │   │   ├── maths.yaml
│   │   │   └── francais.yaml
│   │   ├── college-c4-2020/       # WP2c, WP2d
│   │   └── college-c4-2026/       # WP2e, WP2f
│   └── fiches/
│       ├── maths/*.yaml           # WP8, WP9
│       └── francais/*.yaml
├── docs/
│   ├── guide-redaction.md         # charte éditoriale (WP6)
│   ├── terminologie-grammaticale.md  # extrait de la terminologie officielle (WP6)
│   ├── import-programme.md        # procédure de réforme (WP7)
│   └── transcription-referentiel.md # règles de transcription (WP1)
├── sources/
│   ├── README.md                  # liste des textes officiels utilisés + URLs (WP2*)
│   └── *.pdf                      # gitignorés
├── scripts/
│   ├── content-check.ts           # validation globale (WP7)
│   ├── couverture.ts              # rapport de couverture (WP7)
│   ├── diff-referentiels.ts       # comparaison de deux versions (WP7)
│   └── controles/                 # contrôles déterministes des fiches (WP7)
│       ├── maths-calculs.ts
│       └── francais-terminologie.ts
├── src/
│   ├── content.config.ts          # collections Astro (WP1)
│   ├── schemas/                   # Zod — LES contrats (WP1)
│   │   ├── referentiel.ts
│   │   ├── fiche.ts
│   │   └── matiere.ts
│   ├── lib/
│   │   ├── programmes.ts          # résolution programme ↔ niveau ↔ année (WP1)
│   │   ├── ids.ts                 # construction/parsing des identifiants (WP1)
│   │   ├── referentiel.ts         # accès aux référentiels chargés (WP4)
│   │   ├── graphe.ts              # prérequis / suites (WP4)
│   │   └── markdown.ts            # rendu des champs Markdown+LaTeX (WP3)
│   ├── styles/                    # tokens, base, print (WP3)
│   ├── components/
│   │   ├── blocs/                 # un composant par bloc du gabarit (WP3)
│   │   ├── fiche/FicheView.astro  # assemble les blocs (WP3)
│   │   ├── ui/                    # boutons, badges, cartes… (WP3)
│   │   └── navigation/            # fil d'Ariane, sélecteurs, favoris (WP4)
│   ├── layouts/                   # (WP4)
│   └── pages/                     # (WP4)
├── tests/
│   └── fixtures/                  # mini référentiel + 2 fiches d'exemple (WP1)
└── public/fonts/                  # (WP3)
```

---

## 3. Contrats (figés par WP1)

### 3.1 Identifiants

| Objet | Format | Exemple |
|---|---|---|
| Version de programme | `{etape}-{cycle}-{annee}` | `college-c4-2026` |
| Niveau | `6e` `5e` `4e` `3e` (`2de` `1re` `tle` plus tard) | |
| Matière | slug | `maths`, `francais` |
| Domaine | slug local à (programme, matière, niveau) | `nombres-calcul` |
| Item (complet) | `{programme}.{matiere}.{niveau}.{domaine}.{item}` | `college-c4-2026.maths.5e.nombres-calcul.fractions-addition` |
| Fiche | `{matiere}/{slug}` — **indépendant des programmes** | `maths/fractions-addition` |
| Année scolaire | `AAAA-AAAA` | `2026-2027` |

Slugs : minuscules, sans accents, tirets. Un id publié **ne change jamais** (on en crée un nouveau et on déprécie l'ancien).

### 3.2 `content/matieres.yaml`

```yaml
- id: maths
  nom: Mathématiques
  couleur: "#1f5fbf"     # couleur principale, contraste AA garanti sur fond clair
  icone: compas          # nom d'icône interne
  ordre: 1
  active: true
- id: francais
  nom: Français
  couleur: "#b23a2b"
  icone: plume
  ordre: 2
  active: true
- id: histoire-geo
  nom: Histoire-Géographie
  couleur: "#a86a12"
  icone: globe
  ordre: 3
  active: false          # affichée « bientôt »
```

### 3.3 Référentiel : `content/referentiels/{programme}/meta.yaml`

```yaml
id: college-c4-2026
intitule: Programmes de français et de mathématiques du cycle 4
statut: en-vigueur            # projet | a-venir | en-vigueur | abroge
source:
  texte: Arrêté du 18 février 2026
  bo: BO n°10 du 5 mars 2026
  url: https://www.education.gouv.fr/...
  annexes:
    maths: https://...
    francais: https://...
applications:                 # une ligne par niveau ; fin absente = toujours en vigueur
  - { niveau: 5e, debut: 2026-09-01 }
  - { niveau: 4e, debut: 2027-09-01 }
  - { niveau: 3e, debut: 2028-09-01 }
```

Pour `college-c4-2020` : `applications` avec `fin` (4e : `fin: 2027-08-31` ; 3e : `fin: 2028-08-31`).

### 3.4 Référentiel : `content/referentiels/{programme}/{matiere}.yaml`

```yaml
programme: college-c4-2026
matiere: maths
niveaux:
  - niveau: 5e
    domaines:
      - id: nombres-calcul
        intitule: "Nombres et calculs"        # À L'IDENTIQUE du BO
        sousTitre: null                        # reformulation « en clair », optionnelle
        items:
          - id: fractions-addition
            intitule: "Additionner et soustraire des fractions…"   # à l'identique
            extrait: "…citation courte (≤ 300 caractères) du texte officiel…"
            source: { doc: annexe, page: 14 } # ou { doc: reperes-annuels, page: 3 }
            motsCles: [fraction, dénominateur commun]
            sousItems: []                      # facultatif, même forme, 1 niveau max
```

Règles de transcription (détaillées dans `docs/transcription-referentiel.md`) :
- Structure et intitulés **mot pour mot**. Aucune reformulation dans `intitule`.
- Si le programme est rédigé par cycle sans répartition annuelle (cas du programme 2020), répartir selon les **repères annuels de progression** Éduscol et l'indiquer dans `source.doc: reperes-annuels`.
- Granularité d'un item : ce qui ferait **une fiche** de 3 à 5 minutes de lecture. Un attendu officiel trop large est découpé en `sousItems` (et chaque sous-item garde un extrait officiel).
- Français, culture littéraire : un domaine `culture-litteraire`, un item par entrée/questionnement du niveau.

### 3.5 Fiche : `content/fiches/{matiere}/{slug}.yaml`

Tous les champs texte acceptent du Markdown simple + LaTeX inline `$…$` / bloc `$$…$$`.

```yaml
id: maths/fractions-addition
titre: "Additionner des fractions"
matiere: maths
rattachements:                     # ≥ 1 item de référentiel
  - college-c4-2026.maths.5e.nombres-calcul.fractions-addition
prerequis: [maths/fractions-egalite]   # ids de fiches (peuvent ne pas exister encore → avertissement, pas erreur)
voirAussi: []
dureeLecture: 4                    # minutes

enBref: >                          # 2-3 phrases, ≤ 400 caractères
  On ne peut additionner que des fractions qui ont le même dénominateur…
programme:
  attendus:                        # paraphrase de ce qui est attendu de l'élève À CE NIVEAU
    - "Additionner des fractions dont les dénominateurs sont multiples l'un de l'autre."
  horsProgramme:                   # ce qu'il ne faut pas exiger
    - "Dénominateurs quelconques : c'est en 4e."
comprendre: |                      # explication pour l'adulte, 80-250 mots
  …
methode:                           # facultatif en français (selon la fiche)
  etapes:
    - "Repérer les dénominateurs."
    - "…"
  redaction: "Présentation attendue sur la copie : …"
exemples:                          # 2 à 4, du plus simple au plus difficile
  - enonce: "$\\frac{1}{4} + \\frac{2}{4}$"
    solution: "$\\frac{3}{4}$"
    commentaire: "Même dénominateur : on additionne les numérateurs."
contreExemples:                    # ≥ 1
  - enonce: "$\\frac{2}{3} + \\frac{1}{4} = \\frac{3}{7}$"
    pourquoiFaux: "On n'additionne pas les dénominateurs."
erreursFrequentes:                 # ≥ 1
  - erreur: "Additionner numérateurs et dénominateurs."
    cause: "Confusion avec la règle de la multiplication."
    commentAider: "Revenir à un dessin de parts : …"
expliquer:                         # ≥ 1 piste : analogie, manipulation, formulation
  - "Les parts de pizza : …"
questions:                         # 3 à 5
  - question: "Combien font $\\frac{1}{3} + \\frac{1}{3}$ ?"
    reponseAttendue: "$\\frac{2}{3}$"
vocabulaire:                       # facultatif
  - terme: numérateur
    definition: "…"
pourAllerPlusLoin: null            # facultatif
figures: []                        # facultatif : 0 à 2 figures, affichées sous « Comprendre » (voir ci-dessous)

meta:
  statut: genere                   # genere | a-revoir | revu
  generePar: "claude-code/redacteur-fiche@v1"
  relecture:                       # rempli par le relecteur
    verdict: ok                    # ok | a-revoir
    remarques: []
  majLe: 2026-11-28
```

**Figures (facultatives, ajout rétrocompatible).** Une figure est une spécification déclarative (`src/schemas/figure.ts`) dont `src/lib/figures/` calcule le SVG au build : `figure: { type: …, alt: "…", legende: "…", … }`. Emplacements : `figures` (tableau, max 2, au niveau de la fiche, sous « Comprendre ») et `figure` (une seule) sur chaque `exemple`, `contreExemple`, `question` et sur `methode`. `alt` est obligatoire et non vide ; `legende` est un texte court (figcaption). Types : `geometrie-triangle`, `droite-graduee`, `solide-pave`, `repere-fonction`, `frise`, `schema-phrase` (variantes `constituants` et `accord`). La cohérence sémantique (`validateFigure`) est vérifiée par le schéma (donc par le build) et par `content:check`. Champs, validations et charte : `docs/guide-figures.md`.

Règles portées par le schéma Zod :
- cardinalités ci-dessus (min/max) ;
- figures : union discriminée stricte + cohérence sémantique ; `figures` ≤ 2 ;
- `rattachements` non vide ;
- `meta.statut === 'revu'` ⇒ le fichier ne doit plus être réécrit par un agent sans demande explicite (règle documentée dans AGENTS.md, vérifiée en revue).

Règles vérifiées par `content:check` (pas par Zod, car inter-fichiers) : voir WP7.

### 3.6 API de `src/lib/programmes.ts`

```ts
export type AnneeScolaire = `${number}-${number}`;          // "2026-2027"

export function anneeScolaire(date: Date): AnneeScolaire;    // bascule le 1er septembre
export function anneeCourante(): AnneeScolaire;              // date du build
export function programmeEnVigueur(niveau: Niveau, matiere: MatiereId, annee: AnneeScolaire): ProgrammeMeta | null;
export function anneesDisponibles(): AnneeScolaire[];        // années où au moins une application existe, bornées à [courante-1, courante+2]
export function fichesPourItem(itemId: ItemId): Fiche[];
export function itemsSansFiche(programme: ProgrammeId, matiere: MatiereId, niveau: Niveau): Item[];
```

### 3.7 Composants de blocs (props)

Chaque composant de `src/components/blocs/` reçoit **exactement** la portion correspondante de la fiche, typée depuis `src/schemas/fiche.ts` :

| Composant | Props |
|---|---|
| `EnBref` | `{ texte: string, matiere: MatiereId }` |
| `CeQueDitLeProgramme` | `{ programme: Fiche['programme'], items: Item[], meta: ProgrammeMeta }` |
| `Comprendre` | `{ texte: string }` |
| `Methode` | `{ methode: NonNullable<Fiche['methode']> }` |
| `Exemples` | `{ exemples: Fiche['exemples'] }` |
| `ContreExemples` | `{ contreExemples: Fiche['contreExemples'] }` |
| `ErreursFrequentes` | `{ erreurs: Fiche['erreursFrequentes'] }` |
| `CommentExpliquer` | `{ pistes: Fiche['expliquer'] }` |
| `Questions` | `{ questions: Fiche['questions'] }` (réponses repliables) |
| `Vocabulaire` | `{ termes: NonNullable<Fiche['vocabulaire']> }` |
| `AvantApres` | `{ prerequis: FicheResume[], suites: FicheResume[] }` |
| `PourAllerPlusLoin` | `{ texte: string }` |
| `FicheView` | `{ fiche: Fiche, items: Item[], programme: ProgrammeMeta, prerequis: FicheResume[], suites: FicheResume[] }` |

### 3.8 Routes

| Route | Contenu |
|---|---|
| `/` | Choix du niveau, matières actives, « récemment consultées » (local) |
| `/[niveau]/[matiere]/` | Programme **de l'année courante (au build)** : domaines repliables → items → lien fiche ou « en préparation » |
| `/[annee]/[niveau]/[matiere]/` | Idem pour une autre année (sélecteur discret) |
| `/fiches/[matiere]/[slug]/` | La fiche |
| `/recherche/` | Pagefind |
| `/favoris/` | Fiches épinglées (localStorage) |
| `/a-propos/` + `/a-propos/methode/` | Sources, méthode IA, licence, signaler une erreur |

Bascule de rentrée : un workflow GitHub Actions planifié le 1er septembre déclenche un redéploiement (deploy hook Vercel), puisque la page par défaut est calculée au build.

---

## 4. Propriété des fichiers par lot

| Lot | Possède | Lit seulement |
|---|---|---|
| WP1 Fondations | config projet, `AGENTS.md`, `src/schemas/`, `src/content.config.ts`, `src/lib/programmes.ts`, `src/lib/ids.ts`, `content/matieres.yaml`, `tests/fixtures/`, `docs/transcription-referentiel.md`, CI | — |
| WP2a-f Référentiels | `content/referentiels/{son programme}/{sa matière}.yaml` (+ `meta.yaml` pour le premier des deux lots d'un programme : a, c, e), sa section de `sources/README.md` | schémas, docs |
| WP3 Design & blocs | `src/styles/`, `src/components/blocs/`, `src/components/fiche/`, `src/components/ui/`, `src/lib/markdown.ts`, `public/fonts/` | schémas, fixtures |
| WP4 Pages & navigation | `src/pages/`, `src/layouts/`, `src/components/navigation/`, `src/lib/referentiel.ts`, `src/lib/graphe.ts`, config Pagefind | schémas, composants WP3 |
| WP6 Charte & agents | `docs/guide-redaction.md`, `docs/terminologie-grammaticale.md`, `.claude/agents/`, `.claude/commands/` | schémas, référentiels |
| WP7 Scripts qualité | `scripts/`, `docs/import-programme.md`, scripts `package.json` `content:*` | tout `content/` |
| WP8 Fiches pilotes | 5 fichiers dans `content/fiches/` | tout |
| WP9 Génération | `content/fiches/{matiere}/` pour **ses** items uniquement | tout |
| WP10 Mise en ligne | `vercel.json`/`vercel.ts`, workflow de bascule, `src/pages/a-propos/` (contenu texte) | tout |

(Il n'y a pas de WP5 : le pipeline de génération par API est reporté hors v1, voir §9 ; la génération passe par les agents de WP6.)

Conflits connus et règle : `package.json` est modifié par plusieurs lots (dépendances) → chaque lot ajoute ses dépendances dans un commit séparé, conflits résolus au merge par l'orchestrateur.

---

## 5. Stratégie de tests (légère)

**Ce qu'on teste**

| Quoi | Comment |
|---|---|
| Schémas (référentiel, fiche, matière) | Vitest : les fixtures valides passent, 3-4 fixtures invalides échouent |
| `programmes.ts` | Vitest : la table de transition 2026-2029 (6e/5e/4e/3e × 3 années) renvoie le bon programme ; bascule du 31/08 au 01/09 |
| `graphe.ts` | Vitest : prérequis/suites, détection de cycle |
| Contrôles déterministes (WP7) | Vitest : 2-3 cas par contrôle |
| Tout le contenu | `pnpm content:check` (en CI) |
| Le site | `astro check` + `astro build` sans erreur ni avertissement de lien cassé |

**Ce qu'on ne fait pas** : pas d'E2E, pas de tests de composants, pas de snapshots visuels. À la fin de WP3 et WP4, l'agent fait une **vérification visuelle manuelle** (navigateur, mobile + desktop) et joint 2-3 captures à son rapport.

---

## 6. Briefs des lots

Format commun à copier en tête de chaque prompt d'agent :

> Tu travailles sur le projet Fiches Repères. Lis d'abord `AGENTS.md`, `PLAN.md` (sections citées) et `IMPLEMENTATION.md` §1-5. Respecte strictement les contrats §3 et la propriété des fichiers §4. Si un contrat te bloque, ne le modifie pas : explique le problème dans ton rapport final. Travaille sur la branche `wp-XX`. Termine par un rapport : ce qui est fait, ce qui ne l'est pas, les écarts aux contrats, les questions.

---

### WP1 — Fondations et contrats *(séquentiel, en premier, 1 agent)*

**Objectif** : un projet Astro qui build, avec les schémas, la logique de programme, les fixtures et les conventions, pour que tous les autres lots puissent démarrer en parallèle.

**Tâches**
1. `git init`, Astro (template minimal, TypeScript strict), pnpm, Vitest, ESLint/Prettier minimal, `.gitignore` (dont `sources/*.pdf`).
2. `src/schemas/{matiere,referentiel,fiche}.ts` conformes à §3.2-3.5. Exporter les types (`Fiche`, `Item`, `ProgrammeMeta`, `Niveau`, `MatiereId`…).
3. `src/content.config.ts` : collections `matieres`, `programmes` (meta.yaml), `referentiels` (fichiers matière), `fiches`, avec les schémas ci-dessus. Vérifier la compatibilité de la version de Zod utilisée par Astro avec nos schémas partagés ; si besoin, importer `z` depuis `astro/zod` dans `src/schemas/` et faire de même dans les scripts.
4. `src/lib/ids.ts` (construire/parser un id d'item), `src/lib/programmes.ts` (§3.6).
5. `content/matieres.yaml` (§3.2) ; `content/referentiels/` avec les 3 `meta.yaml` pré-remplis à partir du tableau §2.2 de PLAN.md (marqués `# À VÉRIFIER` sur chaque URL).
6. `tests/fixtures/` : mini référentiel fictif (`test-c0-2000`, 1 niveau, 2 domaines, 4 items) + 2 fiches valides + fixtures invalides. Tests Vitest de §5 pour schémas et `programmes.ts`.
7. Page `/` provisoire qui liste les fiches de la collection (preuve que tout est branché).
8. `AGENTS.md` : stack, commandes (`pnpm dev|build|test|content:check`), conventions de nommage, règle des contrats, règle `statut: revu` intouchable, langue (code et commentaires en anglais ou français ? → **français pour le contenu et la doc, anglais pour le code**), style de commit. `CLAUDE.md` contient `@AGENTS.md`.
9. `docs/transcription-referentiel.md` (règles §3.4 développées, avec un exemple complet).
10. CI GitHub Actions (§1).

**Terminé quand** : `pnpm build`, `pnpm test` passent ; une fiche fixture invalide fait échouer le build ; la table de transition est testée.

---

### WP2a…f — Transcription des référentiels *(parallèle, 6 agents)*

| Lot | Programme | Matière | Niveaux | Texte |
|---|---|---|---|---|
| WP2a | `college-c3-2025` | maths | 6e | Arrêté du 10/04/2025, BO n°16 du 17/04/2025 |
| WP2b | `college-c3-2025` | français | 6e | idem |
| WP2c | `college-c4-2020` | maths | 4e, 3e | Programme cycle 4 consolidé, BO n°31 du 30/07/2020 + repères annuels Éduscol |
| WP2d | `college-c4-2020` | français | 4e, 3e | idem |
| WP2e | `college-c4-2026` | maths | 5e, 4e, 3e | Arrêté du 18/02/2026, BO n°10 du 05/03/2026 |
| WP2f | `college-c4-2026` | français | 5e, 4e, 3e | idem |

Note : pour `college-c3-2025`, seule la partie 6e est transcrite (CM1/CM2 hors périmètre).

**Objectif** : transcrire fidèlement la structure du programme officiel en YAML (§3.4), selon `docs/transcription-referentiel.md`.

**Tâches**
1. Trouver les textes officiels sur education.gouv.fr / eduscol.education.gouv.fr (jamais une source secondaire pour le contenu ; les sites académiques ne servent qu'à se repérer). Télécharger les PDF dans `sources/` (gitignorés), noter URL + date dans `sources/README.md`.
2. Vérifier et corriger le `meta.yaml` (dates d'application, URLs) — lots a, c, e uniquement.
3. Transcrire domaines et items **mot pour mot**, avec `extrait` et `source.page`.
4. Découper en items de la taille d'une fiche (règle §3.4) ; ajouter des `motsCles`.
5. `pnpm content:check` (ou à défaut `pnpm build`) sans erreur.

**Terminé quand** : chaque attendu du texte officiel pour les niveaux concernés est représenté par un item ; le rapport liste le nombre d'items par niveau et domaine, et chaque passage où l'interprétation a été nécessaire (découpage, répartition annuelle).

🧑 **Point de contrôle 1** : tu survoles les 6 référentiels (structure, intitulés, découpage) avant WP8.

---

### WP3 — Design system et blocs de fiche *(parallèle, 1 agent)*

**Objectif** : l'identité visuelle et tous les composants qui affichent une fiche, testés sur les fixtures.

**Entrées** : PLAN.md §6 (principes, couleurs, écrans), contrats §3.7.

**Tâches**
1. `src/styles/tokens.css` : couleurs (matières depuis `matieres.yaml` via variables, couleurs de blocs : exemple vert, contre-exemple rouge doux, erreur orange, expliquer jaune, programme gris), typographie (Luciole auto-hébergée, échelle de tailles, interlignage ≥ 1,5), espacements, rayons, mode sombre (`prefers-color-scheme` + bascule), option « texte plus grand ».
2. `src/styles/base.css`, `print.css` (une fiche imprimée tient proprement sur 1-2 pages A4, sans navigation, réponses dépliées).
3. `src/lib/markdown.ts` : rendu d'un champ Markdown+LaTeX en HTML au build (remark-math + rehype-katex), avec MathML pour l'accessibilité.
4. Composants de `src/components/blocs/` et `FicheView` (§3.7) : chaque bloc a une icône, un titre constant, une couleur ; `Questions` avec réponses repliables (`<details>`, sans JS).
5. Composants `ui/` : `Badge` (Officiel, niveau, statut), `Carte`, `Bouton`, `Pastille matière`.
6. Une page de démonstration interne `/_dev/fiche` (exclue de la prod) qui affiche les fixtures.
7. Vérifs : contraste AA (outil automatique), navigation clavier, rendu à 360 px de large.

**Terminé quand** : les 2 fiches fixtures s'affichent correctement en clair, sombre, mobile, impression ; captures dans le rapport.

---

### WP4 — Pages, navigation, recherche, favoris *(parallèle, 1 agent ; peut démarrer avec des composants provisoires et brancher WP3 à la fin)*

**Objectif** : toutes les routes §3.8, alimentées par les collections.

**Tâches**
1. `src/lib/referentiel.ts` : chargement des référentiels, résolution des items d'un niveau/matière/année via `programmes.ts`.
2. `src/lib/graphe.ts` : prérequis directs, suites (fiches dont je suis prérequis), détection de cycle (+ tests).
3. Layouts : en-tête simple (logo, recherche, favoris), fil d'Ariane, pied de page (sources, licence, à propos).
4. Pages §3.8. Sur `/[niveau]/[matiere]/` : bandeau « Programme en vigueur en 5e pour 2026-2027 : programme 2026 (BO n°10 du 05/03/2026) » + ⓘ expliquant la transition ; items sans fiche affichés grisés « en préparation ».
5. Pagefind : indexation des fiches uniquement (titre, enBref, comprendre, vocabulaire, motsCles des items), filtres niveau/matière, page `/recherche/`.
6. Favoris et « récemment consultées » : petit îlot vanilla JS + localStorage (aucune donnée envoyée).
7. Bouton « Signaler une erreur » sur chaque fiche : lien vers une issue GitHub pré-remplie (titre = id de la fiche).
8. Métadonnées SEO (titre, description = enBref, Open Graph), sitemap.

**Terminé quand** : navigation complète sur les fixtures et sur au moins un vrai référentiel ; recherche fonctionnelle après build ; captures mobile/desktop.

---

### WP6 — Charte éditoriale et agents de rédaction *(parallèle, 1 agent)*

**Objectif** : tout ce qu'il faut pour que des agents produisent des fiches conformes, de façon répétable.

**Tâches**
1. `docs/guide-redaction.md` : public (adulte non spécialiste), ton, longueurs par bloc, règles par matière (PLAN.md §4), règles de conformité (PLAN.md §2.3), interdits (méthode non enseignée au niveau, notion hors programme non signalée, copie de manuels ou d'Éduscol), un exemple de fiche complet commenté (maths) et un (français).
2. `docs/terminologie-grammaticale.md` : synthèse de la terminologie grammaticale officielle (Éduscol) utile au collège + termes à éviter. Source citée.
3. `.claude/agents/redacteur-fiche.md` : sous-agent qui, pour **un item** (ou un petit groupe d'items liés), lit l'extrait officiel, les items voisins du même niveau, les fiches prérequises existantes, le guide ; écrit `content/fiches/{matiere}/{slug}.yaml` conforme au schéma ; lance `pnpm content:check --fiche <id>` et corrige jusqu'à ce que ça passe. Ne touche jamais une fiche `statut: revu`.
4. `.claude/agents/relecteur-fiche.md` : sous-agent **indépendant** (ne voit pas le raisonnement du rédacteur) qui vérifie : conformité à l'extrait officiel et au niveau, exactitude scientifique, exemples justes, contre-exemples réellement faux, terminologie, clarté pour un non-spécialiste. Écrit `meta.relecture` (verdict + remarques) et met `meta.statut` à `genere` ou `a-revoir`. Il peut corriger les erreurs factuelles évidentes et le note dans `remarques`.
5. `.claude/commands/generer-fiches.md` : commande `/generer-fiches <programme> <matiere> <niveau> [--domaine X]` qui liste les items sans fiche (`pnpm content:coverage --json`), puis pour chacun lance rédacteur puis relecteur, par lots de 5 en parallèle, et termine par un résumé (créées, `a-revoir`, échecs).

**Terminé quand** : la commande tourne de bout en bout sur le référentiel fixture et produit 2 fiches valides.

---

### WP7 — Scripts qualité et procédure de réforme *(parallèle, 1 agent)*

**Objectif** : les garde-fous automatiques.

**Tâches**
1. `scripts/content-check.ts` (`pnpm content:check [--fiche id]`) : valide tous les YAML via les schémas et vérifie en plus :
   - chaque `rattachements[]` existe dans un référentiel ;
   - les `prerequis`/`voirAussi` existent (sinon avertissement) ;
   - pas de cycle de prérequis ;
   - ids uniques, slug de fichier = id ;
   - un item n'appartient qu'à un domaine, ids d'items uniques ;
   - les `applications` d'une même matière/niveau ne se chevauchent pas entre programmes ;
   - contrôles déterministes (point 3).
   Sortie lisible + code de retour non nul en cas d'erreur.
2. `scripts/couverture.ts` (`pnpm content:coverage [--json]`) : par programme × matière × niveau × domaine : nb items, nb items couverts par une fiche (tous statuts), dont `a-revoir`. Le JSON sert à `/generer-fiches`.
3. `scripts/controles/` :
   - `maths-calculs.ts` : pour les exemples dont `enonce`/`solution` sont des calculs simples (entiers, décimaux, fractions, puissances, équations du 1er degré à une inconnue), recalculer et signaler une divergence. Ignorer silencieusement ce qui n'est pas analysable.
   - `francais-terminologie.ts` : signaler les termes de la liste « à éviter » de `docs/terminologie-grammaticale.md`.
4. `scripts/diff-referentiels.ts` (`pnpm content:diff <ancien> <nouveau>`) : items ajoutés / supprimés / changés de niveau / intitulé modifié (rapprochement par id puis par similarité d'intitulé) ; liste des fiches impactées.
5. `docs/import-programme.md` : procédure PLAN.md §8, avec les commandes.
6. Tests Vitest des contrôles (2-3 cas chacun).

**Terminé quand** : les scripts tournent sur les fixtures et en CI.

---

### WP8 — Fiches pilotes et calibrage *(après WP1, WP3, WP4, WP6, WP7 et au moins WP2c/WP2e)*

**Objectif** : valider le gabarit, le ton et les agents sur 5 vraies fiches avant de générer en masse.

**Fiches** (une par type) :
1. Maths calcul — fractions (5e, `college-c4-2026`)
2. Maths géométrie — théorème de Pythagore (4e, `college-c4-2020`)
3. Français langue — accord du participe passé (4e, `college-c4-2020`)
4. Français culture littéraire — un questionnement de 3e (`college-c4-2020`)
5. Méthode — rédiger une réponse argumentée / une démonstration courte

**Tâches** : lancer `/generer-fiches` sur ces items, relire, ajuster `guide-redaction.md` et les définitions d'agents, régénérer jusqu'à satisfaction. Noter dans le rapport ce qui a été changé dans la charte.

🧑 **Point de contrôle 2** : tu lis les 5 fiches sur le site (mobile). Tu valides ou tu demandes des ajustements de ton/longueur/structure. **Rien n'est généré en masse avant ce feu vert.**

---

### WP9 — Génération en masse *(parallèle, 8 agents, un par matière × niveau)*

| Lot | Matière | Niveau | Programme(s) à couvrir en 2026-2027 |
|---|---|---|---|
| WP9-m6 | maths | 6e | `college-c3-2025` |
| WP9-m5 | maths | 5e | `college-c4-2026` |
| WP9-m4 | maths | 4e | `college-c4-2020` |
| WP9-m3 | maths | 3e | `college-c4-2020` |
| WP9-f6 | français | 6e | `college-c3-2025` |
| WP9-f5 | français | 5e | `college-c4-2026` |
| WP9-f4 | français | 4e | `college-c4-2020` |
| WP9-f3 | français | 3e | `college-c4-2020` |

**Règles**
- Avant de créer une fiche, chercher si une fiche existante (d'un autre niveau) couvre déjà la notion : dans ce cas, **ajouter un rattachement** plutôt que dupliquer, si le contenu est adapté au niveau ; sinon créer une fiche distincte avec un slug explicite (`maths/fractions-addition-4e`).
- Ordre : vagues de priorité de PLAN.md §5.3.
- Les agents de niveaux voisins peuvent créer des fiches proches en parallèle : en fin de vague, un passage de **dédoublonnage** (WP9-dedup, 1 agent) fusionne les doublons et relie les prérequis entre niveaux.
- Les fiches de 4e/3e du programme 2026 (rentrée 2027/2028) **ne sont pas** dans la v1 : elles seront traitées en Phase 2 par simple ajout de rattachements + régénération ciblée.

**Terminé quand** : `content:coverage` = 100 % pour son lot ; liste des fiches `a-revoir` dans le rapport.

🧑 **Point de contrôle 3** : tu traites les `a-revoir` et un échantillon aléatoire de ~10 % (le script de couverture peut sortir l'échantillon).

---

### WP10 — Mise en ligne *(après WP4 ; finalisation après WP9)*

1. Projet Vercel (site statique), domaine, previews par PR.
2. Analytics sans cookie.
3. Workflow GitHub Actions planifié le 1er septembre → deploy hook (bascule de rentrée).
4. Pages `/a-propos/` et `/a-propos/methode/` (sources officielles, méthode IA + contrôles, licence CC BY-SA 4.0, comment signaler/contribuer).
5. `LICENSE` (code : MIT ; contenu `content/` : CC BY-SA 4.0), `CONTRIBUTING.md` court.

---

## 7. Ordonnancement

```
Vague A  ── WP1 Fondations ─────────────────────────────┐
                                                         ▼
Vague B  ── WP2a WP2b WP2c WP2d WP2e WP2f (référentiels) ─┐
         ── WP3 Design & blocs ───────────────────────────┤
         ── WP4 Pages & navigation ───────────────────────┤
         ── WP6 Charte & agents ──────────────────────────┤
         ── WP7 Scripts qualité ──────────────────────────┤
         ── WP10 (partie 1 : Vercel, previews) ───────────┤
                                     🧑 contrôle 1        ▼
Vague C  ── WP8 Fiches pilotes + calibrage ──────────────┐
                                     🧑 contrôle 2        ▼
Vague D  ── WP9 ×8 génération ── WP9-dedup ──────────────┐
                                     🧑 contrôle 3        ▼
Vague E  ── WP10 (partie 2 : à propos, licence) → mise en ligne publique
```

Parallélisme maximal : 11 agents en vague B, 8 en vague D. Chaque lot travaille sur sa branche ; l'orchestrateur merge dans `main` dans l'ordre WP1 → WP7 → WP2* → WP3 → WP4 → WP6 → WP10.

---

## 8. Conseils d'orchestration

- **Un agent orchestrateur** (session principale) lance les lots, merge les branches, lance la CI, et tient un fichier `docs/avancement.md` (lot, statut, branche, remarques). Les agents de lot ne mergent jamais.
- **Worktrees** : un worktree git par lot en vague B/D pour éviter les écrasements.
- **Taille des lots WP9** : si un niveau dépasse ~40 items, le couper par domaine (`--domaine`) en plusieurs agents.
- **Contexte** : les agents WP9 n'ont besoin que de `AGENTS.md`, `docs/guide-redaction.md`, du référentiel de leur niveau et des fiches existantes ; ne pas leur faire lire tout PLAN.md.
- **Coût/qualité** : pour la rédaction et la relecture, utiliser le modèle le plus capable disponible ; les tâches mécaniques (dédoublonnage, couverture) peuvent tourner sur un modèle plus léger.

---

## 9. Hors v1 (déjà prévu par la structure)

- Programmes 2026 de 4e (rentrée 2027) et 3e (rentrée 2028) : rattachements + régénération ciblée via `content:diff`.
- Lycée, autres matières : nouveaux référentiels + nouvelles valeurs dans `matieres.yaml` + éventuels nouveaux blocs.
- Vue « progression d'une notion » de la 6e à la 3e.
- Mode hors-ligne (PWA), comptes, exercices.
- Pipeline de génération via l'API Claude (Batches) pour régénérer des centaines de fiches lors d'une réforme.
