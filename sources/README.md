# Sources officielles utilisées

Les PDF ne sont pas versionnés (`sources/*.pdf` et `pdfs/` sont ignorés par git). Les copies locales utilisées sont dans `pdfs/` (dépôt principal). Chaque lot de transcription ajoute sa section.

## college-c3-2025 — maths

- **Texte** : arrêté du 10 avril 2025 fixant les programmes de français et de mathématiques du cycle 3 (NOR MENE2504620A), publié au BO n°16 du 17 avril 2025.
- **Page officielle du BO** : https://www.education.gouv.fr/bo/2025/Hebdo16/MENE2504620A
- **Annexe mathématiques (programme de mathématiques pour le cycle 3)** : https://www.education.gouv.fr/sites/default/files/programme-de-math-matiques-pour-le-cycle-3-439827.pdf (28 pages). Copie locale utilisée : `pdfs/programme-de-math-matiques-pour-le-cycle-3-439827.pdf` (dépôt principal, hors versionnement).
- **Périmètre transcrit** : seules les parties « Sixième » de l'annexe (pages 13-16, 19-20, 22-26, 27-28 du PDF). `source.page` = numéro de page du PDF (et non de pagination interne).
- **Application** : article 3 de l'arrêté — rentrée 2025 pour le CM1 et la 6e (rentrée 2026 pour le CM2) ; d'où `debut: 2025-09-01` pour la 6e.
- **Choix de transcription** : voir le rapport de lot WP2a. En résumé : les « Objectifs d'apprentissage » sont repris mot pour mot ; une sous-rubrique intitulée (ex. « Le sens quotient d'une fraction ») devient un item dont les objectifs sont les sous-items ; dans les sections sans sous-rubrique, chaque objectif est un item ; chaque rubrique « Automatismes » devient un item `automatismes-…` dont chaque automatisme est un sous-item. Les rubriques « Mises en perspective historiques et culturelles » ne sont pas transcrites. Les fractions écrites en notation mathématique dans le PDF sont linéarisées (`1/4`).

## college-c4-2026 — français

- **Texte** : arrêté du 18 février 2026, BO n°10 du 5 mars 2026 — Annexe 1, « Programme de français pour le cycle 4 » (19 pages).
- **URL officielle du PDF** : https://www.education.gouv.fr/sites/default/files/document/Annexe%201%20%E2%80%93%20Programme%20de%20fran%C3%A7ais%20pour%20le%20cycle%204-480713.pdf (téléchargé le 28/11/2026, `curl` simple ; les pages HTML d'education.gouv.fr répondent 403 aux requêtes automatisées). Même document que `Annexe 1 – Programme de français pour le cycle 4-480713.pdf`, déposé par l'utilisateur.
- **Extraction** : pypdf (venv temporaire hors dépôt) ; mise en page vérifiée en mode `layout`. `source.page` = numéro de page du PDF.
- **Dates d'application** (5e 2026, 4e 2027, 3e 2028) : absentes de l'annexe, à vérifier dans l'arrêté / le BO (meta.yaml non modifié par ce lot).

### Choix de transcription

- Le texte est rédigé par année (5e, 4e, 3e) : aucune répartition Éduscol n'est nécessaire (`source.doc: annexe`).
- Domaines = les six rubriques officielles : Lecture, Culture littéraire et artistique, Écriture, Oral, Vocabulaire et orthographe lexicale, Grammaire et orthographe grammaticale.
- Lecture, Écriture, Oral : item = sous-rubrique officielle (ex. « Comprendre, interpréter, apprécier »), sousItems = ses « Objectifs d'apprentissage ».
- Vocabulaire, Grammaire : item = un objectif d'apprentissage (une notion par item) ; les sous-rubriques officielles ne sont pas des items (elles figurent dans le texte, pas dans le YAML). Les objectifs larges sont découpés en sousItems.
- Culture littéraire et artistique : un item par entrée ; `sousTitre` du domaine = « Perspective annuelle » du niveau ; `extrait` = début de la notice de l'entrée.
- Graphie rectifiée de 1990 conservée telle quelle (« maitrise », « connaitre », « gout »…), conformément au texte.
- Coquille conservée : « ceux de lus ou étudiés précédemment » (5e, Lecture, connaissances littéraires).
- Deux paragraphes du PDF réunissent plusieurs phrases sur les mêmes lignes (pas de puce distincte) : ils sont gardés en un seul objectif/item (4e, Écriture : brouillon et dictionnaires ; 5e, Grammaire : accord du participe passé et verbes attributifs).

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

## college-c4-2026 — maths

- **Texte** : arrêté du 18 février 2026 (JO du 4 mars 2026, NOR MENE2602912A), BO n°10 du 5 mars 2026.
  URL officielle : https://www.education.gouv.fr/bo/2026/Hebdo10/MENE2602912A
- **Document transcrit** : « Annexe 2 – Programme de mathématiques pour le cycle 4 » (20 pages, PDF du fichier `…-480716.pdf`).
  URL officielle : https://www.education.gouv.fr/sites/default/files/document/Annexe%202%20%E2%80%93%20Programme%20de%20math%C3%A9matiques%20pour%20le%20cycle%204-480716.pdf
  Exemplaire utilisé : copie du PDF officiel déposée par l'utilisateur (dossier `pdfs/` du dépôt principal, non versionné), consultée le 28/11/2026.
