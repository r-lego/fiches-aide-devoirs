import { describe, expect, it } from 'vitest';
import type { Fiche } from '../src/schemas/fiche';
import { estPrete, fichesPubliees } from '../src/lib/publication';

const fiche = (meta: Partial<Fiche['meta']>): Fiche =>
  ({ id: 'maths/x', meta: { statut: 'genere', relecture: null, ...meta } }) as unknown as Fiche;

describe('publication', () => {
  it('publie une fiche relue ok ou revue par un humain', () => {
    expect(estPrete(fiche({ relecture: { verdict: 'ok', remarques: [] } }))).toBe(true);
    expect(estPrete(fiche({ statut: 'revu' }))).toBe(true);
  });

  it('masque les fiches non relues ou à revoir', () => {
    expect(estPrete(fiche({}))).toBe(false);
    expect(estPrete(fiche({ statut: 'a-revoir', relecture: { verdict: 'a-revoir', remarques: [] } }))).toBe(false);
  });

  it('toutPublier affiche tout', () => {
    expect(fichesPubliees([fiche({})], true)).toHaveLength(1);
    expect(fichesPubliees([fiche({})])).toHaveLength(0);
  });
});
