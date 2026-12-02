# Relecture rapide (mode économe)

À lire **à la place** de `docs/guide-redaction.md` pour une relecture de lot. Objectif : trouver les vraies erreurs, sans relire tout le corpus.

## Méthode (par fiche)

1. Lis la fiche, puis **seulement** les items rattachés dans le référentiel (`grep -n "<id-item>" content/referentiels/<programme>/<matiere>.yaml` puis lis ~15 lignes autour).
2. Ouvre le texte officiel **uniquement si** la fiche affirme une restriction de niveau (« hors programme », « pas attendu », « vu en 4e »…) ou si un point te semble douteux. Utilise les textes déjà extraits dans `/Users/raphael/DEV/EducationPlan/pdfs/txt/*.txt` avec `grep -n -i "<mot-clé>"` puis une lecture ciblée de quelques dizaines de lignes. Ne lis jamais un texte officiel en entier, n'installe rien.
3. Vérifie, dans cet ordre :
   - **Exactitude** : recalcule chaque calcul ; vérifie chaque phrase d'exemple (accords, conjugaisons), chaque date, auteur, œuvre.
   - **Contre-exemples** réellement faux ; erreurs fréquentes plausibles.
   - **Rattachements** : chaque item rattaché est traité dans le cœur (attendus, comprendre, méthode, exemples ou questions), automatismes officiels repris tels quels.
   - **Cohérence** : aucune notion exigée par un item rattaché n'est en `horsProgramme` ; aucune restriction de niveau inventée.
   - Maths : bloc `methode` présent. Listes fermées complètes ou « par exemple ». Pas de « toujours/jamais » abusif.
4. **Corrige toi-même** tout ce qui se corrige en quelques lignes (erreur factuelle, formulation, restriction inventée, automatisme manquant à ajouter dans une question, ajout d'un `methode` court). Ne mets `a-revoir` que si la correction demande une réécriture importante ou une décision (ex. rattachement à retirer + nouvelle fiche).
5. Écris `meta.relecture` : `verdict` (`ok` | `a-revoir`) et 1 à 4 `remarques` **courtes** (seulement ce qui a été corrigé ou ce qui bloque). `meta.statut` : `genere` si ok, sinon `a-revoir`.
6. Une seule commande à la fin du lot : `pnpm content:check` (pas une par fiche), et corrige les erreurs de tes fiches.

## Rapport (court)

- Nombre de fiches ok / a-revoir.
- Une ligne par correction importante (pas les détails de style).
- La liste des `a-revoir` avec la raison en une phrase.

## Histoire-géographie et EMC

- Vérifie chaque date, chiffre, lieu, nom et texte de référence (le moindre doute → corrige ou retire).
- Repères conformes au programme du niveau ; anachronismes absents.
- EMC : neutralité stricte (aucune opinion politique), définitions exactes des notions et des institutions.

## Figures

Pour une fiche qui contient des figures (`figure` / `figures`, voir `docs/guide-figures.md`) :

- **Données** : chaque nombre, mot et date de la figure est identique à ceux du texte de la fiche (exemple, méthode ou « Comprendre ») ; aucune notion ni aucun fait absents du texte ; la figure ne révèle pas la réponse d'un exemple à chercher.
- **`alt`** : décrit fidèlement et complètement la figure (lisible seul) ; la légende ne dit rien de faux.
- **Rendu** : `pnpm content:figures --fiche <id> --png --out <dossier-hors-depot>`, puis regarder chaque PNG : pas de chevauchement ni de texte coupé, figure lisible, conforme à ce qu'affirme le texte (angle droit, longueurs, ordre des dates).
- Corriger une incohérence évidente ; si la figure est à refaire ou inutile, la retirer et le noter dans les remarques.

