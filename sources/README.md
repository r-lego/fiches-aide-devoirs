# Sources officielles

Les PDF sont téléchargés dans ce dossier (gitignorés, jamais commités). Chaque lot ajoute sa section.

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
