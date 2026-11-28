# Plan — App de soutien scolaire (6e → Terminale)

> Nom de travail : **« Fiches Repères »** (à changer)
> Rédigé le 28/11/2026. Version 1.2 du plan.
> **Le détail technique fait foi dans [IMPLEMENTATION.md](IMPLEMENTATION.md)** : fiches en YAML structuré (et non MDX), génération par agents Claude Code (rédacteur + relecteur) plutôt que par scripts API. Les exemples MDX ci-dessous illustrent le principe.

**Décisions de cadrage (validées)**

| Sujet | Décision |
|---|---|
| Production du contenu | **100 % générée par IA**, ancrée sur le texte officiel ; relecture humaine ponctuelle par le porteur du projet si besoin |
| Plateforme | **Site web simple** (responsive mobile), pas d'app sur les stores, pas de hors-ligne en v1 |
| Comptes | **Aucun** en v1 ; favoris et historique stockés localement sur l'appareil |
| Cadre | **Gratuit, contenu ouvert** (licence CC BY-SA 4.0, contributions extérieures possibles) |

---

## 1. Vision

Une app de **référence pédagogique** pour les personnes qui font de l'aide aux devoirs ou du soutien scolaire (étudiants, bénévoles d'associations, parents, services civiques…), sans forcément être enseignants.

En 2 minutes, avant ou pendant une séance, l'aidant doit pouvoir :

