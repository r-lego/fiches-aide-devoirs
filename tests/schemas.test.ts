import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { ficheSchema, matieresSchema, programmeMetaSchema, referentielSchema } from '../src/schemas';
import { readFixture } from './helpers';

describe('fixtures valides', () => {
  it('matieres.yaml (contenu réel)', () => {
    const data = parse(readFileSync('content/matieres.yaml', 'utf8'));
    expect(matieresSchema.safeParse(data).success).toBe(true);
  });

  it('meta.yaml fictif, avec dates YAML normalisées en chaînes', () => {
    const r = programmeMetaSchema.safeParse(readFixture('content/referentiels/test-c0-2000/meta.yaml'));
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.applications[0]).toMatchObject({ debut: '2000-09-01', fin: '2001-08-31' });
  });

  it('référentiel fictif', () => {
    const r = referentielSchema.safeParse(readFixture('content/referentiels/test-c0-2000/maths.yaml'));
    expect(r.success).toBe(true);
  });

  it.each(['fractions-sens', 'fractions-addition'])('fiche %s', (slug) => {
    const r = ficheSchema.safeParse(readFixture(`content/fiches/maths/${slug}.yaml`));
    expect(r.error?.issues).toBeUndefined();
  });

  it('les vrais meta.yaml sont valides', () => {
    for (const d of readdirSync('content/referentiels')) {
      const r = programmeMetaSchema.safeParse(parse(readFileSync(`content/referentiels/${d}/meta.yaml`, 'utf8')));
      expect(r.error?.issues, d).toBeUndefined();
      if (r.success) expect(r.data.id).toBe(d);
    }
  });
});

describe('fixtures invalides', () => {
  it.each([
    'fiche-sans-rattachement',
    'fiche-id-invalide',
    'fiche-un-seul-exemple',
    'fiche-statut-inconnu',
    'fiche-champ-inconnu',
    'fiche-matiere-incoherente',
  ])('%s est refusée', (name) => {
    expect(ficheSchema.safeParse(readFixture(`invalid/${name}.yaml`)).success).toBe(false);
  });

  it('référentiel avec item en double', () => {
    const r = referentielSchema.safeParse(readFixture('invalid/referentiel-item-en-double.yaml'));
    expect(r.success).toBe(false);
  });

  it('meta dont fin précède debut', () => {
    expect(programmeMetaSchema.safeParse(readFixture('invalid/meta-fin-avant-debut.yaml')).success).toBe(false);
  });
});
