/**
 * `pnpm content:check [--fiche <id>] [--fixtures]`
 * Valide tout le contenu (schémas + vérifications inter-fichiers + contrôles déterministes).
 * Code de sortie 1 s'il y a des erreurs (les avertissements n'en provoquent pas), 2 si les arguments sont invalides.
 */
import { parseArgs } from 'node:util';
import { checkContent, issuesForFiche } from './lib/checks';
import { formatIssues, loadContent, wantsFixtures } from './lib/load';
import { loadTermes } from './controles/francais-terminologie';

const { values } = parseArgs({
  options: { fiche: { type: 'string' }, fixtures: { type: 'boolean', default: false } },
  allowPositionals: false,
});

const data = loadContent({ fixtures: wantsFixtures(values.fixtures) });
const all = [...data.issues, ...checkContent(data, { termes: loadTermes() })];

let issues = all;
if (values.fiche) {
  const scoped = issuesForFiche(data, all, values.fiche);
  if (!scoped) {
    console.error(`Fiche introuvable : ${values.fiche}`);
    process.exit(2);
  }
  issues = scoped;
}

const errors = issues.filter((i) => i.severity === 'error').length;
const warnings = issues.length - errors;

if (issues.length > 0) console.log(formatIssues(issues));
const scope = values.fiche ? `fiche ${values.fiche}` : `${data.fiches.length} fiche(s), ${data.referentiels.length} référentiel(s), ${data.programmes.length} programme(s)`;
console.log(`content:check (${scope}) : ${errors} erreur(s), ${warnings} avertissement(s)`);
process.exit(errors > 0 ? 1 : 0);