1. **Retrouver** ce que l'élève étudie (niveau → matière → thème → notion), **exactement selon le programme officiel**.
2. **Se remettre en tête** le concept : l'essentiel, une explication claire, la méthode.
3. **Savoir comment l'expliquer** : exemples, contre-exemples, erreurs fréquentes, analogies, questions à poser.
4. **Savoir ce qui est attendu (et ce qui ne l'est pas)** à ce niveau, pour ne pas aller trop loin ou utiliser une méthode qui n'est pas celle de la classe.

Ce n'est **pas** une app pour les élèves, ni un cours complet, ni un générateur d'exercices (en v1).

### Utilisateurs cibles

| Profil | Besoin principal | Contexte d'usage |
|---|---|---|
| Étudiant (soutien rémunéré) | Revoir vite une notion oubliée, adapter son vocabulaire | Mobile, juste avant/pendant la séance |
| Bénévole associatif | Comprendre ce qui est attendu, être rassuré | Mobile ou tablette, parfois sans bon réseau |
| Parent | Comprendre « comment on fait maintenant » | Mobile, le soir |
| Coordinateur d'asso | Orienter ses bénévoles, partager des fiches | Ordinateur |

---

## 2. Principe n°1 : fidélité au programme officiel

C'est la colonne vertébrale du projet. **Aucune fiche n'existe sans être rattachée à un élément précis d'un texte officiel.**

### 2.1 Sources de référence (par ordre d'autorité)

1. **Bulletin officiel (BO)** — arrêtés et annexes de programme (seule source normative).
2. **Éduscol** — ressources d'accompagnement, repères annuels de progression, attendus de fin d'année, exemples de mise en œuvre.
3. **Conseil supérieur des programmes** — projets de programmes (utile pour anticiper, jamais publié comme « officiel »).
4. Sujets officiels (DNB, évaluations nationales 6e/4e, épreuve anticipée de maths en 1re) — pour calibrer le niveau d'exigence des exemples.

### 2.2 État des programmes au 28/11/2026 (point crucial pour la v1)

Le collège est **en pleine transition** : en 2026-2027, deux générations de programmes cohabitent selon le niveau.

| Niveau | Maths | Français | Texte de référence |
|---|---|---|---|
| **6e** (cycle 3) | **Nouveau** depuis rentrée 2025 | **Nouveau** depuis rentrée 2025 | Arrêté du 10/04/2025, BO n°16 du 17/04/2025 |
| **5e** (cycle 4) | **Nouveau** depuis rentrée 2026 | **Nouveau** depuis rentrée 2026 | Arrêté du 18/02/2026, BO n°10 du 05/03/2026 |
| **4e** (cycle 4) | Ancien (2015 modifié 2020) → nouveau à la **rentrée 2027** | idem | Programme cycle 4 2015 consolidé (BO n°31 du 30/07/2020) |
| **3e** (cycle 4) | Ancien (2015 modifié 2020) → nouveau à la **rentrée 2028** | idem | idem |
| **2de / 1re** | Maths : **nouveau** depuis rentrée 2026 (rubrique « Automatismes ») | Programme 2019 | Maths : BO du 02/04/2026 |
| **Terminale** | Maths : nouveau à la **rentrée 2027** | — (pas de français en Tle ; philosophie) | |

Autres faits structurants :
- **Épreuve anticipée de mathématiques** en fin de 1re (note de service, BO spécial n°4 du 17/09/2026).
- Les autres disciplines du lycée restent sur les textes de 2019-2020 (hors langues vivantes).
- Les nouveaux programmes de 6e/5e sont rédigés **par année** (et non plus seulement par cycle), avec des attendus annuels : c'est une bonne nouvelle pour le découpage de l'app.

> ⚠️ **À faire en Phase 0** : reconfirmer chaque ligne de ce tableau sur le BO et Éduscol (les textes intégraux des annexes n'ont pas été relus pour rédiger ce plan) et extraire mot pour mot la structure de chaque programme.

**Conséquence directe sur l'architecture** : l'app doit gérer nativement **plusieurs versions de programme simultanées, avec une date d'entrée en vigueur par niveau**. Ce n'est pas un « bonus d'évolutivité » : c'est nécessaire dès le jour 1 (un élève de 5e et un élève de 4e n'ont pas le même programme en 2026-2027).

### 2.3 Règles éditoriales de conformité

- Chaque fiche porte une **référence explicite** au texte (version de programme + identifiant de l'item + lien vers le BO/Éduscol).
- Les **intitulés de domaines et de thèmes** reprennent ceux du programme **à l'identique**. On peut ajouter un sous-titre « en clair », jamais renommer.
- On distingue visuellement : **attendu du programme** / **pour aller plus loin** / **hors programme à ce niveau**.
- Le vocabulaire et les méthodes sont ceux attendus en classe (ex. : notations, présentation d'une démonstration, terminologie grammaticale officielle). Pour la grammaire, s'appuyer sur la *Grammaire du français — Terminologie grammaticale* publiée par le ministère (Éduscol).
- Les textes officiels sont **cités brièvement et paraphrasés**, avec lien vers la source ; on ne recopie pas les documents d'accompagnement.

---

## 3. Modèle de contenu (le cœur de l'évolutivité)

### 3.1 Idée clé : séparer le **référentiel officiel** des **fiches pédagogiques**

```
 RÉFÉRENTIEL (ce que dit l'État)          FICHES (ce qu'on écrit)
 ─────────────────────────────            ──────────────────────────
 Version de programme                      Fiche « Fractions : sens et
   └─ Niveau                                égalités de fractions »
       └─ Matière                              │
           └─ Domaine        ◄──── rattachée à ┘ (1..n items)
               └─ Thème / Item
```

- Le **référentiel** est une transcription structurée et fidèle des textes officiels. Il change quand le BO change. Il est versionné et **jamais modifié rétroactivement** : une nouvelle version = un nouveau référentiel.
- Les **fiches** sont le contenu pédagogique. Une fiche peut être rattachée à des items de **plusieurs versions** de programme (une notion comme le théorème de Pythagore survit aux réformes : on ne réécrit pas la fiche, on ajoute un rattachement).
- Quand un programme change, on importe le nouveau référentiel, et un script indique : items nouveaux sans fiche, fiches dont les items ont disparu, items qui ont changé de niveau.

### 3.2 Entités

| Entité | Rôle | Champs principaux |
|---|---|---|
| `ProgrammeVersion` | Un texte officiel | `id` (ex. `college-c4-2026`), `cycle`, `matieres`, `source` (BO, date, URL), `statut` (projet / en vigueur / abrogé) |
| `Application` | Quand une version s'applique à un niveau | `programmeVersion`, `niveau`, `debut` (rentrée), `fin` (nullable) |
| `Niveau` | 6e, 5e, 4e, 3e, 2de, 1re, Tle | `id`, `cycle`, `ordre` |
| `Matiere` | Maths, Français, puis HG, SVT… | `id`, `nom`, `couleur`, `icone` |
| `Domaine` | Grande partie du programme | `id`, `intituleOfficiel`, `ordre` |
| `Item` | Thème / attendu / notion du programme | `id` stable, `intituleOfficiel`, `extraitOfficiel`, `ancre` (lien précis), `niveau`, `domaine` |
| `Fiche` | Contenu pédagogique | voir §4, + `rattachements: Item[]`, `prerequis: Fiche[]`, `statut`, `relecteurs` |
| `Lien` | Graphe de prérequis / suites | `de`, `vers`, `type` (prérequis, prolongement, voir aussi) |

### 3.3 Identifiants stables

Format lisible et durable :
`{programmeVersion}.{matiere}.{niveau}.{domaine}.{item}`
ex. `college-c4-2026.maths.5e.nombres-calcul.fractions-addition`

Les fiches, elles, ont un identifiant **indépendant des programmes** : `maths/fractions-addition`. Leur URL ne change donc pas d'une réforme à l'autre.

### 3.4 Format de stockage : « contenu comme du code »

Tout le contenu vit dans le dépôt git, en fichiers texte, validé par un schéma :

```
content/
├── referentiels/
│   ├── college-c3-2025/          # 6e (nouveau)
│   │   ├── meta.yaml             # source BO, dates d'application par niveau
│   │   ├── maths.yaml            # domaines + items, intitulés officiels
│   │   └── francais.yaml
│   ├── college-c4-2020/          # 4e-3e (ancien, encore en vigueur)
│   ├── college-c4-2026/          # 5e (nouveau), puis 4e en 2027, 3e en 2028
│   └── lycee-maths-2026/         # plus tard
├── fiches/
│   ├── maths/
│   │   ├── fractions-sens.mdx
│   │   ├── pythagore.mdx
│   │   └── ...
│   └── francais/
│       ├── accord-sujet-verbe.mdx
│       ├── figures-de-style-metaphore.mdx
│       └── ...
└── matieres.yaml                 # couleurs, icônes, ordre d'affichage
```

Exemple de référentiel (`college-c4-2026/meta.yaml`) :

```yaml
id: college-c4-2026
intitule: Programmes de français et de mathématiques du cycle 4
source:
  texte: Arrêté du 18 février 2026
  bo: BO n°10 du 5 mars 2026
  url: https://www.education.gouv.fr/...
statut: en-vigueur
applications:
  - { niveau: 5e, debut: 2026-09-01 }
  - { niveau: 4e, debut: 2027-09-01 }
  - { niveau: 3e, debut: 2028-09-01 }
```

Exemple d'en-tête de fiche (`fiches/maths/pythagore.mdx`) :

```yaml
---
titre: Le théorème de Pythagore
resume: Dans un triangle rectangle, le carré de l'hypoténuse est égal à la somme des carrés des deux autres côtés.
matiere: maths
rattachements:
  - college-c4-2020.maths.4e.espace-geometrie.pythagore
  - college-c4-2026.maths.4e.espace-geometrie.pythagore   # ajouté à l'import 2026
prerequis: [maths/carre-racine-carree, maths/triangle-rectangle]
duree_lecture: 4
statut: genere          # genere | a-revoir | revu
genere_par: { modele: claude-opus-5-5, prompt: fiche-v1 }
maj: 2026-11-28
---
```

**Pourquoi ce choix** (plutôt qu'une base de données + back-office dès la v1) :
- Historique complet et revue des modifications (pull requests = relecture pédagogique).
- Validation automatique à la compilation (un rattachement vers un item inexistant casse le build).
- Zéro coût serveur, site statique ultra-rapide (mode hors-ligne facile à ajouter plus tard).
- Migration vers un CMS possible plus tard (les fichiers sont la source de vérité, un CMS git-based comme Decap/Keystatic peut s'y brancher pour des rédacteurs non techniques).

---

## 4. Anatomie d'une fiche pédagogique

Toutes les fiches suivent le **même gabarit**, pour que l'aidant sache toujours où regarder. Les blocs sont des composants (MDX) avec un style dédié.

| # | Bloc | Contenu | Obligatoire |
|---|---|---|---|
| 1 | **En 30 secondes** | 2-3 phrases : l'idée essentielle | ✅ |
| 2 | **Ce que dit le programme** | Niveau, intitulé officiel, ce qui est attendu de l'élève, lien source | ✅ |
| 3 | **Comprendre** | Explication claire pour l'adulte (pas pour l'élève), avec schéma si utile | ✅ |
| 4 | **La méthode en classe** | Étapes, rédaction attendue, notations utilisées au collège | ✅ (maths) / selon fiche (français) |
| 5 | **Exemples** ✅ | 2-4 exemples gradués, corrigés | ✅ |
| 6 | **Contre-exemples** ❌ | Ce qui ressemble mais n'en est pas (ex. : « 2/3 + 1/4 ≠ 3/7 ») | ✅ |
| 7 | **Erreurs fréquentes** ⚠️ | L'erreur, pourquoi l'élève la fait, comment l'aider | ✅ |
| 8 | **Comment l'expliquer** 💡 | Analogies, manipulations, formulations qui marchent | ✅ |
| 9 | **Questions pour vérifier** ❓ | 3-5 questions à poser à l'élève, avec réponses attendues | ✅ |
| 10 | **Vocabulaire** | Mots-clés et définitions officielles | Recommandé |
| 11 | **Avant / Après** | Prérequis (années précédentes) et suite (années suivantes) | ✅ (auto via le graphe) |
| 12 | **Pour aller plus loin / hors programme** | Ce qu'il ne faut pas exiger à ce niveau | Selon fiche |

Exemple de rendu (bloc contre-exemple en maths) :

```mdx
<ContreExemple>
  $\dfrac{2}{3} + \dfrac{1}{4} \neq \dfrac{3}{7}$ : on n'additionne pas les numérateurs
  et les dénominateurs entre eux.
  <Pourquoi>L'élève applique la règle de la multiplication à l'addition.</Pourquoi>
  <CommentAider>Revenir aux parts de pizza : un tiers et un quart, ce n'est pas trois septièmes.</CommentAider>
</ContreExemple>
```

### Spécificités par matière

- **Maths** : formules en LaTeX (KaTeX), figures géométriques en SVG (éventuellement GeoGebra embarqué plus tard), blocs « méthode » numérotés, calculatrice/tableur/Scratch quand le programme l'impose (algorithmique au cycle 4).
- **Français** : fiches de **langue** (grammaire, orthographe, conjugaison, lexique) très structurées avec exemples/contre-exemples ; fiches de **culture littéraire** (entrées/questionnements du programme) orientées « de quoi parle ce thème, quelles œuvres sont souvent étudiées, quelles questions poser, comment aider à rédiger » ; fiches **méthode** (rédiger un paragraphe argumenté, une rédaction, répondre à une question de compréhension, préparer la dictée).

---

## 5. Périmètre de la v1 : Maths + Français au collège

### 5.1 Ce qu'on livre

- Les **4 niveaux** du collège (6e, 5e, 4e, 3e), **pour l'année scolaire en cours (2026-2027)**, avec le bon programme pour chaque niveau.
- **Le référentiel complet** de chaque version de programme concernée.
- **Une fiche pour chaque item du référentiel** (la génération IA rend la couverture complète atteignable dès la v1), produites par vagues dans l'ordre de priorité du §5.3.

Versions de programmes à transcrire pour la v1 :
1. `college-c3-2025` — 6e, maths + français
2. `college-c4-2026` — 5e (puis 4e/3e), maths + français
3. `college-c4-2020` — 4e et 3e en 2026-2027 (et 3e en 2027-2028)

### 5.2 Structure des programmes (grandes lignes, à extraire mot pour mot en Phase 0)

**Maths 6e — programme cycle 3 2025**
- Nombres, calcul et résolution de problèmes
- Grandeurs et mesures (longueurs, aires, volumes, durées…)
- Espace et géométrie (configurations planes, vision dans l'espace)
- Organisation et gestion des données et probabilités
- + Proportionnalité ; initiation à la pensée informatique

**Maths 5e — programme cycle 4 2026** : structure à extraire de l'annexe du BO n°10 du 05/03/2026.

**Maths 4e/3e — programme cycle 4 2020**
- Nombres et calculs
- Organisation et gestion de données, fonctions
- Grandeurs et mesures
- Espace et géométrie
- Algorithmique et programmation

**Français 6e — programme cycle 3 2025** et **Français 5e — programme cycle 4 2026** : structure à extraire (on sait déjà : dictée hebdomadaire, orthographe rectifiée de 1990 comme référence, entrées littéraires renouvelées).

**Français 4e/3e — programme cycle 4 2020**
- Langage oral · Lecture et compréhension de l'écrit et de l'image · Écriture · Étude de la langue (grammaire, orthographe, lexique)
- Culture littéraire et artistique :
  - **4e** : Dire l'amour · Individu et société : confrontations de valeurs ? · La fiction pour interroger le réel · Informer, s'informer, déformer ? · La ville, lieu de tous les possibles ?
  - **3e** : Se raconter, se représenter · Dénoncer les travers de la société · Visions poétiques du monde · Agir dans la cité : individu et pouvoir · Progrès et rêves scientifiques

### 5.3 Priorités d'écriture des fiches

Ordre proposé (= là où les aidants sont le plus sollicités) :

1. **Maths, notions « socle » transversales** : fractions, nombres relatifs, priorités opératoires, proportionnalité/pourcentages, calcul littéral, équations, Pythagore, Thalès, fonctions (3e).
2. **Français, étude de la langue** : classes et fonctions grammaticales, accords (sujet-verbe, participe passé), conjugaison des temps du programme, homophones, types et formes de phrases, propositions.
3. **Méthodes transversales** : rédiger une réponse, rédiger une démonstration, préparer une dictée, réviser le DNB.
4. **Culture littéraire** : une fiche par entrée/questionnement par niveau.
5. Le reste du référentiel.

Objectif v1 : **couverture complète** du référentiel collège maths + français (ordre de grandeur : 250 à 350 fiches, à préciser une fois les référentiels transcrits). Les vagues 1 et 2 sont générées et relues en premier, ce sont elles qu'on teste avec de vrais aidants.

### 5.4 Hors périmètre v1 (mais prévu dans l'architecture)

- Comptes utilisateurs et synchronisation (les favoris restent en local sur l'appareil).
- Mode hors-ligne / app installable (PWA) : ajoutable plus tard sans refonte, le site étant statique.
- Exercices interactifs, quiz, génération de sujets.
- Lycée et autres matières (structure prête, pas de contenu).
- Assistant IA (voir §10).

---

## 6. Design & expérience

### 6.1 Principes

1. **Lisibilité avant tout** : grande taille de texte, interlignage généreux, contrastes AA minimum (viser RGAA / WCAG 2.2 AA).
2. **Trouver en 3 taps maximum** : Niveau → Matière → Thème → Fiche, ou recherche directe.
3. **Une fiche = un écran qu'on scanne** : blocs reconnaissables par couleur + icône + titre constant.
4. **Mobile d'abord** : l'aidant est souvent sur son téléphone, à côté de l'élève.
5. **Pédagogique, pas scolaire** : ton bienveillant, rassurant (« Voici comment l'expliquer »), jamais condescendant.
6. **Sobre** : pas de gamification, pas de pub, pas de distractions.

### 6.2 Identité visuelle

- **Typographie** : *Luciole* (police conçue pour la lisibilité, gratuite, française) ou *Atkinson Hyperlegible* pour le texte ; une police à chiffres bien distincts pour les maths ; KaTeX pour les formules.
- **Couleur par matière** (repère constant) : Maths = bleu, Français = rouge brique, puis HG = ocre, SVT = vert, Physique-Chimie = violet, Anglais = turquoise…
- **Couleur par type de bloc** (identique dans toutes les matières) :
  - 🟦 En 30 secondes — fond teinté de la matière
  - 🟩 Exemple — vert
  - 🟥 Contre-exemple — rouge doux
  - 🟧 Erreur fréquente — orange
  - 🟨 Comment l'expliquer — jaune
  - ⬜ Ce que dit le programme — gris, avec badge « Officiel » et lien BO
- Mode sombre, et option « texte plus grand ».

### 6.3 Écrans principaux

```
┌─────────────────────────┐   ┌─────────────────────────┐   ┌─────────────────────────┐
│  Fiches Repères    🔍   │   │ ← 5e · Mathématiques     │   │ ← Fractions : additionner│
│                         │   │ Programme 2026 · ⓘ       │   │ 5e · Nombres et calcul   │
│  Quel niveau ?          │   │                          │   │ ▢ Officiel  ⏱ 4 min  ☆   │
│ ┌────┐┌────┐┌────┐┌────┐│   │ ▼ Nombres et calcul      │   │ ┌─────────────────────┐  │
│ │ 6e ││ 5e ││ 4e ││ 3e ││   │   • Fractions : comparer │   │ │ EN 30 SECONDES      │  │
│ └────┘└────┘└────┘└────┘│   │   • Fractions : addit. ✓ │   │ │ On ne peut addition-│  │
│  Lycée (bientôt)        │   │   • Nombres relatifs  ✓  │   │ │ ner que des parts…  │  │
│                         │   │ ▶ Grandeurs et mesures   │   │ └─────────────────────┘  │
│  Récemment consultées   │   │ ▶ Espace et géométrie    │   │ Sommaire : Comprendre ·  │
│  • Pythagore (4e)       │   │ ▶ Données, probabilités  │   │ Méthode · Exemples ·     │
│  • Accord du PP (4e)    │   │                          │   │ Contre-ex. · Erreurs ·   │
│                         │   │ ✓ = fiche disponible     │   │ Expliquer · Questions    │
└─────────────────────────┘   └─────────────────────────┘   └─────────────────────────┘
      Accueil                        Niveau + matière                   Fiche
```

Autres écrans :
- **Recherche** plein texte, tolérante aux fautes (« pytagore », « participe passer »), filtrable par niveau/matière.
- **Vue « progression »** d'une notion : comment elle évolue de la 6e à la 3e (ex. fractions 6e → 5e → 4e). Très utile quand l'élève a des lacunes des années précédentes.
- **Favoris / « ma séance »** : épingler 3-4 fiches avant une séance (stockage local).
- **Bandeau programme** : « Programme en vigueur pour la 5e en 2026-2027 : programme 2026 » avec ⓘ expliquant la transition. Sélecteur d'année scolaire discret pour les cas particuliers (redoublants, années à venir).
- **Page « À propos du contenu »** : sources, méthode de relecture, signaler une erreur.

### 6.4 Accessibilité & conditions réelles

- Site web responsive, pensé d'abord pour le téléphone (pas d'installation, pas de compte : on ouvre le lien et c'est tout).
- Pages légères (statique, peu de JS), utilisable sur un vieux téléphone Android.
- **Impression propre** d'une fiche (CSS print) : beaucoup de bénévoles aiment le papier.
- Navigation clavier, lecteurs d'écran, formules KaTeX accessibles (MathML).

---

## 7. Architecture technique

### 7.1 Choix recommandé

| Besoin | Choix | Pourquoi |
|---|---|---|
| Framework | **Astro** (+ îlots React si besoin d'interactivité) | Pensé pour les sites de contenu : *content collections* avec schémas Zod natifs, MDX, HTML statique très léger, excellent SEO |
| Contenu | **YAML** dans le dépôt (fiches structurées, Markdown + LaTeX dans les champs) | Voir IMPLEMENTATION.md §3 |
| Validation | **Zod** (schémas des référentiels et fiches) + script de cohérence | Le build échoue si une fiche pointe vers un item inexistant |
| Maths | **KaTeX** (rendu à la compilation) + SVG | Rapide, pas de JS côté client |
| Recherche | **Pagefind** | Index statique généré au build, sans serveur, gère le français |
| Génération de contenu | **Agents Claude Code** (rédacteur + relecteur) + scripts de contrôle déterministes ; pipeline API (Batches) plus tard pour les régénérations massives | Voir §9 et IMPLEMENTATION.md WP6 |
| Style | CSS moderne avec variables (tokens de design) ou Tailwind | Thèmes matière/blocs par variables CSS |
| Hébergement | **Vercel** (ou Netlify / GitHub Pages) | Site statique, déploiement à chaque merge, prévisualisation par pull request (pratique pour les relecteurs) |
| Favoris | `localStorage` | Pas de compte en v1 |
| Analytics | Outil respectueux de la vie privée, sans cookie (Plausible, Vercel Analytics…) | Pas de bandeau de consentement, RGPD simple |

*Alternative* : Next.js (App Router, export statique) si l'équipe le maîtrise mieux ; le modèle de contenu reste identique.

### 7.2 Arborescence du projet

```
/
├── content/                 # §3.4 — référentiels + fiches (source de vérité)
├── src/
│   ├── content.config.ts    # schémas Zod des collections
│   ├── lib/
│   │   ├── programmes.ts    # « quel programme pour tel niveau à telle date ? »
│   │   ├── graphe.ts        # prérequis / suites / progression d'une notion
│   │   └── couverture.ts    # items avec/sans fiche
│   ├── components/
│   │   ├── blocs/           # EnBref, Programme, Exemple, ContreExemple, Erreur, Expliquer, Questions…
│   │   ├── navigation/
│   │   └── ui/
│   ├── layouts/
│   └── pages/
│       ├── index.astro
│       ├── [niveau]/[matiere]/index.astro      # liste des domaines/items
│       ├── fiches/[matiere]/[slug].astro       # une fiche
│       ├── progression/[matiere]/[notion].astro
│       └── a-propos/
├── scripts/
│   ├── generation/          # pipeline IA (§9) : prompts, génération, contrôle
│   ├── verifier-contenu.ts  # cohérence référentiels ↔ fiches
│   ├── rapport-couverture.ts
│   └── diff-programmes.ts   # compare deux versions de référentiel
├── docs/
│   ├── guide-redaction.md   # charte éditoriale + gabarit de fiche
│   └── import-programme.md  # procédure quand un nouveau programme sort
└── public/
```

### 7.3 Logique « quel programme afficher »

```ts
// src/lib/programmes.ts (principe)
programmeEnVigueur(niveau: Niveau, date = aujourdhui()): ProgrammeVersion
// → cherche l'Application dont debut <= date < fin pour ce niveau.
// L'« année scolaire » bascule au 1er septembre.
// L'utilisateur peut forcer une autre année scolaire (élève redoublant, préparation de la rentrée).
```

Ainsi, **au 1er septembre 2027, la 4e bascule automatiquement** sur le programme 2026 sans redéploiement de code, à condition que le référentiel et les rattachements soient prêts.

---

## 8. Procédure quand un programme change

Documentée dans `docs/import-programme.md` :

1. **Veille** : suivre les publications du CSP (projets) et du BO. Un projet de programme = on commence à préparer, sans rien publier.
2. **Transcription** : créer `content/referentiels/<nouvelle-version>/` à partir des annexes du BO, intitulés à l'identique, avec dates d'application par niveau. Statut `a-venir`.
3. **Diff automatique** (`scripts/diff-programmes.ts`) : items nouveaux / supprimés / déplacés de niveau / reformulés.
4. **Rattachement** : pour chaque fiche existante, ajouter les rattachements vers les nouveaux items correspondants ; marquer les items orphelins.
5. **Génération** (pipeline §9) des fiches manquantes, **régénération** des fiches dont l'attendu change (ex. une notion qui passe de 4e en 5e, une méthode différente).
6. **Contrôle** automatique puis passe humaine sur les fiches signalées.
7. **Bascule** : automatique à la date de rentrée. L'ancienne version reste consultable (« programme précédent »).

Le rapport de couverture (`scripts/rapport-couverture.ts`) donne en continu, par version × niveau × matière : % d'items couverts par au moins une fiche validée.

---

## 9. Production et qualité du contenu

Décision : **contenu 100 % généré par IA**, avec une passe humaine ponctuelle du porteur de projet. Sans relecture enseignante systématique, la conformité au programme doit donc être **garantie par la construction du pipeline**, pas par la bonne volonté du modèle.

### 9.1 Principe : l'IA rédige, le référentiel commande

L'IA n'invente jamais la structure. Elle reçoit en entrée **l'item officiel** (intitulé + extrait du BO + attendus de fin d'année + repères Éduscol), et produit **une fiche pour cet item**, rien d'autre. La structure du site vient du référentiel transcrit à la main (Phase 0), qui est la seule partie à vérifier très soigneusement.

### 9.2 Pipeline de génération

```
 Référentiel (YAML)      Contexte officiel        Génération           Contrôle auto          Publication
 ─────────────────       ────────────────         ──────────           ─────────────          ───────────
 item à couvrir    ──►   extrait BO de l'item ──► fiche structurée ──► 1. schéma Zod     ──►  statut
                         + attendus du niveau     (YAML)                2. relecteur IA        « genere »
                         + fiches des niveaux     selon le gabarit §4     indépendant         ou « a-revoir »
                           précédents (prérequis)                       3. tests maths
                         + charte éditoriale                            4. terminologie
```

1. **Contexte ancré** : le prompt contient le texte officiel de l'item et des items voisins du même niveau (pour savoir ce qui est attendu *à ce niveau*, et ce qui ne l'est pas encore), ainsi que la charte éditoriale et la terminologie grammaticale officielle pour le français.
2. **Sortie structurée** : le modèle renvoie un JSON conforme au schéma de fiche (bloc par bloc), validé par le schéma Zod. Un bloc obligatoire manquant = rejet automatique.
3. **Relecture IA indépendante** : un second agent (sous-agent relecteur, qui ne voit pas le raisonnement du rédacteur) vérifie : conformité à l'extrait officiel, notions hors programme pour ce niveau, exactitude scientifique, exemples corrects, contre-exemples réellement faux, cohérence avec les fiches prérequises. Il produit un rapport et un verdict.
4. **Contrôles déterministes** :
   - maths : les calculs des exemples sont recalculés par script quand c'est possible (arithmétique, fractions, équations simples) ;
   - français : liste de termes autorisés/interdits issue de la terminologie officielle (ex. « complément du nom », pas d'ancienne terminologie abandonnée), vérification des accords dans les exemples marqués « correct » ;
   - toutes matières : présence du rattachement, longueur, liens prérequis valides.
5. **Statuts** : `genere` (tous les contrôles passent, publié) ou `a-revoir` (publié seulement après votre passe). Les fiches retouchées à la main passent en `revu` et **ne sont plus jamais écrasées** par une régénération sans confirmation.

### 9.3 Transparence et filet de sécurité

- Mention sur le site : « Fiches rédigées avec l'aide d'une IA à partir des programmes officiels, vérifiées automatiquement. » + lien vers la méthode.
- Chaque fiche affiche sa **source officielle** (lien BO/Éduscol) pour que l'aidant puisse vérifier.
- **Bouton « Signaler une erreur »** sur chaque fiche (ouvre une issue GitHub pré-remplie, ou formulaire simple). Contenu ouvert : les enseignants qui passent peuvent corriger directement par pull request.
- Votre passe humaine se concentre sur : les fiches `a-revoir`, les fiches signalées, et un **échantillon aléatoire** (~10 %) de chaque vague pour mesurer la qualité réelle.

### 9.4 Charte éditoriale

`docs/guide-redaction.md` sert à la fois de guide humain et de consigne système pour l'IA : ton (bienveillant, s'adresse à l'adulte aidant), longueur (lecture < 5 min), terminologie officielle, nombre d'exemples/contre-exemples, format des méthodes, règles de citation, interdits (pas de méthode non enseignée au niveau, pas de contenu copié de manuels).

### 9.5 Licence

- Contenu des fiches sous **licence ouverte** (ex. CC BY-SA 4.0), cohérent avec un projet d'utilité sociale et facilitant les contributions.
- Textes officiels : cités brièvement avec source ; on ne reproduit pas les ressources Éduscol.

---

## 10. Feuille de route

### Phase 0 — Cadrage et référentiels (2-3 semaines)
- Relire les textes officiels (BO + annexes) et confirmer le tableau du §2.2.
- Transcrire les 3 référentiels collège (maths + français) en YAML.
- Écrire la charte éditoriale et le gabarit de fiche.
- Construire un premier pipeline de génération et produire **5 fiches pilotes** (maths calcul, maths géométrie, français langue, français culture littéraire, méthode) ; les relire à fond et les faire tester par quelques aidants réels pour ajuster gabarit et prompts.
- Maquettes (accueil, liste, fiche) et tests rapides sur mobile.

### Phase 1 — MVP collège Maths + Français (4-6 semaines)
- Socle technique : Astro, collections, schémas, composants de blocs, navigation, logique de programme par date.
- Recherche, impression, favoris locaux.
- Scripts de cohérence + rapport de couverture dans la CI.
- Pipeline de génération complet (§9) ; génération des vagues 1 et 2 (§5.3), passe humaine sur les `a-revoir` et l'échantillon.
- Mise en ligne, partage à quelques associations pour des retours.

### Phase 2 — Couverture complète collège (rentrée 2027 en ligne de mire)
- Génération des vagues 3 à 5 : couverture complète maths + français collège.
- **Préparer la bascule 4e (rentrée 2027)** : rattacher/régénérer les fiches pour le programme cycle 4 2026 en 4e.
- Vue progression multi-niveaux, retours utilisateurs, amélioration de la recherche.

### Phase 3 — Lycée Maths + Français
- Référentiels : maths 2de/1re 2026 (dont « Automatismes »), maths Tle (rentrée 2027), spécialité maths, maths dans l'enseignement scientifique / tronc commun ; français 2de/1re (programme 2019, œuvres au programme du bac de français qui changent régulièrement → à traiter comme données datées).
- Fiches dédiées à l'**épreuve anticipée de maths** et au **bac de français** (méthodes du commentaire, de la dissertation, de l'oral).

### Phase 4 — Autres matières clés
Ordre suggéré selon la demande en soutien scolaire : Physique-Chimie, SVT, Histoire-Géographie-EMC, Anglais, puis SES et Philosophie (Tle).
Le modèle (référentiel + fiches + rattachements) ne change pas ; seuls des **composants de blocs spécifiques** s'ajoutent (frise chronologique, carte, schéma légendé, tableau de conjugaison anglaise…).

### Plus tard (selon les retours)
- Mode hors-ligne / installable (PWA), puis éventuellement app sur les stores (emballage Capacitor, sans réécriture).
- Comptes facultatifs (sync favoris, notes perso sur l'élève — attention données de mineurs : rester minimaliste et RGPD).
- Espace association (partage de sélections de fiches entre bénévoles).
- Exercices types corrigés / générateur d'exercices.
- Assistant IA **contraint aux fiches validées** (« reformule cette explication pour un élève de 5e en difficulté »).
- CMS git-based pour rédacteurs non techniques.

---

## 11. Risques et points de vigilance

| Risque | Impact | Parade |
|---|---|---|
| Erreur de conformité ou erreur scientifique dans une fiche générée par IA (risque n°1, pas de relecture enseignante systématique) | Perte de confiance, élève induit en erreur | Référentiel transcrit à la main, génération ancrée sur l'extrait officiel, relecteur IA indépendant, contrôles déterministes, échantillonnage humain, signalement, source affichée |
| Méthode « correcte » mais pas celle enseignée en classe | Confusion pour l'élève | Extraits Éduscol/attendus dans le contexte, règle de charte « méthode du niveau uniquement », bloc « hors programme » |
| Coût / qualité de génération variables | Fiches inégales | Fiches pilotes pour caler les prompts, versionner les prompts dans le dépôt, mesurer le taux d'`a-revoir` par vague |
| Transition de programmes mal comprise par l'utilisateur | Mauvaise fiche pour l'élève | Bandeau clair du programme en vigueur + sélecteur d'année |
| Nouvelle réforme | Réécriture | Fiches indépendantes des programmes, procédure d'import, diff automatique |
| Recopie de contenus protégés (manuels, Éduscol) | Juridique | Charte : on paraphrase et on cite, exemples originaux |

---

## 12. Questions encore ouvertes

1. **Nom et identité** de l'app (et nom de domaine).
2. Faut-il dès la v1 une option **« programme de l'an prochain »** pour préparer la rentrée ? (Recommandation : oui, simple sélecteur d'année scolaire, la logique existe déjà.)
3. Hébergement du dépôt : **GitHub public** (cohérent avec le contenu ouvert et le bouton « Signaler une erreur » via issues) ?

---

## Sources consultées pour ce plan

- [Les programmes du collège — education.gouv.fr](https://www.education.gouv.fr/les-programmes-du-college-470408)
- [Bulletin officiel n°16 du 17 avril 2025 (programmes cycle 3)](https://education.gouv.fr/bo/2025/Hebdo16/MENE2504620A)
- [Annexe 1 — Programme de français pour le cycle 4 (2026)](https://www.education.gouv.fr/sites/default/files/document/Annexe%201%20%E2%80%93%20Programme%20de%20fran%C3%A7ais%20pour%20le%20cycle%204-480713.pdf)
- [Projet de programmes de français pour le cycle 4 — CSP](https://www.education.gouv.fr/le-conseil-superieur-des-programmes/projet-de-programmes-de-francais-pour-le-cycle-4-469997)
- [Ressources d'accompagnement français cycle 4 — Éduscol](https://eduscol.education.gouv.fr/5733/ressources-d-accompagnement-du-programme-de-francais-au-cycle-4)
- [Programmes et ressources en mathématiques voie GT — Éduscol](https://eduscol.education.gouv.fr/5817/programmes-et-ressources-en-mathematiques-voie-gt)
- [Épreuve anticipée de mathématiques en première — education.gouv.fr](https://www.education.gouv.fr/reussir-au-lycee/epreuve-anticipee-de-mathematiques-en-classe-de-premiere-450607)
- [BO spécial n°4 du 17 septembre 2026](https://www.education.gouv.fr/bo/2026/Special4/MENE2622640N)
- [Le programme de cycle 3 à partir de 2025 — Académie de Bordeaux](https://ent2d.ac-bordeaux.fr/disciplines/mathematiques/le-programme-de-cycle-3-a-partir-de-2025/)
- [Programmes de mathématiques — Académie de Paris](https://pia.ac-paris.fr/portail/jcms/p2_5445007/programmes-de-mathematiques)
- [Mathématiques 5e, 4e, 3e — Réforme.éducation](https://reforme.education/reforme-college/mathematiques-5e-4e-3e/)
- [Nouveau programme de français au collège 2026 — Digischool](https://www.digischool.fr/articles/college/nouveau-programme-francais-college-2026/)
- [Programme de français cycle 4 2020 (BO n°31 du 30/07/2020)](https://site.ac-martinique.fr/lettres-histoire/wp-content/uploads/sites/17/2022/02/3PM-Francais-BO-n°31-du-30-juillet-202029980.pdf)
