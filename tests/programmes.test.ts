import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import {
  anneeScolaire,
  anneesDisponibles,
  fichesPourItem,
  itemsSansFiche,
  programmeEnVigueur,
} from '../src/lib/programmes';
import { buildItemId, buildFicheId, parseFicheId, parseItemId, slugify } from '../src/lib/ids';
import { ficheSchema, programmeMetaSchema, referentielSchema, type Niveau } from '../src/schemas';
import { readFixture } from './helpers';

const programmes = readdirSync('content/referentiels').map((d) =>
  programmeMetaSchema.parse(parse(readFileSync(`content/referentiels/${d}/meta.yaml`, 'utf8'))),
);

const TABLE: Array<[string, Record<Niveau, string | null>]> = [
  ['2026-2027', { '6e': 'college-c3-2025', '5e': 'college-c4-2026', '4e': 'college-c4-2020', '3e': 'college-c4-2020' }],
  ['2027-2028', { '6e': 'college-c3-2025', '5e': 'college-c4-2026', '4e': 'college-c4-2026', '3e': 'college-c4-2020' }],
  ['2028-2029', { '6e': 'college-c3-2025', '5e': 'college-c4-2026', '4e': 'college-c4-2026', '3e': 'college-c4-2026' }],
];

describe('programmeEnVigueur : table de transition', () => {
  for (const [annee, attendu] of TABLE) {
    for (const matiere of ['maths', 'francais']) {
      it.each(Object.entries(attendu))(`${annee} ${matiere} %s -> %s`, (niveau, id) => {
        const p = programmeEnVigueur(niveau as Niveau, matiere, annee as `${number}-${number}`, programmes);
        expect(p?.id ?? null).toBe(id);
      });
    }
  }

  it('renvoie null pour une matière non couverte ou une année sans programme', () => {
    expect(programmeEnVigueur('6e', 'physique-chimie', '2026-2027', programmes)).toBeNull();
    expect(programmeEnVigueur('6e', 'maths', '2024-2025', programmes)).toBeNull();
  });
});

describe('anneeScolaire : bascule du 31/08 au 01/09', () => {
  it('31 août -> année en cours, 1er septembre -> nouvelle année', () => {
    expect(anneeScolaire(new Date('2026-08-31T12:00:00+02:00'))).toBe('2025-2026');
    expect(anneeScolaire(new Date('2026-09-01T12:00:00+02:00'))).toBe('2026-2027');
  });
  it('tient compte de l’heure de Paris', () => {
    expect(anneeScolaire(new Date('2026-08-31T23:30:00Z'))).toBe('2026-2027'); // 01:30 le 1er sept. à Paris
    expect(anneeScolaire(new Date('2026-08-31T21:30:00Z'))).toBe('2025-2026'); // 23:30 le 31 août à Paris
  });
  it('janvier appartient à l’année commencée en septembre précédent', () => {
    expect(anneeScolaire(new Date('2027-01-15T12:00:00Z'))).toBe('2026-2027');
  });
});

describe('anneesDisponibles', () => {
  it('borne à [courante-1, courante+2] et exige une application', () => {
    expect(anneesDisponibles(programmes, new Date('2026-11-28T12:00:00Z'))).toEqual([
      '2025-2026',
      '2026-2027',
      '2027-2028',
      '2028-2029',
    ]);
  });
});

describe('fichesPourItem / itemsSansFiche', () => {
  const ref = referentielSchema.parse(readFixture('content/referentiels/test-c0-2000/maths.yaml'));
  const fiches = ['fractions-sens', 'fractions-addition'].map((s) =>
    ficheSchema.parse(readFixture(`content/fiches/maths/${s}.yaml`)),
  );
  it('trouve les fiches rattachées', () => {
    const id = buildItemId({ programme: 'test-c0-2000', matiere: 'maths', niveau: '6e', domaine: 'nombres-calcul', item: 'fractions-sens' });
    expect(fichesPourItem(id, fiches).map((f) => f.id)).toEqual(['maths/fractions-sens']);
  });
  it('liste les items sans fiche', () => {
    const sans = itemsSansFiche('test-c0-2000', 'maths', '6e', [ref], fiches);
    expect(sans.map((i) => i.id)).toEqual(['perimetre-rectangle', 'symetrie-axiale']);
    expect(sans[0]!.itemId).toBe('test-c0-2000.maths.6e.geometrie.perimetre-rectangle');
    expect(itemsSansFiche('test-c0-2000', 'maths', '5e', [ref], fiches)).toEqual([]);
  });
});

describe('ids', () => {
  it('aller-retour item / fiche', () => {
    const id = 'college-c4-2026.maths.5e.nombres-calcul.fractions-addition';
    expect(buildItemId(parseItemId(id))).toBe(id);
    expect(parseFicheId(buildFicheId('maths', 'fractions-addition'))).toEqual({ matiere: 'maths', slug: 'fractions-addition' });
    expect(() => parseItemId('nope')).toThrow();
  });
  it('slugify', () => {
    expect(slugify('Théorème de Pythagore !')).toBe('theoreme-de-pythagore');
  });
});
