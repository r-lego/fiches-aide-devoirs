# Textes officiels utilisés

Les PDF ne sont pas versionnés (`sources/*.pdf` est gitignoré). Chaque section ci-dessous est tenue par le lot qui transcrit le référentiel correspondant.

## college-c3-2025 — français

- **Texte** : arrêté du 10 avril 2025 fixant les programmes d'enseignement de français et de mathématiques du cycle de consolidation (cycle 3), BO n°16 du 17 avril 2025.
- **Référence officielle (BO)** : https://www.education.gouv.fr/bo/2025/Hebdo16/MENE2504620A
- **Document utilisé** : « Programme de français pour le cycle 3 » (annexe, PDF de 21 pages), https://www.education.gouv.fr/sites/default/files/programme-de-fran-ais-pour-le-cycle-3-439824.pdf
- **Fichier lu** : copie du PDF officiel déposée par l'utilisateur (le téléchargement automatique étant bloqué par le serveur).
- **Date de consultation** : 2026-11-28.
- **Transcrit** : uniquement la partie 6e (« Sixième »), plus quelques attendus de 6e tirés des « Principes » et « Points de vigilance » (voir ci-dessous). CM1 et CM2 sont hors périmètre.

### Conventions de découpage (`content/referentiels/college-c3-2025/francais.yaml`)

- Domaines = grandes parties du programme : Lecture, Culture littéraire et artistique, Écriture, Oral, Vocabulaire, Grammaire et orthographe grammaticale (la conjugaison est une compétence de ce dernier domaine dans le texte).
- Un item est soit une **compétence** officielle (ex. « Lire avec fluidité »), ses « Objectifs d'apprentissage » devenant des sous-items ; soit un **objectif d'apprentissage** lorsque la compétence est trop large pour une seule fiche (compréhension de texte, écriture, relations entre les mots, grammaire, conjugaison). Dans ce second cas, l'intitulé de la compétence parente n'apparaît pas ; l'id de l'item en rappelle le thème (`phrase-…`, `nature-…`, `gn-…`, `orthographe-…`, `conjugaison-…`).
- Culture littéraire : un item par entrée de 6e (5 entrées), l'extrait est tiré de la notice de l'entrée.
- `source.page` = numéro de page du PDF de l'annexe.

### Items issus des « Principes » et « Points de vigilance » (hors listes d'objectifs de 6e)

Intitulé = extrait littéral de la phrase source ; page 15-16 de l'annexe :

- `complement-circonstanciel` (p. 15), `complements-du-verbe` (COD, COI, attribut du sujet ; p. 16) ;
- `orthographe-pluriels-irreguliers`, `orthographe-marques-du-feminin` (p. 16) ;
- sous-item `temps-chronologique-temps-verbal` de `conjugaison-valeur-des-temps` (p. 16 ; intitulé de sous-item reformulé, extrait officiel).

### Coquilles et particularités conservées

« paraitre » (entrée théâtre), « ambigüité » (épithète / complément du nom), « vocabulaire spécifique issus de » (réemploi du vocabulaire).
