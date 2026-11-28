import { describe, expect, it } from 'vitest';
import { detecterCycles, prerequis, prerequisManquants, suites, voirAussi } from '../src/lib/graphe';
import type { FicheId } from '../src/schemas/common';

const f = (id: string, prerequisIds: string[] = [], voir: string[] = []) => ({
  id: id as FicheId,
  titre: `Titre ${id}`,
  matiere: 'maths',
  dureeLecture: 3,
  prerequis: prerequisIds as FicheId[],
  voirAussi: voir as FicheId[],
});

describe('graphe des fiches', () => {
  const fiches = [f('maths/a'), f('maths/b', ['maths/a']), f('maths/c', ['maths/a', 'maths/b', 'maths/zz'], ['maths/a'])];

  it('prérequis directs existants, dans l’ordre', () => {
    expect(prerequis('maths/c', fiches).map((x) => x.id)).toEqual(['maths/a', 'maths/b']);
    expect(prerequis('maths/a', fiches)).toEqual([]);
    expect(prerequis('maths/inconnue', fiches)).toEqual([]);
  });

  it('prérequis manquants', () => {
    expect(prerequisManquants('maths/c', fiches)).toEqual(['maths/zz']);
  });

  it('suites = fiches dont je suis prérequis', () => {
    expect(suites('maths/a', fiches).map((x) => x.id)).toEqual(['maths/b', 'maths/c']);
    expect(suites('maths/c', fiches)).toEqual([]);
  });

  it('voir aussi', () => {
    expect(voirAussi('maths/c', fiches).map((x) => x.id)).toEqual(['maths/a']);
  });

  it('aucun cycle dans un graphe sain', () => {
    expect(detecterCycles(fiches)).toEqual([]);
  });

  it('détecte un cycle de 3 et un auto-prérequis', () => {
    const cyc = [f('maths/x', ['maths/z']), f('maths/y', ['maths/x']), f('maths/z', ['maths/y']), f('maths/s', ['maths/s'])];
    const cycles = detecterCycles(cyc);
    expect(cycles).toHaveLength(2);
    expect(cycles).toContainEqual(['maths/x', 'maths/z', 'maths/y', 'maths/x']);
    expect(cycles).toContainEqual(['maths/s', 'maths/s']);
  });
});
