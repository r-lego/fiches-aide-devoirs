# Guide de rédaction des fiches

Charte éditoriale du projet « Fiches Repères ». Ce document sert à la fois de guide pour les humains et de **consigne
système** pour les agents `redacteur-fiche` et `relecteur-fiche` (`.claude/agents/`). Contrats de référence :
`src/schemas/fiche.ts` (schéma Zod), IMPLEMENTATION.md §3.5, PLAN.md §2.3, §4 et §9.

Les noms de champs ci-dessous sont ceux du schéma, à l'identique.

## 1. Pour qui écrit-on ?

Pour un **adulte non spécialiste** qui aide un collégien : étudiant, bénévole, parent. Il n'est pas enseignant, il a
peut-être oublié la notion, et il lit souvent sur son téléphone, juste avant ou pendant la séance. La fiche l'aide à :

1. se remettre l'idée en tête vite ;
2. savoir comment l'expliquer ;
3. savoir ce qui est attendu **à ce niveau** (et ce qui ne l'est pas) ;
4. employer la méthode et le vocabulaire de la classe.

Ce n'est ni un cours pour l'élève, ni un manuel, ni un recueil d'exercices.

## 2. Ton et style

- **Bienveillant et concret** : on rassure (« c'est une erreur très courante »), on ne juge ni l'élève ni l'adulte.
- On s'adresse à l'adulte (« vous », ou des formes impersonnelles : « on peut demander à l'élève… »). Pas de « tu » adressé au lecteur ; les questions à poser à l'élève sont formulées comme l'adulte les dira (avec « tu » entre guillemets).
- Phrases courtes, mots simples, un terme technique seulement s'il est utile **et** défini à sa première apparition.
- Du concret avant l'abstrait : un exemple, un dessin à faire, une situation de la vie courante, puis la règle.
- Lecture totale **inférieure à 5 minutes** (`dureeLecture` : entier de 1 à 30, en pratique 3 à 5).
- Pas de ton scolaire condescendant, pas d'humour appuyé, pas d'emoji, pas de jargon de didactique.
- Français correct, orthographe rectifiée de 1990 admise (cohérente dans toute la fiche), typographie française (espace avant `:`, `?`, `!`, guillemets « »).

## 3. Longueurs et cardinalités par champ

| Champ | Contenu | Longueur / nombre |
|---|---|---|
| `id` | `{matiere}/{slug}`, slug sans accents, tirets ; le slug est aussi le nom du fichier | indépendant des programmes |
| `titre` | nom de la notion, en clair | court, sans ponctuation finale |
| `rattachements` | ids complets d'items (`programme.matiere.niveau.domaine.item`) | **≥ 1** |
| `prerequis`, `voirAussi` | ids de fiches (`matiere/slug`) ; peuvent ne pas exister encore (avertissement) | 0 à 4 chacun |
| `dureeLecture` | minutes | 1 à 30 (viser 3-5) |
| `enBref` | l'idée essentielle, 2-3 phrases | **≤ 400 caractères** (obligatoire) |
| `programme.attendus` | paraphrase de ce qui est attendu de l'élève **à ce niveau** | ≥ 1 ligne |
| `programme.horsProgramme` | ce qu'il ne faut pas exiger à ce niveau | 0 à 4 lignes (liste vide autorisée) |
| `comprendre` | explication pour l'adulte | **80 à 250 mots** (contrôle éditorial) |
| `methode` | `etapes` (≥ 1) et `redaction` (facultative) | 3 à 6 étapes ; **toujours en maths** ; selon la fiche en français ; sinon `null` |
| `exemples` | `enonce`, `solution`, `commentaire` (facultatif) | **2 à 4**, du plus simple au plus difficile |
| `contreExemples` | `enonce`, `pourquoiFaux` | **≥ 1** (1 à 3) |
| `erreursFrequentes` | `erreur`, `cause`, `commentAider` | **≥ 1** (1 à 3) |
| `expliquer` | pistes : analogie, manipulation, formulation | **≥ 1** (2 à 4) |
| `questions` | `question`, `reponseAttendue` | **3 à 5** |
| `vocabulaire` | `terme`, `definition` | facultatif, 2 à 6 entrées |
| `pourAllerPlusLoin` | au-delà du programme, signalé comme tel | facultatif (`null` sinon) |
| `meta` | `statut`, `generePar`, `relecture`, `majLe` | voir §8 |

Les champs non listés ici sont interdits (le schéma est strict : toute clé inconnue est rejetée). `matiere` doit être le préfixe de `id`.

Rôle de chaque bloc : `enBref` = ce que l'adulte doit retenir s'il n'a que 30 secondes. `comprendre` = pour **l'adulte** (pas pour
l'élève). `exemples` = corrigés, gradués. `contreExemples` = ce qui **ressemble** mais **est faux** (un contre-exemple doit être
réellement faux, pas seulement « moins bon »). `erreursFrequentes` = l'erreur, pourquoi l'élève la commet, comment l'aider.
`expliquer` = analogies, manipulations, formulations qui marchent : pistes **concrètes et non contradictoires** ; une analogie est **développée** (ce qui correspond à quoi, ce qu'on en déduit), pas seulement nommée, et **ne répète pas `comprendre`**. `questions` = à poser à l'élève, avec la réponse attendue.

## 4. Règles de conformité au programme (PLAN.md §2.3)

1. **Une fiche = un ancrage officiel.** Chaque fiche est rattachée à au moins un item du référentiel (`rattachements`). Le contenu couvre **cet item**, pas plus.
2. **Intitulés officiels non reformulés.** On cite les intitulés de domaines et d'items à l'identique ; une reformulation « en clair » va dans le `titre` de la fiche, jamais en lieu et place de l'intitulé officiel.
3. **Niveau.** On n'enseigne rien qui dépasse le niveau de l'item. Tout ce qui le dépasse est :
   - soit écarté ;
   - soit signalé dans `programme.horsProgramme` (« ce qu'il ne faut pas exiger ») ;
   - soit présenté dans `pourAllerPlusLoin`, explicitement comme facultatif.
4. **Méthode enseignée au niveau.** Les méthodes et la rédaction sont celles de la classe à ce niveau. Si une méthode plus rapide existe mais n'est pas enseignée, ne pas la présenter comme « la » méthode (au plus dans `pourAllerPlusLoin`).
5. **Notions voisines.** Pour savoir ce qui est attendu ou pas encore attendu, comparer avec les items voisins du même niveau et du même domaine, et les fiches des niveaux précédents (prérequis).
6. **Plusieurs programmes.** Si une notion survit à une réforme, ajouter un rattachement à l'item du nouveau programme plutôt que dupliquer la fiche, **à condition de respecter la règle des rattachements (règle 9)**.
7. **Terminologie officielle** : voir `docs/terminologie-grammaticale.md` (français) et les notations du collège (maths).
8. Les textes officiels sont **paraphrasés** ; au plus une citation très courte entre guillemets.
9. **Règle des rattachements.** Rattacher une fiche à un item (d'un autre niveau ou d'un autre programme) **seulement si la fiche couvre l'attendu de cet item dans son cœur** : `programme.attendus`, `comprendre`, `methode`, `exemples` ou `questions`. Une mention dans `pourAllerPlusLoin` ou `horsProgramme` ne suffit pas. Sinon, **ne pas rattacher** : l'item aura sa propre fiche. Exception acceptable : une fiche de **méthode générale** (ex. rédiger une démonstration) dont la compétence est identique d'un niveau à l'autre, les différences de contexte étant signalées (`programme.attendus` ou `horsProgramme`). Avant de rattacher, relire l'`extrait` de chaque item et vérifier chaque verbe d'attendu (ex. « sa réciproque, sa contraposée », « COD pronom relatif »).
10. **Cohérence `horsProgramme`.** Ne jamais déclarer « hors programme » une notion exigée par l'un des items rattachés (y compris d'un autre programme ou niveau). Si une notion est hors programme pour un item, ne pas rattacher la fiche à l'item qui l'exige (règle 9).
11. **Le référentiel fait foi.** Ce qui est attendu à un niveau se lit dans l'`intitule`, l'`extrait` et les items « Automatismes » du niveau, **jamais** dans un exemple de ce guide ni dans la mémoire du modèle. En cas de désaccord, le référentiel l'emporte ; relire l'extrait de chaque item rattaché.
12. **Automatismes.** Quand le programme du niveau (2025/2026) comporte des items « Automatismes » concernant la notion, les reprendre comme `exemples` ou `questions` (calculs et formats visés), et le dire dans le `commentaire` ou les `attendus`.

## 5. Interdits

- **Copier** un manuel, une ressource Éduscol, un site de cours, une fiche commerciale. On reformule et on invente ses propres exemples.
- **Inventer** un contenu et le présenter comme officiel (une « règle du programme » qui n'existe pas, un intitulé reformulé, une œuvre « imposée » sans source). En cas de doute : « souvent étudiée », « selon le choix de l'enseignant », ou ne pas l'écrire.
- Une méthode non enseignée au niveau présentée comme la méthode attendue.
- Une notion hors niveau non signalée.
- Un exemple ou une solution non vérifiés (recalculer chaque calcul).
- Un contre-exemple qui n'est pas réellement faux.
- Des données personnelles, des marques, de la publicité.
- Toucher à une fiche `meta.statut: revu` : intouchable pour un agent sans demande explicite de l'utilisateur.

## 6. Règles par matière

### 6.1 Mathématiques

- **LaTeX** : `$…$` en ligne, `$$…$$` en bloc. Une fraction s'écrit `\frac{a}{b}` (au collège : `\frac`, `\dfrac` si besoin de lisibilité).
- **Notations du collège** : virgule décimale (`3{,}5` en LaTeX pour éviter l'espace, ou « 3,5 » dans le texte hors formule), multiplication `\times`, division `\div` ou `\frac`, angle `\widehat{ABC}`, segment `[AB]`, longueur `AB`, droite `(AB)`, demi-droite `[AB)`, perpendiculaire `\perp`, parallèle `\parallel`, appartenance `\in`. Ne pas utiliser de notation du lycée (vecteurs, `\mathbb{R}` non justifié, `\Rightarrow` pour rédiger).
- **Méthode et rédaction attendues au collège** : présenter les étapes dans l'ordre, une égalité par ligne (« =… » aligné), phrase de conclusion, unités, justification par la propriété du cours (« Dans le triangle ABC rectangle en A, d'après le théorème de Pythagore… »). Le champ `methode.redaction` montre la présentation attendue sur la copie.
- **Exemples** : chiffrés, gradués (cas simple → cas typique → cas un peu plus riche, jamais au-delà du niveau). **Recalculer chaque résultat** et vérifier la cohérence (ordre de grandeur).
- Figures : décrire par le texte (« un triangle ABC rectangle en A ») ; pas d'images dans le YAML.
- Fiche liée à un outil (calculatrice, tableur, Scratch) : n'en parler que si le programme du niveau le demande.

### 6.2 Français — étude de la langue

- **Terminologie officielle uniquement** (`docs/terminologie-grammaticale.md`), y compris dans les corrections et les définitions. Ne pas employer un terme listé dans « Termes à éviter ».
- Exemples : **phrases courtes, correctes, du quotidien** ; une seule difficulté à la fois ; l'élément étudié mis en évidence en **gras** (`**…**`). Les phrases fausses ne vont que dans `contreExemples` et `erreursFrequentes`, et sont **explicitement annoncées comme fausses**.
- Orthographe : la graphie des exemples doit être irréprochable (les accords sont contrôlés).
- **Listes exhaustives ou « par exemple »** : quand on énumère une petite liste fermée (pronoms personnels COD : me, te, le, la, nous, vous, les, avec l'élision m', t', l'), la donner **complète** ; sinon écrire « par exemple ».
- **Formulations factuelles prudentes** : éviter « toujours », « jamais », « tous » quand des exceptions existent (ex. le participe passé n'est précédé d'un auxiliaire que dans un temps composé). Préférer « le plus souvent », « dans un temps composé », ou nommer l'exception.
- La fiche explique la règle **et le raisonnement** (comment le trouver : « poser la question… », « remplacer par… »), pas seulement la règle.

### 6.3 Français — culture littéraire

Une fiche par entrée ou questionnement du programme. Elle répond à quatre questions :

1. **De quoi parle ce thème ?** (`comprendre`) : en clair, sans histoire littéraire détaillée.
2. **Quelles œuvres sont souvent étudiées ?** (`exemples`) : des **exemples d'œuvres ou d'extraits** (titre, auteur, époque), avec ce qu'on peut en dire. Ne jamais présenter une liste comme « le programme » (voir le modèle ci-dessous) : le programme officiel laisse le choix des œuvres à l'enseignant. Écrire « souvent étudiées », « par exemple ».
3. **Quelles questions poser ?** (`questions`) : sur le texte, avec la réponse attendue.
4. **Comment aider à rédiger ?** (`methode`) : étapes simples pour un court paragraphe (affirmer, citer, expliquer).

**Modèle à suivre** : la fiche pilote `francais/se-raconter-se-representer` (relue `ok`). Ses traits : œuvres présentées comme « souvent étudiées » et « à confirmer avec le choix de l'enseignant » (et `horsProgramme` rappelle que le choix revient à l'enseignant) ; titres, auteurs, **dates et noms de personnages vérifiés** (date de publication, posthume le cas échéant) ; **contre-exemples sur les confusions de genre** (autobiographie/roman, auteur/narrateur/personnage…) ; notions du lycée reléguées en `horsProgramme` ou `pourAllerPlusLoin`.

Ne rien citer au-delà d'un extrait très court (droit d'auteur) ; ne pas inventer de citation : en cas de doute sur un vers, ne pas le citer.

### 6.4 Français — fiches de méthode

(Rédiger un paragraphe argumenté, répondre à une question de compréhension, préparer la dictée.) `methode` obligatoire, `redaction` = un modèle de réponse ; exemples = des réponses d'élève bien et mal construites (ces dernières en `contreExemples`).

## 7. Règles YAML

Les erreurs de YAML sont la première cause de rejet par `pnpm content:check`.

1. **Guillemets** : toute chaîne courte qui contient `:`, `#`, `{`, `}`, `[`, `]`, `,` en début, `*`, `&`, `!`, `|`, `>`, `'`, `"`, `%`, `@`, une backquote, ou qui commence par un tiret, un chiffre suivi de texte ou `?` **doit** être entre guillemets doubles `"…"`. Par prudence : **mettre toutes les chaînes courtes entre guillemets doubles**.
2. **Dans une chaîne entre guillemets doubles**, l'antislash est un caractère d'échappement : **tout antislash LaTeX doit être doublé** (`"$\\frac{1}{4}$"`, `"$\\times$"`) ; un guillemet double littéral s'écrit `\"`. Préférer les guillemets français « » pour citer, ce qui évite le problème.
3. **Blocs `|`** (texte littéral, retours à la ligne conservés) : pour `comprendre`, `pourAllerPlusLoin` ; **l'antislash n'y est pas échappé** : on écrit `$\frac{1}{4}$` tel quel. Indentation cohérente (2 espaces de plus que la clé).
4. **Blocs `>`** (texte replié : les retours à la ligne deviennent des espaces) : pour `enBref`. Même règle sur l'antislash (aucun échappement).
5. **Ne pas mélanger** : dans un bloc `|`/`>`, ne pas doubler les antislashs ; entre guillemets, toujours les doubler.
6. **Apostrophes** dans une chaîne entre guillemets doubles : aucun problème (`"l'élève"`). Dans une chaîne entre apostrophes simples, il faudrait les doubler : **ne pas utiliser les apostrophes simples comme délimiteurs**.
7. **Listes** : `- ` suivi de la valeur ; listes vides `[]`. `null` pour les champs facultatifs vides (`methode: null`, `pourAllerPlusLoin: null`) ou omettre le champ.
8. **Dates** : `majLe: 2026-11-28` (format `AAAA-MM-JJ`, sans guillemets).
9. **Markdown** accepté dans les champs texte : `**gras**`, `*italique*`, listes. Pas de HTML.
10. **Indentation** : 2 espaces, jamais de tabulation. Un fichier = une fiche, nommé `{slug}.yaml`, dans `content/fiches/{matiere}/`.
11. Un nombre dans une chaîne n'est pas un nombre : `dureeLecture: 4` (nombre entier, sans guillemets).

## 8. Bloc `meta`

```yaml
meta:
  statut: genere            # genere | a-revoir | revu
  generePar: "claude-code/redacteur-fiche@v1"
  relecture:                # écrit par le relecteur ; null ou absent à la création
    verdict: ok             # ok | a-revoir
    remarques: []
  majLe: 2026-11-28
```

- Le **rédacteur** met `statut: genere`, `generePar: "claude-code/redacteur-fiche@v1"`, `majLe` = date du jour, et n'écrit pas `relecture` (ou `null`).
- Le **relecteur** remplit `relecture` et met `statut` à `genere` (verdict `ok`) ou `a-revoir` (verdict `a-revoir`).
- `revu` n'est posé que par un humain. **Une fiche `revu` n'est jamais modifiée par un agent.**

## 9. Exemples commentés

Les deux fiches complètes ci-dessous sont aussi dans `docs/exemples/` (fichiers YAML valides, vérifiés contre le schéma). Leurs ids
d'items sont illustratifs. Les commentaires du guide suivent chaque fiche.

### 9.1 Maths — « Additionner et soustraire des fractions » (5e)

```yaml
# EXEMPLE ILLUSTRATIF (voir docs/guide-redaction.md) : l'id d'item ci-dessous ne correspond pas
# forcément à un référentiel existant. Ne pas copier dans content/fiches/.
id: maths/fractions-addition-soustraction
titre: "Additionner et soustraire des fractions"
matiere: maths
rattachements:
  - college-c4-2026.maths.5e.nombres-calcul.fractions-addition-soustraction
prerequis: [maths/fractions-sens, maths/fractions-egalite]
voirAussi: [maths/fractions-comparaison]
dureeLecture: 5
enBref: >
  On ne peut additionner ou soustraire que des parts de même taille : il faut donc d'abord
  écrire les deux fractions avec le même dénominateur. Ensuite, on garde ce dénominateur
  et on calcule avec les numérateurs.
programme:
  attendus:
    - "Additionner et soustraire des fractions de même dénominateur."
    - "Additionner et soustraire des fractions de dénominateurs quelconques."
    - "Simplifier le résultat quand c'est possible."
  horsProgramme:
    - "Calcul avec des fractions négatives : pas avant l'étude des nombres relatifs."
comprendre: |
  Une fraction comme $\frac{3}{4}$ dit « trois parts, chacune valant un quart ». Additionner, c'est regrouper des
  parts : deux quarts plus un quart font trois quarts. Cela ne marche que parce que les parts ont la même taille.
  Pour $\frac{1}{2} + \frac{1}{4}$, les parts sont de tailles différentes (des moitiés et des quarts). On les rend
  comparables en découpant la moitié en deux quarts : $\frac{1}{2} = \frac{2}{4}$. On obtient alors
  $\frac{2}{4} + \frac{1}{4} = \frac{3}{4}$.
  Pendant le calcul, le dénominateur ne change pas : il ne dit que la taille des parts. Seuls les numérateurs, qui
  comptent les parts, s'additionnent ou se soustraient.
  À ce niveau, les dénominateurs peuvent être quelconques. Quand l'un est un multiple de l'autre (2 et 4, 3 et 6…), on
  réécrit une seule fraction ; sinon (4 et 6), on cherche un dénominateur commun, par exemple 12. Le résultat peut
  dépasser 1, et on le simplifie si c'est possible.
methode:
  etapes:
    - "Regarder les dénominateurs. S'ils sont égaux, passer directement à l'étape 3."
    - "Trouver un dénominateur commun (l'un des deux s'il est multiple de l'autre, sinon un multiple commun) et réécrire chaque fraction avec ce dénominateur (multiplier numérateur et dénominateur par le même nombre)."
    - "Additionner ou soustraire les numérateurs, en gardant le dénominateur commun."
    - "Simplifier la fraction obtenue si possible."
  redaction: "Sur la copie, on écrit toutes les étapes à la suite : $\\frac{1}{2} + \\frac{3}{4} = \\frac{2}{4} + \\frac{3}{4} = \\frac{5}{4}$."
exemples:
  - enonce: "Calculer $\\frac{3}{8} + \\frac{2}{8}$."
    solution: "$\\frac{3}{8} + \\frac{2}{8} = \\frac{5}{8}$"
    commentaire: "Même dénominateur : on additionne les numérateurs et on garde le dénominateur."
  - enonce: "Calculer $\\frac{1}{2} + \\frac{3}{4}$."
    solution: "$\\frac{1}{2} + \\frac{3}{4} = \\frac{2}{4} + \\frac{3}{4} = \\frac{5}{4}$"
    commentaire: "4 est un multiple de 2 : on remplace $\\frac{1}{2}$ par $\\frac{2}{4}$. Le résultat est plus grand que 1, c'est normal."
  - enonce: "Calculer $\\frac{5}{6} - \\frac{1}{3}$."
    solution: "$\\frac{5}{6} - \\frac{1}{3} = \\frac{5}{6} - \\frac{2}{6} = \\frac{3}{6} = \\frac{1}{2}$"
    commentaire: "On remplace $\\frac{1}{3}$ par $\\frac{2}{6}$, puis on simplifie par 3."
  - enonce: "Calculer $\\frac{1}{4} + \\frac{1}{6}$."
    solution: "$\\frac{1}{4} + \\frac{1}{6} = \\frac{3}{12} + \\frac{2}{12} = \\frac{5}{12}$"
    commentaire: "Aucun dénominateur n'est multiple de l'autre : 12 est un multiple commun de 4 et de 6."
contreExemples:
  - enonce: "$\\frac{1}{2} + \\frac{1}{4} = \\frac{2}{6}$"
    pourquoiFaux: "On a additionné les numérateurs et les dénominateurs. Le résultat $\\frac{2}{6} = \\frac{1}{3}$ est plus petit que $\\frac{1}{2}$ alors qu'on a ajouté quelque chose : c'est impossible. La bonne réponse est $\\frac{3}{4}$."
  - enonce: "$\\frac{3}{4} - \\frac{1}{2} = \\frac{2}{2}$"
    pourquoiFaux: "On a soustrait les numérateurs et les dénominateurs sans rendre les parts comparables ; de plus $\\frac{2}{2} = 1$ est plus grand que $\\frac{3}{4}$ alors qu'on a retiré quelque chose. Avec $\\frac{1}{2} = \\frac{2}{4}$, on trouve $\\frac{3}{4} - \\frac{2}{4} = \\frac{1}{4}$."
erreursFrequentes:
  - erreur: "Additionner les numérateurs ET les dénominateurs."
    cause: "L'élève lit la fraction comme « deux nombres l'un sur l'autre » et calcule en haut et en bas, comme il le fait pour la multiplication."
    commentAider: "Revenir à un dessin : une barre de chocolat coupée en 2, une autre en 4. Demander : « Peut-on dire combien de parts on a, si elles n'ont pas la même taille ? »"
  - erreur: "Changer le dénominateur sans changer le numérateur (écrire $\\frac{1}{2} = \\frac{1}{4}$)."
    cause: "L'élève retient « il faut un 4 en bas » mais oublie que la fraction doit rester égale."
    commentAider: "Faire constater, sur un dessin, qu'une moitié vaut deux quarts : ce qu'on fait en bas, on le fait en haut."
expliquer:
  - "Parler de parts de gâteau : on ne peut pas compter ensemble des moitiés et des quarts sans les découper de la même façon. On découpe les moitiés en quarts, puis on compte."
  - "Utiliser une bande unité (ou une règle graduée) découpée en 2, 4 et 8 : l'élève voit directement que $\\frac{1}{2}$ et $\\frac{2}{4}$ occupent la même place."
  - "Rapprocher du langage courant : « 2 pommes + 3 pommes = 5 pommes ». Les « pommes » sont les quarts ; on ne change pas d'unité en comptant."
questions:
  - question: "Combien font $\\frac{2}{7} + \\frac{4}{7}$ ?"
    reponseAttendue: "$\\frac{6}{7}$ : on garde le dénominateur 7."
  - question: "Comment écrire $\\frac{1}{3}$ avec 6 en bas ?"
    reponseAttendue: "$\\frac{2}{6}$ : on multiplie en haut et en bas par 2."
  - question: "Combien font $\\frac{1}{3} + \\frac{1}{6}$ ?"
    reponseAttendue: "$\\frac{2}{6} + \\frac{1}{6} = \\frac{3}{6} = \\frac{1}{2}$."
  - question: "Pourquoi le résultat de $\\frac{1}{2} + \\frac{1}{4}$ s'exprime-t-il en quarts ?"
    reponseAttendue: "Parce qu'on ne peut compter ensemble que des parts de même taille : on travaille en quarts, donc le résultat est $\\frac{3}{4}$."
vocabulaire:
  - terme: "dénominateur"
    definition: "Le nombre du bas d'une fraction : il indique en combien de parts égales l'unité est partagée."
  - terme: "numérateur"
    definition: "Le nombre du haut d'une fraction : il indique combien de parts on prend."
  - terme: "fractions égales"
    definition: "Deux fractions qui représentent le même nombre, par exemple $\\frac{1}{2}$ et $\\frac{2}{4}$."
pourAllerPlusLoin: |
  Pour aller plus vite, on peut chercher le **plus petit** dénominateur commun (4 et 6 : 12 plutôt que 24).
  Ce n'est pas à exiger : n'importe quel dénominateur commun donne un résultat correct, à simplifier ensuite.
meta:
  statut: genere
  generePar: "claude-code/redacteur-fiche@v1"
  relecture:
    verdict: ok
    remarques: []
  majLe: 2026-11-28
```

Points à remarquer :

- `enBref` : 2 phrases, 211 caractères, l'idée centrale (« même taille de parts ») sans formule.
- `programme.attendus` / `horsProgramme` : ce qui est attendu (dénominateurs quelconques, comme dans l'extrait 5e 2026) et ce qu'il ne faut **pas** exiger (fractions négatives). C'est ici qu'on signale le « trop tôt ». **Le référentiel fait foi** : une version précédente de cet exemple limitait la 5e aux multiples, ce qui était faux.
- `comprendre` : 153 mots, une image (les parts), le pourquoi, puis le cas du niveau. Blocs `|` : les `\frac` ne sont pas doublés.
- `methode.etapes` : 4 étapes dans l'ordre ; `redaction` : la présentation sur la copie, entre guillemets donc `\\frac` doublé.
- `exemples` : 4 exemples gradués, dont un cas de dénominateurs sans lien (attendu en 5e) ; chaque résultat a été recalculé. Le commentaire n'est présent que quand il apporte quelque chose.
- `contreExemples` : réellement faux (`1/2 + 1/4 = 2/6`), avec une vérification de bon sens (« le résultat est plus petit qu'un des termes »).
- `erreursFrequentes` : l'erreur, la cause (pourquoi l'élève la commet), et comment l'adulte peut aider.
- `expliquer` : trois pistes distinctes, concrètes et développées (gâteau, bande unité, langage courant).
- `questions` : 4 questions de difficulté croissante, réponse attendue précise.
- `pourAllerPlusLoin` : le cas hors niveau est signalé comme à ne pas exiger.

### 9.2 Français — « Dire l'amour » (culture littéraire, 4e)

```yaml
# EXEMPLE ILLUSTRATIF (voir docs/guide-redaction.md) : fiche de culture littéraire. L'id d'item ne
# correspond pas forcément à un référentiel existant. Ne pas copier dans content/fiches/.
id: francais/dire-l-amour
titre: "Dire l'amour"
matiere: francais
rattachements:
  - college-c4-2020.francais.4e.culture-litteraire.dire-l-amour
prerequis: []
voirAussi: [francais/figures-de-style-comparaison-metaphore]
dureeLecture: 5
enBref: >
  Ce thème interroge la façon dont la littérature met des mots sur l'amour : déclarations,
  joie, souffrance, amour impossible. Les élèves lisent des poèmes, des scènes de théâtre
  et des récits, et apprennent à repérer comment les mots font ressentir les sentiments.
programme:
  attendus:
    - "Lire des textes variés (poèmes, théâtre, récits) qui expriment l'amour sous différentes formes."
    - "Comprendre comment le choix des mots, des images et du rythme exprime un sentiment."
    - "Mettre en relation plusieurs textes pour dégager des points communs et des différences."
    - "Écrire pour dire un sentiment, en s'inspirant des textes lus."
  horsProgramme:
    - "Histoire détaillée des courants littéraires : à ce niveau, on situe seulement les œuvres dans le temps."
    - "Analyse savante de la versification : la lecture à voix haute suffit pour sentir le rythme."
comprendre: |
  Le thème « Dire l'amour » ne demande pas d'expliquer ce qu'est l'amour, mais de regarder comment les auteurs le
  racontent ou le chantent. Un même sentiment peut se dire de façons très différentes : en vers pour un poème
  (le poète s'adresse à la personne aimée ou parle de lui), en dialogue au théâtre (les personnages se parlent, on les
  voit agir), en récit dans un roman (un narrateur décrit ce que ressentent les personnages).
  Les textes ne parlent pas que de bonheur : on y trouve aussi l'attente, la jalousie, la séparation, l'amour
  interdit ou impossible. Un texte dit parfois l'amour sans employer le mot : par des images (une comparaison, une
  métaphore), par des mots qui évoquent la douceur ou la douleur, ou par le rythme des phrases.
  Pour l'adulte qui aide : l'essentiel est de faire parler l'élève sur ce qu'il ressent à la lecture, puis de
  l'aider à retrouver, dans le texte, les mots ou les images qui provoquent cet effet.
methode:
  etapes:
    - "Lire le texte à voix haute, puis demander à l'élève : « Qui parle ? À qui ? »"
    - "Dire en une phrase ce que le texte exprime (joie, regret, déclaration, plainte…)."
    - "Relever deux ou trois mots ou images qui montrent ce sentiment, et expliquer leur effet."
    - "Rédiger un court paragraphe : une phrase pour affirmer l'idée, une citation du texte, une phrase pour expliquer."
  redaction: "Modèle de paragraphe : « Dans ce poème, l'auteur exprime … Il écrit : « … ». Cette image montre que … »"
exemples:
  - enonce: "Ronsard, « Mignonne, allons voir si la rose… » (XVIe siècle) : un poème qui dit l'amour en parlant d'une fleur."
    solution: "Le poète invite la femme aimée à profiter du moment présent, car la beauté passe vite, comme la rose. L'amour est dit à travers le temps qui passe."
    commentaire: "Un bon point de départ : un poème court, qu'on peut lire à voix haute, avec une image simple à repérer."
  - enonce: "Shakespeare, *Roméo et Juliette* (vers 1595) : au théâtre, un amour que la haine entre deux familles rend impossible."
    solution: "Les deux jeunes gens s'aiment malgré l'interdit et la pièce se termine par leur mort. L'amour est montré par le dialogue et l'action, pas seulement par des images."
    commentaire: "Occasion de montrer que « dire l'amour » n'est pas toujours raconter un bonheur."
  - enonce: "Rostand, *Cyrano de Bergerac* (1897) : un personnage qui dit son amour avec des mots, mais sous le nom d'un autre."
    solution: "Cyrano met son talent d'écrivain au service de Roxane sans oser avouer que les lettres viennent de lui. Les mots deviennent la seule façon de dire l'amour."
    commentaire: "Œuvre souvent choisie par les enseignants, en extraits ou en intégralité : à confirmer avec le cahier de l'élève."
contreExemples:
  - enonce: "« Dire l'amour, c'est toujours raconter une histoire d'amour heureuse. »"
    pourquoiFaux: "De nombreuses œuvres disent l'amour à travers la séparation, la souffrance ou la mort (*Roméo et Juliette*). Le thème couvre toutes les formes de l'amour, pas seulement le bonheur."
  - enonce: "« Un texte parle d'amour seulement s'il contient le mot « amour ». »"
    pourquoiFaux: "Le sentiment peut être exprimé par des images, des gestes ou le rythme. Le poème de Ronsard compare la femme à une fleur sans définir l'amour."
erreursFrequentes:
  - erreur: "Résumer l'histoire au lieu d'expliquer comment le texte dit le sentiment."
    cause: "L'élève confond « raconter ce qui se passe » et « analyser les mots employés »."
    commentAider: "Poser la question : « Quel mot ou quelle image te fait sentir cela ? » et demander de le recopier avant de rédiger."
  - erreur: "Citer le texte sans l'expliquer."
    cause: "L'élève pense qu'une citation « prouve » toute seule ce qu'il avance."
    commentAider: "Proposer le schéma : j'affirme, je cite, j'explique. Faire écrire « Cela montre que… » après chaque citation."
expliquer:
  - "Partir du vécu : « Comment dirais-tu à quelqu'un que tu tiens à lui, sans lui dire « je t'aime » ? » Les réponses de l'élève ressemblent aux procédés des auteurs."
  - "Comparer un poème et une chanson d'amour que l'élève connaît : mêmes procédés (images, répétitions, rythme)."
  - "Faire lire à voix haute avec deux intonations différentes (tendre, triste) pour sentir comment le ton change le sens."
questions:
  - question: "Qui parle dans ce texte, et à qui ?"
    reponseAttendue: "On attend une identification de celui qui parle (poète, personnage, narrateur) et de la personne à qui il s'adresse."
  - question: "Quel sentiment ressens-tu à la lecture : joie, tristesse, désir, regret ?"
    reponseAttendue: "Une réponse personnelle, qu'il faut ensuite appuyer sur un mot ou une image du texte."
  - question: "Quel mot ou quelle image montre ce sentiment ?"
    reponseAttendue: "Un mot, une comparaison ou une métaphore relevés dans le texte et expliqués."
  - question: "Ce texte parle-t-il d'un amour heureux ? Pourquoi ?"
    reponseAttendue: "Une réponse justifiée : heureux, impossible, perdu… avec un élément du texte."
vocabulaire:
  - terme: "registre lyrique"
    definition: "Façon d'exprimer des sentiments personnels (amour, tristesse, nostalgie), souvent en poésie."
  - terme: "sonnet"
    definition: "Poème de quatorze vers, souvent utilisé pour dire l'amour."
  - terme: "tragédie"
    definition: "Pièce de théâtre qui se termine mal, souvent par la mort des personnages."
pourAllerPlusLoin: |
  On peut comparer la façon dont un même thème (l'amour) est traité à des époques différentes : un poème du
  XVIe siècle, une chanson d'aujourd'hui. Ce n'est pas exigé au niveau, mais cela aide l'élève à comprendre que
  les mots de l'amour ont une histoire.
meta:
  statut: genere
  generePar: "claude-code/redacteur-fiche@v1"
  relecture:
    verdict: ok
    remarques: []
  majLe: 2026-11-28
```

Points à remarquer :

- `comprendre` répond à « de quoi parle ce thème » sans histoire littéraire : on décrit les formes (poème, théâtre, récit) et la variété des sentiments.
- `exemples` = **œuvres souvent étudiées** : « souvent choisie par les enseignants », jamais « imposée ». Aucune citation inventée.
- `methode` = « comment aider à rédiger » : affirmer, citer, expliquer.
- `contreExemples` : des idées reçues réellement fausses (l'amour n'est pas toujours heureux, le mot n'est pas nécessaire).
- `programme.horsProgramme` : ce qui relèverait de la classe de lycée ou de l'analyse savante.
- `vocabulaire` : définitions courtes, sans jargon.

## 10. Liste de contrôle avant de rendre une fiche

- [ ] Ancrée sur l'item (extrait lu, intitulé officiel respecté, rien au-delà du niveau sans signalement).
- [ ] Items voisins, items « Automatismes » du niveau et fiches prérequises consultés ; automatismes pertinents repris en exemples ou questions.
- [ ] **Chaque rattachement** couvre l'attendu de son item dans le cœur de la fiche (pas seulement `pourAllerPlusLoin`) ; aucune notion de `horsProgramme` n'est exigée par un item rattaché.
- [ ] `expliquer` : pistes concrètes, développées, non contradictoires, sans répéter `comprendre`.
- [ ] Listes fermées complètes (ou « par exemple ») ; pas de « toujours / jamais » abusif.
- [ ] Tous les champs obligatoires présents, longueurs respectées (`enBref` ≤ 400 caractères, `comprendre` 80-250 mots).
- [ ] Exemples recalculés ou relus ; contre-exemples réellement faux.
- [ ] Terminologie officielle (français) / notations du collège (maths).
- [ ] YAML : guillemets, antislashs, blocs `|` et `>`.
- [ ] `pnpm content:check --fiche <id>` passe.
- [ ] Aucune fiche `statut: revu` modifiée.

## Histoire-géographie et EMC (ajout décembre 2026)

**Histoire-géographie**
- `comprendre` : la problématique du thème en langage simple, puis les **repères** attendus (dates, personnages, lieux, notions) tels que le programme les liste ; ne pas ajouter de repères que le programme n'exige pas sans les signaler en `pourAllerPlusLoin`.
- `methode` (recommandée) : les capacités travaillées au collège — se repérer dans le temps (frise) et dans l'espace (carte, croquis), analyser un document (nature, auteur, date, idée principale, intérêt), raconter/expliquer (développement construit), réaliser un croquis.
- `exemples` : une question de cours corrigée, un document court décrit et analysé (sans reproduire de document protégé), une frise ou une localisation commentée.
- `contreExemples` : anachronismes, confusions de dates, de notions (ex. empire / royaume, climat / météo), généralisations abusives.
- **Faits vérifiés** : chaque date, chiffre, lieu ou nom doit être exact ; en cas de doute, ne pas l'écrire.
- Préciser quand un thème est au choix de l'enseignant (études de cas).

**EMC (enseignement moral et civique, programme 2024)**
- Partir des **notions** et **valeurs** du programme (liberté, égalité, fraternité, laïcité, droit, institutions…) avec des définitions exactes et des exemples concrets de la vie de l'élève et de la société.
- **Neutralité** : présenter les institutions, les règles et les débats de manière factuelle et équilibrée ; aucune opinion politique ou partisane.
- Textes de référence cités exactement (Déclaration des droits de l'homme et du citoyen de 1789, Constitution de 1958, Convention internationale des droits de l'enfant de 1989, loi de 1905…), avec leur date.
- `methode` : pistes concrètes (débattre en respectant des règles, argumenter, analyser une situation, un document, une décision de justice) ; `questions` orientées vers la compréhension et le raisonnement, pas l'opinion.
