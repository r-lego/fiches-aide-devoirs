import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { anneePourProgramme, anneesAGenerer, fichesParDomaine, tronquer, itemsDeFiche, niveauxDeFiche, programmeDeFiche, resoudreNiveauMatiere } from '../src/lib/referentiel';
import { ficheSchema, programmeMetaSchema, referentielSchema } from '../src/schemas';
import { readFixture } from './helpers';

const NOW = new Date('2026-11-28T12:00:00Z');
const reelsProgrammes = readdirSync('content/referentiels').map((d) =>
  programmeMetaSchema.parse(parse(readFileSync(`content/referentiels/${d}/meta.yaml`, 'utf8'))),
);
const fixtureProg = programmeMetaSchema.parse(readFixture('content/referentiels/test-c0-2000/meta.yaml'));
const refFixture = referentielSchema.parse(readFixture('content/referentiels/test-c0-2000/maths.yaml'));
const fiches = [
  ficheSchema.parse(readFixture('content/fiches/maths/fractions-sens.yaml')),
  ficheSchema.parse(readFixture('content/fiches/maths/fractions-addition.yaml')),
];

describe('resoudreNiveauMatiere', () => {
  it('programme fixture en 2000-2001 : domaines, items, fiches rattachées', () => {
    const v = resoudreNiveauMatiere({
      niveau: '6e',
      matiere: 'maths',
      annee: '2000-2001',
      programmes: [fixtureProg],
      referentiels: [refFixture],
      fiches,
    });
    expect(v.programme?.id).toBe('test-c0-2000');
    expect(v.domaines?.map((d) => d.id)).toEqual(['nombres-calcul', 'geometrie']);
    const nombres = v.domaines![0]!;
    expect(nombres.items.map((i) => i.fiches.map((f) => f.id))).toEqual([['maths/fractions-sens'], ['maths/fractions-addition']]);
    expect(v.domaines![1]!.items.every((i) => i.fiches.length === 0)).toBe(true);
  });

  it('programme connu sans référentiel : domaines = null', () => {
    const v = resoudreNiveauMatiere({
      niveau: '5e',
      matiere: 'maths',
      annee: '2026-2027',
      programmes: reelsProgrammes,
      referentiels: [],
      fiches: [],
    });
    expect(v.programme?.id).toBe('college-c4-2026');
    expect(v.domaines).toBeNull();
  });

  it('aucun programme : programme = null', () => {
    const v = resoudreNiveauMatiere({
      niveau: '5e',
      matiere: 'maths',
      annee: '2000-2001',
      programmes: reelsProgrammes,
      referentiels: [],
      fiches: [],
    });
    expect(v.programme).toBeNull();
  });
});

describe('anneesAGenerer', () => {
  it('programmes réels : identique à la fenêtre disponible', () => {
    expect(anneesAGenerer(reelsProgrammes, NOW)).toEqual(['2025-2026', '2026-2027', '2027-2028', '2028-2029']);
  });
  it('programme orphelin (fixture) : son année est ajoutée', () => {
    expect(anneesAGenerer([...reelsProgrammes, fixtureProg], NOW)).toContain('2000-2001');
  });
});

describe('fiche -> niveaux, items, programme', () => {
  it('résout depuis les rattachements', () => {
    const fiche = fiches[1]!;
    expect(niveauxDeFiche(fiche)).toEqual(['6e']);
    expect(itemsDeFiche(fiche, [refFixture]).map((i) => i.id)).toEqual(['fractions-addition']);
    expect(programmeDeFiche(fiche, [fixtureProg])?.id).toBe('test-c0-2000');
    expect(programmeDeFiche(fiche, [])).toBeNull();
  });
});

describe('anneePourProgramme', () => {
  const tous = [...reelsProgrammes, fixtureProg];
  it('année courante si le programme y est en vigueur', () => {
    expect(anneePourProgramme('5e', 'maths', 'college-c4-2026', tous, NOW)).toBe('2026-2027');
  });
  it('sinon première année générée où il l’est (fixture)', () => {
    expect(anneePourProgramme('6e', 'maths', 'test-c0-2000', tous, NOW)).toBe('2000-2001');
  });
  it('introuvable : null', () => {
    expect(anneePourProgramme('6e', 'maths', 'college-c4-2026', reelsProgrammes, NOW)).toBeNull();
  });
});

describe('fichesParDomaine / tronquer', () => {
  it('dédoublonne les fiches, garde l’ordre et compte les notions sans fiche', () => {
    const v = resoudreNiveauMatiere({
      niveau: '6e',
      matiere: 'maths',
      annee: '2000-2001',
      programmes: [fixtureProg],
      referentiels: [refFixture],
      fiches,
    });
    const g = fichesParDomaine(v.domaines!);
    expect(g[0]!.fiches.map((f) => f.id)).toEqual(['maths/fractions-sens', 'maths/fractions-addition']);
    expect(g[0]!.nbSansFiche).toBe(0);
    expect(g[1]!.fiches).toEqual([]);
    expect(g[1]!.nbSansFiche).toBe(v.domaines![1]!.items.length);
    const d0 = v.domaines![0]!;
    const doublon = { ...d0, items: d0.items.map((i) => ({ ...i, fiches: [fiches[0]!] })) };
    expect(fichesParDomaine([doublon])[0]!.fiches).toHaveLength(1);
  });

  it('tronque proprement', () => {
    expect(tronquer('court', 20)).toBe('court');
    expect(tronquer('Nombres, calcul et résolution de problèmes', 20)).toBe('Nombres, calcul et…');
  });
});
