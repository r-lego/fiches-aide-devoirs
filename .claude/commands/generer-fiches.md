---
description: Génère les fiches des items sans fiche d'un programme (rédacteur puis relecteur, par vagues parallèles)
argument-hint: <programme> <matiere> <niveau> [--domaine X] [--items id1,id2]
---

Génère des fiches pour le référentiel officiel, avec les sous-agents `redacteur-fiche` puis `relecteur-fiche`.

Arguments : `$ARGUMENTS`

Forme attendue : `<programme> <matiere> <niveau> [--domaine X] [--items id1,id2]`, avec par exemple `college-c4-2026 maths 5e --domaine nombres-calcul`.
- `programme` : id de programme (`college-c4-2026`…), `matiere` : `maths` | `francais`, `niveau` : `6e` | `5e` | `4e` | `3e`.
- `--domaine X` : se limiter au domaine d'id `X` ; `--items id1,id2` : se limiter à ces items (ids **locaux** ou **complets**).
Si un argument obligatoire manque ou est invalide, arrête-toi et rappelle la forme attendue.

## Étapes

### 1. Trouver les items sans fiche

Lance `pnpm content:coverage --json`. Format attendu :

```json
{ "programmes": [ { "programme": "college-c4-2026", "matiere": "maths", "niveau": "5e",
    "domaines": [ { "domaine": "nombres-calcul",
      "items": [ { "itemId": "college-c4-2026.maths.5e.nombres-calcul.fractions-addition",
                   "intitule": "…", "couvert": false, "fiches": [] } ] } ] } ] }
```

Sélectionne l'entrée `programme`/`matiere`/`niveau` demandée, filtre sur `--domaine` et `--items`, garde les items avec `couvert: false`.

**Repli** si la commande ou l'option `--json` n'existe pas ou échoue : lis `content/referentiels/{programme}/{matiere}.yaml` (niveau demandé), construis les ids complets
`{programme}.{matiere}.{niveau}.{domaine}.{item}`, puis, pour chacun, `Grep` de l'id complet dans `content/fiches/` : une fiche qui le liste dans `rattachements`
le couvre. Les items de niveau 1 sont les seuls rattachables (les `sousItems` ne servent qu'au découpage).

S'il n'y a aucun item à couvrir, dis-le et termine.

### 2. Regrouper

Forme des **groupes** de 1 à 3 items très liés (même domaine, même notion à des degrés voisins, items qui se couvriraient naturellement dans une seule fiche de 3 à 5 minutes). En cas de doute, 1 item = 1 groupe. Ne regroupe jamais des items de niveaux ou de domaines différents. Affiche le plan de groupes avant de lancer.

### 3. Rédiger puis relire, par vagues

Traite les groupes par **vagues de 5 groupes au maximum en parallèle**. Pour chaque groupe :
1. Lance le sous-agent **`redacteur-fiche`** avec les ids complets des items du groupe (et rien d'autre : pas de consigne sur le fond).
2. Quand il a fini avec succès, lance le sous-agent **`relecteur-fiche`** avec l'**id de la fiche** produite, **sans lui transmettre le rapport ni le raisonnement du rédacteur** (relecture indépendante).

Dans une vague, lance les rédacteurs en parallèle (un seul message, plusieurs appels d'agent), puis les relecteurs en parallèle. Attends la fin de la vague avant la suivante.
Un échec du rédacteur (fiche non valide après ses essais, fiche `revu` rencontrée…) : note-le, saute le relecteur de ce groupe et continue.
Ne modifie jamais une fiche `statut: revu`.

### 4. Contrôle final et résumé

Lance `pnpm content:check`. Présente le résumé :

- **Créées** (verdict `ok`, statut `genere`) : ids ;
- **À revoir** (statut `a-revoir`) : ids + remarque principale ;
- **Rattachements ajoutés** à des fiches existantes ;
- **Échecs** : groupes non traités et raison ;
- résultat de `pnpm content:check` (erreurs, avertissements) ;
- doutes remontés par les rédacteurs.

Ne committe rien sauf si l'utilisateur le demande.
