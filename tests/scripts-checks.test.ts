import { describe, expect, it } from 'vitest';
import { checkContent, findCycles, issuesForFiche } from '../scripts/lib/checks';
import { validate, type ContentData, type Issue } from '../scripts/lib/load';
import { computeCouverture, sample } from '../scripts/couverture';
import { diffItems, similarite, type ItemLite } from '../scripts/diff-referentiels';
import { ficheSchema, matieresSchema, programmeMetaSchema, referentielSchema } from '../src/schemas';
import { readFixture } from './helpers';

const matieres = matieresSchema.parse([
  { id: 'maths', nom: 'Mathématiques', couleur: '#1f5fbf', icone: 'compas', ordre: 1, active: true },
]);

function fixtureData(): ContentData {
  return {
    matieres,
    programmes: [
      {
        file: 'tests/fixtures/content/referentiels/test-c0-2000/meta.yaml',
        dir: 'test-c0-2000',
        data: programmeMetaSchema.parse(readFixture('content/referentiels/test-c0-2000/meta.yaml')),
      },
    ],
    referentiels: [
      {
        file: 'tests/fixtures/content/referentiels/test-c0-2000/maths.yaml',
        dir: 'test-c0-2000',
        name: 'maths',
        data: referentielSchema.parse(readFixture('content/referentiels/test-c0-2000/maths.yaml')),
      },
    ],
    fiches: ['fractions-addition', 'fractions-sens'].map((slug) => ({
      file: `tests/fixtures/content/fiches/maths/${slug}.yaml`,
      location: { matiere: 'maths', slug },
      data: ficheSchema.parse(readFixture(`content/fiches/maths/${slug}.yaml`)),
    })),
    fichiersFicheInvalides: [],
    issues: [],
  };
}
const errors = (issues: Issue[]) => issues.filter((i) => i.severity === 'error');

describe('findCycles', () => {
  it('ne trouve rien dans un graphe acyclique', () => {
    expect(findCycles(new Map([['a', ['b']], ['b', ['c']], ['c', []]]))).toEqual([]);
  });
  it('trouve un cycle et un auto-prérequis, ignore les nœuds absents', () => {
    expect(findCycles(new Map([['a', ['b']], ['b', ['c', 'zzz']], ['c', ['a']]]))).toEqual([['a', 'b', 'c', 'a']]);
    expect(findCycles(new Map([['a', ['a']]]))).toEqual([['a', 'a']]);
  });
});

describe('checkContent', () => {
  it('accepte les fixtures valides (avertissements seulement)', () => {
    const issues = checkContent(fixtureData());
    expect(errors(issues)).toEqual([]);
    expect(issues.some((i) => i.message.includes('maths/fractions-egalite'))).toBe(true);
  });
  it('signale un rattachement inexistant', () => {
    const d = fixtureData();
    d.fiches[0]!.data.rattachements = ['test-c0-2000.maths.6e.nombres-calcul.nexiste-pas'];
    const e = errors(checkContent(d));
    expect(e).toHaveLength(1);
    expect(e[0]).toMatchObject({ path: 'rattachements.0' });
    expect(e[0]!.message).toContain('inexistant');
  });
  it('signale un cycle de prérequis', () => {
    const d = fixtureData();
    d.fiches[1]!.data.prerequis = ['maths/fractions-addition']; // sens <-> addition
    const e = errors(checkContent(d));
    expect(e.some((i) => i.message.includes('cycle de prérequis'))).toBe(true);
  });
  it('signale un id qui ne correspond pas au fichier et un item dans deux domaines', () => {
    const d = fixtureData();
    d.fiches[0]!.location = { matiere: 'maths', slug: 'autre' };
    d.referentiels[0]!.data.niveaux[0]!.domaines[1]!.items[0]!.id = 'fractions-sens';
    const msgs = errors(checkContent(d)).map((i) => i.message);
    expect(msgs.some((m) => m.includes('chemin du fichier'))).toBe(true);
    expect(msgs.some((m) => m.includes('deux domaines'))).toBe(true);
  });
  it('signale un chevauchement d’applications entre programmes', () => {
    const d = fixtureData();
    const autre = structuredClone(d.programmes[0]!);
    autre.dir = autre.data.id = 'test-c0-2001';
    autre.file = 'x/meta.yaml';
    autre.data.applications = [{ niveau: '6e', debut: '2001-01-01' }];
    d.programmes.push(autre);
    expect(errors(checkContent(d)).some((i) => i.message.includes('chevauchement'))).toBe(true);
  });
  it('restreint le rapport à une fiche', () => {
    const d = fixtureData();
    const all = checkContent(d);
    const scoped = issuesForFiche(d, all, 'maths/fractions-sens')!;
    // la fiche, ses références (voirAussi -> fractions-addition) et son référentiel ; pas d'autre fichier
    expect(scoped.length).toBeGreaterThan(0);
    expect(scoped.every((i) => /fractions-(sens|addition)|maths\.yaml|meta/.test(i.file))).toBe(true);
    d.fiches[1]!.data.voirAussi = [];
    expect(issuesForFiche(d, checkContent(d), 'maths/fractions-sens')!.every((i) => !i.file.includes('addition'))).toBe(true);
    expect(issuesForFiche(d, all, 'maths/inconnue')).toBeNull();
  });
});

