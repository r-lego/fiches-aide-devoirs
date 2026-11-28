# Sources officielles utilisées

Les PDF eux-mêmes ne sont pas versionnés (`sources/*.pdf` et `pdfs/` sont ignorés par git).

## college-c3-2025 — maths

- **Texte** : arrêté du 10 avril 2025 fixant les programmes de français et de mathématiques du cycle 3 (NOR MENE2504620A), publié au BO n°16 du 17 avril 2025.
- **Page officielle du BO** : https://www.education.gouv.fr/bo/2025/Hebdo16/MENE2504620A
- **Annexe mathématiques (programme de mathématiques pour le cycle 3)** : https://www.education.gouv.fr/sites/default/files/programme-de-math-matiques-pour-le-cycle-3-439827.pdf (28 pages). Copie locale utilisée : `pdfs/programme-de-math-matiques-pour-le-cycle-3-439827.pdf` (dépôt principal, hors versionnement).
- **Périmètre transcrit** : seules les parties « Sixième » de l'annexe (pages 13-16, 19-20, 22-26, 27-28 du PDF). `source.page` = numéro de page du PDF (et non de pagination interne).
- **Application** : article 3 de l'arrêté — rentrée 2025 pour le CM1 et la 6e (rentrée 2026 pour le CM2) ; d'où `debut: 2025-09-01` pour la 6e.
- **Choix de transcription** : voir le rapport de lot WP2a. En résumé : les « Objectifs d'apprentissage » sont repris mot pour mot ; une sous-rubrique intitulée (ex. « Le sens quotient d'une fraction ») devient un item dont les objectifs sont les sous-items ; dans les sections sans sous-rubrique, chaque objectif est un item ; chaque rubrique « Automatismes » devient un item `automatismes-…` dont chaque automatisme est un sous-item. Les rubriques « Mises en perspective historiques et culturelles » ne sont pas transcrites. Les fractions écrites en notation mathématique dans le PDF sont linéarisées (`1/4`).
