# Importer une nouvelle version de programme

Procédure à suivre quand un programme change (PLAN.md §8). Les commandes sont celles de `pnpm content:*`
(scripts dans `scripts/`). Ajouter `--fixtures` (ou `FIXTURES=1`) pour inclure `tests/fixtures/content/`.

## Commandes de référence

| Commande | Rôle |
|---|---|
| `pnpm content:check [--fiche <id>] [--fixtures]` | Valide tous les YAML (schémas Zod) + vérifications inter-fichiers + contrôles déterministes. Code de retour ≠ 0 s'il y a des erreurs ; les avertissements ne bloquent pas. `--fiche maths/fractions-addition` ne contrôle que cette fiche et ses références. |
| `pnpm content:coverage [--json] [--programme X --matiere Y --niveau Z] [--echantillon N]` | Couverture par programme × matière × niveau × domaine (items, couverts par ≥ 1 fiche tous statuts, dont `a-revoir`). `--json` : format consommé par `/generer-fiches`. `--echantillon N` : N fiches `genere` tirées au hasard pour relecture humaine. |
| `pnpm content:diff <ancienProgramme> <nouveauProgramme> [--matiere X] [--json]` | Items ajoutés / supprimés / changés de niveau / à intitulé modifié, et fiches impactées. |

## Étapes

1. **Veille.** Suivre les publications du CSP (projets de programme) et du BO. Un projet = on prépare, sans rien publier.
2. **Transcription.** Créer `content/referentiels/<nouvelle-version>/` (ex. `college-c4-2026/`) à partir des annexes du BO,
   en suivant [transcription-referentiel.md](transcription-referentiel.md) : `meta.yaml` (statut `a-venir`, dates d'application
   par niveau, `matieres`) puis un fichier par matière (`maths.yaml`, `francais.yaml`), intitulés **mot pour mot**.
   Vérifier : `pnpm content:check`. Les erreurs typiques : dossier ≠ `programme`, matière absente de `meta.matieres`,
   item présent dans deux domaines, chevauchement des `applications` avec l'ancienne version (renseigner `fin` de l'ancienne).
3. **Diff.** `pnpm content:diff college-c4-2020 college-c4-2026` (ajouter `--matiere maths` pour cibler ; `--json` pour
   un traitement automatique). Le rapprochement se fait par id local puis par similarité d'intitulé (seuil 0,6) : relire les
   appariements `[similarite 0.xx]` à la main, ils peuvent être faux. Les items « ajoutés » sont les nouveautés, les
   « supprimés » ceux qui disparaissent, les « changés de niveau » ceux qui migrent (ex. 4e → 5e).
4. **Rattachement.** Pour chaque fiche listée dans « Fiches impactées » ou couvrant un item inchangé, ajouter dans
   `rattachements` l'id du nouvel item correspondant (id complet `{programme}.{matiere}.{niveau}.{domaine}.{item}`), en
   **conservant** l'ancien tant que l'ancienne version reste consultable. Ne jamais modifier une fiche `meta.statut: revu`
   sans demande explicite. Vérifier avec `pnpm content:check --fiche <id>`.
5. **Génération.** `pnpm content:coverage --programme <nouvelle-version> --json` liste les items sans fiche
   (`couvert: false`) : à générer (agents WP6). Les fiches dont l'attendu change (notion qui change de niveau, méthode
   différente) sont à régénérer ; ajuster `programme.attendus` / `horsProgramme` au niveau cible.
6. **Contrôle.** `pnpm content:check` (zéro erreur) puis passe humaine : `pnpm content:coverage --echantillon 10` donne
   un échantillon de fiches `genere` à relire ; traiter les avertissements (longueur de `comprendre`, terminologie,
   prérequis inexistants). Les contrôles de calcul (`exemples` de maths) sont des erreurs : les corriger.
7. **Bascule.** Automatique à la date de rentrée (`applications[].debut`, voir `src/lib/programmes.ts`) ; passer le statut
   de la nouvelle version à `en-vigueur` et celui de l'ancienne à `abroge` au moment voulu. L'ancienne version reste
   consultable (« programme précédent »).

## Ce que `content:check` vérifie

Erreurs : schéma Zod (fichier + chemin du champ) ; rattachement vers un item inexistant, sous-item, ou d'une autre matière ;
cycle de prérequis ou auto-référence ; id de fiche en double ou différent du chemin `fiches/{matiere}/{slug}.yaml` ;
`id` de `meta.yaml` ≠ dossier ; `programme` / `matiere` d'un référentiel ≠ dossier / nom de fichier, ou matière absente de
`meta.matieres` ; ids d'items en double ou item dans deux domaines (par programme, matière, niveau) ; chevauchement des
`applications` d'une même matière et d'un même niveau entre programmes ; exemple de maths dont le calcul diverge.

Avertissements : `prerequis` / `voirAussi` inexistants ; `comprendre` hors de 80-250 mots ; niveau d'un référentiel sans
application dans `meta.yaml` ; matière de `meta.yaml` sans référentiel transcrit ; termes grammaticaux à éviter dans les
fiches de français (liste de [terminologie-grammaticale.md](terminologie-grammaticale.md), lignes
`- terme à éviter → terme officiel`).

Le contrôle de calcul ne vérifie que les exemples dont énoncé **et** solution sont des expressions numériques simples
(entiers, décimaux, `\frac`, `+ − × ÷`, parenthèses, puissances entières) ; tout le reste est ignoré sans bruit.