describe('validation de schéma localisée', () => {
  it('une fixture invalide donne fichier + chemin du champ', () => {
    const issues: Issue[] = [];
    validate(ficheSchema, readFixture('invalid/fiche-sans-rattachement.yaml'), 'f.yaml', issues);
    expect(issues.some((i) => i.file === 'f.yaml' && i.path === 'rattachements')).toBe(true);
  });
});

describe('couverture', () => {
  it('compte les items couverts', () => {
    const cov = computeCouverture(fixtureData());
    const items = cov.programmes[0]!.domaines.flatMap((d) => d.items);
    expect(cov.programmes[0]).toMatchObject({ programme: 'test-c0-2000', matiere: 'maths', niveau: '6e' });
    expect(items.filter((i) => i.couvert).map((i) => i.fiches[0])).toEqual(['maths/fractions-sens', 'maths/fractions-addition']);
    expect(computeCouverture(fixtureData(), { niveau: '3e' }).programmes).toEqual([]);
  });
  it('échantillonne sans doublon', () => {
    const s = sample([1, 2, 3, 4], 3);
    expect(new Set(s).size).toBe(3);
    expect(sample([1], 5)).toEqual([1]);
  });
});

describe('diff de référentiels', () => {
  const it_ = (id: string, niveau: string, intitule: string): ItemLite => ({
    itemId: `p.maths.${niveau}.d.${id}`,
    id,
    matiere: 'maths',
    niveau,
    domaine: 'd',
    intitule,
  });
  it('apparie par id puis par similarité, et classe les écarts', () => {
    const anciens = [
      it_('a', '4e', 'Additionner des fractions'),
      it_('b', '4e', 'Calculer le périmètre d’un rectangle'),
      it_('c', '4e', 'Théorème de Thalès'),
      it_('d', '4e', 'Notion supprimée sans équivalent'),
    ];
    const nouveaux = [
      it_('a', '5e', 'Additionner des fractions'), // niveau changé
      it_('b2', '4e', 'Calculer le périmètre d’un rectangle'), // id changé, même intitulé
      it_('c', '4e', 'Théorème de Thalès et sa réciproque'), // intitulé modifié
      it_('z', '4e', 'Probabilités'),
    ];
    const r = diffItems(anciens, nouveaux);
    expect(r.changesDeNiveau.map((p) => p.ancien.id)).toEqual(['a']);
    expect(r.intituleModifie.map((p) => p.ancien.id)).toEqual(['c']);
    expect(r.inchanges.map((p) => [p.ancien.id, p.nouveau.id, p.par])).toEqual([['b', 'b2', 'similarite']]);
    expect(r.supprimes.map((i) => i.id)).toEqual(['d']);
    expect(r.ajoutes.map((i) => i.id)).toEqual(['z']);
  });
  it('similarité : 1 pour identique, faible pour des textes éloignés', () => {
    expect(similarite('Les fractions', 'les  fractions')).toBe(1);
    expect(similarite('Les fractions', 'Les verbes irréguliers')).toBeLessThan(0.4);
  });
});
