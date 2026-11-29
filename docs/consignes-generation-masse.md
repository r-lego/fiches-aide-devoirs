# Consignes de génération en masse (lots WP9)

Ces consignes s'appliquent à chaque agent de lot. Elles complètent `docs/guide-redaction.md` (qui fait foi pour le contenu d'une fiche) et `.claude/agents/redacteur-fiche.md` (procédure de rédaction d'une fiche).

## Avant de commencer

1. Lis `AGENTS.md`, `docs/guide-redaction.md`, `docs/terminologie-grammaticale.md` (français), `.claude/agents/redacteur-fiche.md`, et les 5 fiches pilotes de `content/fiches/` (modèles de qualité, avec leur `meta.relecture`).
2. Liste les items de ton lot sans fiche : `pnpm content:coverage --programme <p> --matiere <m> --niveau <n> --json`, puis garde uniquement les domaines de ton lot.

## Regroupement des items en fiches

- Une fiche couvre **1 à 3 items** (4 au maximum) du **même niveau**, quand ils relèvent de la même notion (ex. trois objectifs sur l'addition et la soustraction des relatifs → une fiche). Ne regroupe pas des notions différentes pour réduire le nombre de fiches.
- Les items très généraux (posture, plaisir de lire, « consolider les acquis ») sont rattachés à une fiche de méthode ou de compétence plus large du même domaine, qui les traite réellement dans son cœur.
- Les items « Automatismes » : rattache-les à la fiche de la notion concernée si la fiche reprend vraiment ces automatismes en exemples/questions ; sinon, crée une fiche « Automatismes : <thème> » courte (exemples = les automatismes officiels corrigés, erreurs fréquentes, questions).
- Règle des rattachements du guide : rattacher seulement si l'attendu de l'item est traité dans le cœur de la fiche.

## Nommage et fichiers (important : plusieurs lots travaillent en même temps)

- **Slug de toute nouvelle fiche = `<notion>-<niveau>`** (ex. `maths/nombres-relatifs-addition-5e`, `francais/accord-sujet-verbe-3e`). Cela évite les collisions entre lots qui tournent en parallèle.
- **Ne modifie aucune fiche que tu n'as pas créée dans ce lot** (ni les fiches pilotes, ni celles des autres lots). Les liens et fusions entre niveaux seront faits ensuite par un passage de dédoublonnage.
- Avant d'écrire un fichier, vérifie qu'il n'existe pas déjà.
- `prerequis` / `voirAussi` peuvent pointer vers des fiches d'autres niveaux en utilisant la convention de slug ci-dessus (ex. `maths/fractions-egalite-6e`) même si elles n'existent pas encore : c'est un avertissement, pas une erreur.

## Leçons de la première vague (à appliquer)

- **Ne jamais déclarer une notion « hors programme » ou « pas un attendu » par déduction.** Les extraits du référentiel sont courts : avant d'écrire une restriction de niveau (dénominateurs, personnes de conjugaison, cas d'accord, formules…), vérifie dans le texte officiel. **Les textes officiels sont déjà extraits** dans `/Users/raphael/DEV/EducationPlan/pdfs/txt/*.txt` : utilise `grep -n -i` puis une lecture ciblée ; n'extrais pas les PDF toi-même et ne lis pas un texte entier. En cas de doute non levé, n'écris pas de restriction.
- **Économise les tokens** : ne relis pas les 5 fiches pilotes en entier (une seule suffit comme modèle), ne relis pas les fichiers déjà lus, et lance `pnpm content:check --fiche <id>` une fois par fiche, pas plus.
- **Toute fiche de maths a un bloc `methode`** (3 à 6 étapes), y compris les fiches « Automatismes ».
- **Chaque automatisme officiel cité dans un item rattaché doit apparaître tel quel** (même événement, mêmes nombres) dans un exemple ou une question.
- **Un item qui dit « ces propriétés » ou « dans ces cas » renvoie à tout ce qui précède** dans le texte officiel : ne le rattache que si la fiche couvre l'ensemble.
- **Listes fermées complètes** (pronoms COD : le, la, l', les, me, m', te, t', nous, vous ; conjonctions de coordination…) ou explicitement « par exemple ».

## Qualité et contrôle

- Chaque fiche : `meta.statut: genere`, `meta.generePar: "claude-code/redacteur-fiche@v1"`, `meta.relecture: null`, `meta.majLe: 2026-11-28`.
- Après chaque fiche : `pnpm content:check --fiche <id>` jusqu'à 0 erreur.
- À la fin du lot : `pnpm content:coverage --programme <p> --matiere <m> --niveau <n>` → tous les items de tes domaines doivent être couverts.
- Ne commite rien (l'orchestrateur commite).

## Rapport final (court)

- Nombre de fiches créées, liste des ids.
- Items de ton périmètre encore non couverts (devrait être 0) et pourquoi.
- Doutes (rattachements discutables, faits à vérifier).