- **Application** (article 3 de l'arrêté) : 5e rentrée 2026, 4e rentrée 2027, 3e rentrée 2028.
- `source.page` = numéro de page dans ce PDF d'annexe (pas dans le BO complet) ; `source.doc: annexe` partout.

Conventions de transcription propres à ce programme :

- Le texte est organisé domaine → niveau → rubrique (Opérations, Nombres relatifs…). Le schéma étant niveau → domaines, les contenus sont regroupés par niveau ; les rubriques n'existent pas dans le YAML mais préfixent les ids (`relatifs-…`, `fractions-…`).
- Un item par « Objectif d'apprentissage », intitulé mot pour mot. Un item « Automatismes » par rubrique (id `{rubrique}-automatismes`), avec un sous-item par automatisme (ids `{rubrique}-automatisme-NN`).
- Les « Prolongements possibles : mises en perspective historiques et culturelles » et les textes introductifs ne sont pas transcrits.
- Écarts typographiques dus à l'extraction : fractions empilées notées `a/b` ; exposants rétablis (`2³`, `3⁴`, `𝑥²`, `a² + 2ab + b² = (a + b)²`).
- « Sur une droite graduée » et « Dans le plan muni d'un repère orthogonal » (5e) : intitulé = l'amorce sans les deux-points ; les deux puces sont des sous-items. Idem pour les trois identités remarquables (3e).
- Coupe de deux lignes accolées par l'extraction : « …au moyen d'un coefficient multiplicateur » / « Définir le coefficient multiplicateur. » (4e) sont deux objectifs distincts dans le texte.
- Coquilles conservées : « gout », « maitrise », « Connaitre », « enchainement », « évènement » (orthographe rectifiée du texte), « boites à moustache », « nombre relatifs » (automatisme 4e), « 3 + 3 + … », etc.

## college-c4-2020 — français

Transcrit dans `content/referentiels/college-c4-2020/francais.yaml` (niveaux 4e et 3e). Documents déposés par l'utilisateur le 2026-11-28 (copies des PDF officiels du ministère).

| Document | Référence officielle | URL officielle | Fichier utilisé |
|---|---|---|---|
| Programme du cycle 4 (consolidé 2020), annexe 3 de l'arrêté du 17 juillet 2020 modifiant les programmes des cycles 2, 3 et 4. Partie « Français » : pp. 11 à 34 du PDF. | BOEN n°31 du 30 juillet 2020, NOR MENE2018714A | https://www.education.gouv.fr/bo/20/Hebdo31/MENE2018714A.htm (consultée dans le navigateur ; réponse 403 aux requêtes automatiques, à vérifier). Version avec modifications en couleur : https://eduscol.education.gouv.fr/sites/default/files/document/programme-d-enseignement-du-cycle-4-67722.pdf | `ensel714_annexe3_1312891.pdf` (version propre, 138 p.) |
| Repères annuels de progression, français, cycle 4 (5e, 4e, 3e) | Éduscol, 2019 | https://eduscol.education.fr/document/14074/download (équivalent du fichier ci-contre, à vérifier) | `25-francais-c4-reperes-eduscol1114755pdf-74691.pdf` |
| Attendus de fin d'année, français 4e et 3e (consultés pour contrôle, non cités dans le YAML) | Éduscol | non vérifiée | `15-francais-4e-attendus-eduscolpdf-74679.pdf`, `17-francais-3e-attendus-eduscolpdf-74685.pdf` |

Numéros de page : numéro de page du PDF (1 = couverture) dans le fichier indiqué ci-dessus. Pour l'annexe 3, la version propre a une page de moins que la version en couleur.

### Choix de transcription

- Le programme est rédigé par cycle pour les compétences : la répartition 4e/3e s'appuie sur les repères annuels (`source.doc: reperes-annuels`, extrait de la colonne du niveau). Un attendu du cycle que les repères ne formulent pas pour un niveau est repris de l'annexe (`doc: annexe`) dans les deux niveaux.
- Culture littéraire : un item par questionnement (4e : 4 obligatoires + « La ville, lieu de tous les possibles ? » complémentaire ; 3e : 4 obligatoires + « Progrès et rêves scientifiques » complémentaire).
- Étude de la langue : un item par notion ; pour les attendus longs, l'intitulé est le début ou un fragment contigu de l'énoncé officiel (majuscule initiale ajoutée quand le fragment commence en milieu de phrase).
- Non transcrits en 4e et 3e car placés uniquement en 5e par les repères : distinguer les constituants de la phrase simple, COD et COI, épithète et complément du nom (consolidés en 4e dans l'apposition), liaison et élision, syntaxe de l'oral, situation d'énonciation, phrase simple/complexe, juxtaposition (4e : item `juxtaposition-coordination-subordination`), déterminants (article partitif, interrogatifs, exclamatifs, indéfinis, numéraux), modes personnels et non personnels.

## college-c4-2020 — maths

Consultation : 28/11/2026. Les PDF ne sont pas versionnés (`sources/*.pdf` gitignorés) ; ils ont été lus depuis le dossier local `pdfs/` du dépôt principal, déposé par l'utilisateur. education.gouv.fr et eduscol bloquent les requêtes automatisées (HTTP 403) : aucune URL ci-dessous n'a pu être vérifiée par un téléchargement automatisé.

| Document | Référence officielle | Fichier lu | Usage |
|---|---|---|---|
| Annexe 3 de l'arrêté NOR MENE2018714A : « Programme d'enseignement du cycle des approfondissements (cycle 4) », 138 p. ; partie « Mathématiques » = p. 126-136 | BO n°31 du 30 juillet 2020, https://www.education.gouv.fr/bo/20/Hebdo31/MENE2018714A.htm | `ensel714_annexe3_1312891.pdf` (en-tête « Ministère de l'Éducation nationale, de la Jeunesse et des Sports > www.education.gouv.fr ») | intitulés des domaines et des items, `source.doc: annexe` ; contrôle de tous les intitulés |
| « 4e Mathématiques – Attendus de fin d'année » (Éduscol, 2019), 12 p. | Éduscol, « Repères annuels de progression et attendus de fin d'année du CP à la troisième » (publiés le 29 mai 2019, BO n°22), https://eduscol.education.gouv.fr/6910/reperes-annuels-de-progression-et-attendus-de-fin-d-annee-du-cp-la-troisieme | `16-maths-4e-attendus-eduscol1114746pdf-74682.pdf` | répartition 4e ; `extrait` et `page` des items |
| « 3e Mathématiques – Attendus de fin d'année » (Éduscol, 2019), 11 p. | idem | `18-maths-3e-attendus-eduscol1114748pdf-74688.pdf` | répartition 3e ; `extrait` et `page` des items |

URL du PDF du programme (version Éduscol, seule URL de PDF officielle connue ; non vérifiée, utilisée dans `meta.yaml`) : https://eduscol.education.gouv.fr/sites/default/files/document/programme-d-enseignement-du-cycle-4-67722.pdf (version avec modifications 2020 en couleur).

Choix de transcription :
- Le programme est rédigé par cycle (thèmes A à E, « Connaissances » et « Compétences associées »). Les **intitulés** sont ceux du programme (annexe 3) ; la **répartition 4e / 3e** et l'`extrait` viennent des documents « attendus de fin d'année » Éduscol 2019, d'où `source.doc: reperes-annuels` (page = page du PDF d'attendus du niveau).
- Le document « Repères annuels de progression en mathématiques au cycle 4 » (tableau par année, 2019) n'a pas été consulté : seuls les attendus 4e et 3e l'ont été.
- Un item n'est créé que s'il figure dans les attendus du niveau. Les attendus du programme que ces documents placent en 5e (ou ne placent pas en 4e / 3e) ne sont pas transcrits.

## hg-c3-2020 / hg-c4-2020 — histoire-géographie

- **Texte** : programmes des cycles 3 et 4 (2015) consolidés, BO n°31 du 30 juillet 2020 (arrêté NOR MENE2018714A) : annexe 2 (cycle 3, partie « Histoire et géographie », p. 67-76) et annexe 3 (cycle 4, p. 78-90).
- **Page officielle** : https://www.education.gouv.fr/bo/20/Hebdo31/MENE2018714A.htm
- **Copies locales** : `pdfs/ensel714_annexe2_1312887.pdf`, `pdfs/ensel714_annexe3_1312891.pdf` (texte extrait dans `pdfs/txt/`).
- **Application** : 6e jusqu'en 2026-2027 (nouveau programme de cycle 3 à la rentrée 2027, selon les sites académiques, à vérifier au BO) ; 5e-3e sans date de fin connue.
- **Choix** : un item par thème (6e) ou par sous-thème des « repères annuels de programmation » (cycle 4) ; domaine `competences` pour les compétences travaillées communes.

## emc-c3-2024 / emc-c4-2024 — EMC

- **Texte** : arrêté du 29 mai 2024, BO n°24 du 13 juin 2024 — annexe « Programme d'enseignement moral et civique du cours préparatoire à la classe terminale… » (31 p.).
- **Page officielle** : https://www.education.gouv.fr/bo/2024/Hebdo24/MENE2413934A
- **Copie locale** : `pdfs/emc-2024-annexe-402159.pdf` (fournie par l'utilisateur ; texte extrait dans `pdfs/txt/`).
- **Application** : 6e et 3e à la rentrée 2026 (Éduscol) ; 5e et 4e à la rentrée 2025 (à vérifier dans l'arrêté, l'annexe ne donne pas de calendrier).
- **Choix** : un item par notion de la colonne « Notions abordées » ; enseignements transversaux (EMI, EDD, EVARS) d'après les lignes du niveau dans les tableaux p. 5-6 ; horaires indicatifs placés en `sousTitre`. Certains intitulés ont été reconstitués à partir d'une mise en tableau confuse dans l'extraction (signalés dans les rapports de transcription).
