import { describe, expect, it } from 'vitest';
import { compareExemple, evalExpression, ratToString, checkMathsCalculs } from '../scripts/controles/maths-calculs';
import { checkTerminologie, parseTermes } from '../scripts/controles/francais-terminologie';
import { ficheSchema } from '../src/schemas';
import { readFixture } from './helpers';

const ev = (s: string) => {
  const r = evalExpression(s);
  return r && ratToString(r);
};

describe('maths-calculs : évaluation', () => {
  it('calcule en rationnels exacts', () => {
    expect(ev('\\frac{1}{4} + \\frac{2}{4}')).toBe('3/4');
    expect(ev('\\dfrac{2}{3} \\times \\dfrac{3}{4}')).toBe('1/2');
    expect(ev('2 + 3 \\times 4')).toBe('14');
    expect(ev('(2 + 3) \\times 4')).toBe('20');
    expect(ev('0,1 + 0,2')).toBe('3/10');
    expect(ev('2^3 - 1')).toBe('7');
    expect(ev('-2^2')).toBe('-4');
    expect(ev('6 \\div 4')).toBe('3/2');
    expect(ev('1{,}5 \\times 2')).toBe('3');
  });
  it('renvoie null sur ce qui n’est pas analysable', () => {
    for (const s of ['x + 1', 'Calculer 3 + 4', '2(3+4)', '\\sqrt{4}', '1 / 0', '2^10', '']) expect(ev(s)).toBeNull();
  });
});

describe('maths-calculs : comparaison énoncé / solution', () => {
  it('accepte une solution correcte, même non simplifiée ou avec « = »', () => {
    expect(compareExemple('$\\frac{1}{4} + \\frac{2}{4}$', '$\\frac{3}{4}$')).toBeNull();
    expect(compareExemple('$\\frac{1}{4} + \\frac{2}{4} = ?$', '$\\frac{1}{4} + \\frac{2}{4} = \\frac{6}{8}$')).toBeNull();
    expect(compareExemple('$3 + 4 =$', '$7$')).toBeNull();
    expect(compareExemple('$3 \\div 4$', '$0,75$')).toBeNull();
  });
  it('signale une divergence', () => {
    const msg = compareExemple('$\\frac{1}{4} + \\frac{2}{4}$', '$\\frac{3}{8}$');
    expect(msg).toContain('3/4');
    expect(msg).toContain('3/8');
    // une étape intermédiaire fausse dans une chaîne d'égalités est aussi détectée
    expect(compareExemple('$2 \\times (3 + 4)$', '$2 \\times 3 + 4 = 14$')).toContain('10');
  });
  it('ignore silencieusement le non analysable', () => {
    expect(compareExemple('Calculer $3 + 4$', '$8$')).toBeNull();
    expect(compareExemple('$3 + 4$', 'Environ $8$')).toBeNull();
    expect(compareExemple('$2x = 8$', '$x = 5$')).toBeNull();
    expect(compareExemple('$3 + 4 = 8$', '$7$')).toBeNull(); // énoncé qui affirme une égalité : non traité
  });
  it('checkMathsCalculs ne contrôle que les fiches de maths, par exemple', () => {
    const fiche = ficheSchema.parse(readFixture('content/fiches/maths/fractions-addition.yaml'));
    expect(checkMathsCalculs(fiche, 'f.yaml')).toEqual([]);
    const faux = structuredClone(fiche);
    faux.exemples[1]!.solution = '$\\frac{5}{14}$';
    const issues = checkMathsCalculs(faux, 'f.yaml');
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ severity: 'error', path: 'exemples.1.solution' });
    expect(checkMathsCalculs({ ...faux, matiere: 'francais' }, 'f.yaml')).toEqual([]);
  });
});

describe('francais-terminologie', () => {
  const md = `# Terminologie
- complément d'objet → COD / COI
- « adjectif qualificatif » → adjectif
Texte libre sans flèche.
- nom commun -> nom
`;
  const termes = parseTermes(md);
  const francais = () => {
    const f = ficheSchema.parse(readFixture('content/fiches/maths/fractions-addition.yaml'));
    return { ...structuredClone(f), id: 'francais/x' as const, matiere: 'francais' };
  };

  it('lit les lignes « à éviter → officiel »', () => {
    expect(termes).toEqual([
      { aEviter: "complément d'objet", officiel: 'COD / COI' },
      { aEviter: 'adjectif qualificatif', officiel: 'adjectif' },
      { aEviter: 'nom commun', officiel: 'nom' },
    ]);
    expect(parseTermes('rien')).toEqual([]);
  });
  it('signale les termes à éviter (mots entiers, insensible à la casse)', () => {
    const f = francais();
    f.comprendre = "Un Adjectif Qualificatif accompagne le nom. Un adjectif qualificatifs n'existe pas.";
    f.enBref = 'Rien à signaler.';
    const issues = checkTerminologie(f, 'f.yaml', termes);
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ severity: 'warning', path: 'comprendre' });
    expect(issues[0]!.message).toContain('adjectif');
  });
  it('ne fait rien sans liste ou hors français', () => {
    const f = francais();
    f.comprendre = 'adjectif qualificatif';
    expect(checkTerminologie(f, 'f.yaml', [])).toEqual([]);
    expect(checkTerminologie({ ...f, matiere: 'maths' }, 'f.yaml', termes)).toEqual([]);
  });
});
