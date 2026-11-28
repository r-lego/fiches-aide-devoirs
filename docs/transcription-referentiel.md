# Règles de transcription d'un référentiel officiel

Ce document s'adresse aux agents (et humains) qui transcrivent un programme officiel en YAML
(`content/referentiels/{programme}/{matiere}.yaml`). Contrat de référence : IMPLEMENTATION.md §3.3-3.4 ; schéma : `src/schemas/referentiel.ts`.

## 1. Principe

Le référentiel est une **transcription structurée et fidèle** du texte officiel, pas une interprétation. Il change quand le Bulletin officiel change, jamais autrement. Il n'est **jamais modifié rétroactivement** : une nouvelle version de programme = un nouveau dossier.

## 2. Sources

- Uniquement les textes officiels : education.gouv.fr (BO, arrêtés, annexes) et eduscol.education.gouv.fr (repères annuels de progression, ressources). Jamais une source secondaire (manuel, blog, site académique) pour le contenu ; un site académique peut aider à *trouver* le texte officiel.
- Télécharger les PDF dans `sources/` (gitignorés) et noter dans `sources/README.md` : titre, URL, date de consultation.
- Renseigner `meta.yaml` (dates d'application, URLs exactes de l'annexe par matière) et retirer les marqueurs `# À VÉRIFIER` une fois confirmés.

## 3. Règles de fidélité

1. **Intitulés mot pour mot** (`domaines[].intitule`, `items[].intitule`) : mêmes mots, même ordre, même ponctuation, accents compris. Aucune correction orthographique, aucune simplification, aucune reformulation. Si l'intitulé officiel contient une coquille, on la conserve et on le signale dans le rapport.
2. **Structure respectée** : l'ordre des domaines et des items suit le texte. Les domaines gardent leur intitulé officiel ; une reformulation « en clair » va **uniquement** dans `sousTitre`.
3. **`extrait`** : citation courte (≤ 300 caractères, imposé par le schéma) du texte officiel, entre guillemets droits YAML, copiée à l'identique (on peut couper avec « … »). C'est la preuve de l'item, pas un résumé.
4. **`source`** : `doc` = `annexe` (annexe du programme), `reperes-annuels` (répartition Éduscol) ou `autre` (à expliquer dans le rapport) ; `page` = page du PDF où figure l'extrait.
5. **`motsCles`** : 2 à 6 mots ou expressions utiles à la recherche (vocabulaire du texte et termes que chercherait un parent). Ils s'ajoutent au texte officiel, ils ne le remplacent pas.

## 4. Répartition par niveau

- Programmes rédigés **par année** (6e, 5e depuis 2025-2026) : reprendre la répartition du texte.
- Programmes rédigés **par cycle** sans répartition annuelle (cycle 4 de 2015/2020) : répartir 5e/4e/3e selon les **repères annuels de progression** Éduscol, et mettre `source.doc: reperes-annuels`. Tout attendu qui n'est pas explicitement placé dans un niveau est signalé dans le rapport (« interprétation nécessaire »).
- Un attendu qui revient sur plusieurs niveaux apparaît dans chacun, avec son extrait propre au niveau.
- Pour `college-c3-2025`, seule la 6e est transcrite (CM1/CM2 hors périmètre).

## 5. Granularité des items

- Un item = ce qui fera **une fiche** de 3 à 5 minutes de lecture.
- Un attendu officiel trop large est conservé comme **item** (avec son intitulé officiel) et découpé en `sousItems` : chaque sous-item a son propre `intitule` et son propre `extrait` officiel. Un seul niveau de sous-items.
- À l'inverse, ne pas fusionner deux attendus distincts du texte dans un même item.
- Les fiches se rattachent aux **items** (niveau 1) ; les sous-items servent à documenter le découpage.
- Français, culture littéraire : un domaine `culture-litteraire`, **un item par entrée ou questionnement** du niveau.

## 6. Identifiants

- Slugs : minuscules, sans accents, chiffres et tirets (`nombres-calcul`, `fractions-addition`). Pas de point, pas d'espace, pas d'apostrophe.
- `id` de domaine unique dans (programme, matière, niveau) ; `id` d'item unique dans son domaine.
- Un id **publié ne change jamais** (une fiche peut s'y rattacher). Si l'item disparaît ou change de sens, on en crée un nouveau et on garde l'ancien.
- Id complet d'un item : `{programme}.{matiere}.{niveau}.{domaine}.{item}`, par exemple `college-c4-2026.maths.5e.nombres-calcul.fractions-addition`.

## 7. Contrôles avant de rendre le travail

1. `pnpm build` (ou `pnpm content:check` quand WP7 est là) passe sans erreur : le schéma Zod valide la structure, les doublons d'ids et les longueurs.
2. Relecture : chaque attendu du texte officiel pour les niveaux concernés correspond à un item ; aucun intitulé reformulé.
3. Le rapport liste : nombre d'items par niveau et domaine ; chaque passage interprété (découpage, répartition annuelle) ; les coquilles conservées ; les URLs corrigées dans `meta.yaml`.

## 8. Exemple complet

Fichier `content/referentiels/college-c4-2026/maths.yaml` (extrait ; contenu **illustratif**, ne pas le recopier comme officiel) :

```yaml
programme: college-c4-2026
matiere: maths
niveaux:
  - niveau: 5e
    domaines:
      - id: nombres-calcul
        intitule: "Nombres et calculs"          # à l'identique du BO
        sousTitre: "Fractions, décimaux, relatifs"   # reformulation « en clair », facultative
        items:
          - id: fractions-addition
            intitule: "Additionner et soustraire des fractions"   # à l'identique
            extrait: "Les élèves additionnent et soustraient des fractions dont les dénominateurs sont égaux ou multiples l'un de l'autre."
            source: { doc: annexe, page: 14 }
            motsCles: [fraction, dénominateur commun, addition, soustraction]
            sousItems:
              - id: fractions-meme-denominateur
                intitule: "Cas des dénominateurs égaux"
                extrait: "…dont les dénominateurs sont égaux…"
                source: { doc: annexe, page: 14 }
              - id: fractions-denominateurs-multiples
                intitule: "Cas des dénominateurs multiples l'un de l'autre"
                extrait: "…ou multiples l'un de l'autre."
                source: { doc: annexe, page: 14 }
          - id: nombres-relatifs-repere
            intitule: "Repérer un nombre relatif sur une droite graduée"
            extrait: "Ils placent et lisent des nombres relatifs sur une droite graduée."
            source: { doc: reperes-annuels, page: 3 }   # répartition annuelle Éduscol
            motsCles: [nombre relatif, droite graduée]
      - id: geometrie
        intitule: "Espace et géométrie"
        items:
          - id: symetrie-centrale
            intitule: "Construire le symétrique d'une figure par symétrie centrale"
            extrait: "Les élèves construisent le symétrique d'un point, d'un segment, d'une droite, d'une figure par symétrie centrale."
            source: { doc: annexe, page: 17 }
```

Les `meta.yaml` des programmes et les `id` de fiches associées sont décrits dans IMPLEMENTATION.md §3.3 et §3.5.
