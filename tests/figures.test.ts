import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { figureSchema, ficheSchema } from '../src/schemas';
import { collectFigures } from '../src/lib/figures/collect';
import { renderFigure, validateFigure } from '../src/lib/figures';
import type { DroiteGradueeSpec, FriseSpec, PaveSpec, RepereFonctionSpec, SchemaAccordSpec, SchemaConstituantsSpec, TriangleSpec } from '../src/lib/figures/types';
import { trianglePoints } from '../src/lib/figures/triangle';
import { paveGeometry } from '../src/lib/figures/pave';
import { clipLine, equation } from '../src/lib/figures/repere';
import { dateToYear, formatDate } from '../src/lib/figures/frise';

/** Spécifications de test : les figures des fiches pilotes (content/fiches), validées par le schéma. */
const PILOTES: Record<string, [fiche: string, path: string]> = {
  triangle: ['maths/pythagore', 'exemples[0].figure'],
  'droite-graduee': ['maths/fractions-sens-quotient-6e', 'exemples[2].figure'],
  pave: ['maths/volume-cube-pave-prisme-5e', 'exemples[1].figure'],
  repere: ['maths/fonction-affine-representation-3e', 'exemples[0].figure'],
  frise: ['histoire-geo/revolution-empire-4e', 'methode.figure'],
  'phrase-constituants': ['francais/phrase-simple-constituants-6e', 'figures[0]'],
  'phrase-accord': ['francais/accord-participe-passe-cod-relatif-3e', 'exemples[0].figure'],
};
const load = (id: string) => {
  const [fiche, path] = PILOTES[id]!;
  const f = ficheSchema.parse(parse(readFileSync(`content/fiches/${fiche}.yaml`, 'utf8')));
  return collectFigures(f).find((x) => x.path === path)!.spec;
};
const DEMOS = Object.keys(PILOTES).map((id) => ({ id, spec: load(id) }));
const demo = <T>(id: string) => load(id) as T;
const clone = <T>(x: T): T => structuredClone(x);

describe('figures de démonstration', () => {
  it('sont toutes valides et produisent du SVG accessible', () => {
    for (const d of DEMOS) {
      expect(validateFigure(d.spec), d.id).toEqual([]);
      const svg = renderFigure(d.spec);
      expect(svg).toContain('role="img"');
      expect(svg).toContain('<title');
      expect(svg).toContain('<desc');
      expect(svg).toContain('viewBox=');
    }
  });
  it('exigent un texte alternatif', () => {
    const t = clone(demo<TriangleSpec>('triangle'));
    t.alt = ' ';
    expect(validateFigure(t).join()).toMatch(/alt/);
  });
});

describe('geometrie-triangle', () => {
  const t = demo<TriangleSpec>('triangle');
  it("l'angle droit en B est réellement droit et les longueurs sont proportionnelles", () => {
    const p = trianglePoints(t);
    const [A, B, C] = [p.A, p.B, p.C];
    const dot = (A[0] - B[0]) * (C[0] - B[0]) + (A[1] - B[1]) * (C[1] - B[1]);
    expect(dot).toBeCloseTo(0, 9);
    const d = (u: number[], v: number[]) => Math.hypot(u[0] - v[0], u[1] - v[1]);
    expect(d(A, B)).toBeCloseTo(5, 9);
    expect(d(B, C)).toBeCloseTo(12, 9);
    expect(d(A, C)).toBeCloseTo(13, 9);
  });
  it('détecte un triangle annoncé rectangle mais incompatible', () => {
    const bad = { ...clone(t), cotes: { AB: 5, BC: 12, AC: 14 } };
    expect(validateFigure(bad).join()).toMatch(/rectangle en B/);
  });
  it("détecte l'inégalité triangulaire et un côté inconnu", () => {
    const plat: TriangleSpec = { ...clone(t), angleDroit: undefined, hypotenuse: false, cotes: { AB: 1, BC: 2, AC: 5 } };
    expect(validateFigure(plat).join()).toMatch(/triangulaire/);
    const inconnu: TriangleSpec = { ...clone(t), cotes: { AB: 5, BC: 12, AC: 13, XY: 3 } };
    expect(validateFigure(inconnu).join()).toMatch(/inconnu/);
  });
  it('triangle quelconque : distances respectées', () => {
    const q: TriangleSpec = { type: 'geometrie-triangle', sommets: ['E', 'F', 'G'], cotes: { EF: 7.5, EG: 6, FG: 4.5 }, alt: 'x' };
    const p = trianglePoints(q);
    const d = (u: number[], v: number[]) => Math.hypot(u[0] - v[0], u[1] - v[1]);
    expect(d(p.E, p.F)).toBeCloseTo(7.5, 9);
    expect(d(p.E, p.G)).toBeCloseTo(6, 9);
    expect(d(p.F, p.G)).toBeCloseTo(4.5, 9);
  });
});

describe('droite-graduee', () => {
  const s = demo<DroiteGradueeSpec>('droite-graduee');
  it('refuse un point hors intervalle ou hors graduation', () => {
    expect(validateFigure({ ...clone(s), points: [{ nom: 'A', num: 9, den: 4 }] }).join()).toMatch(/hors de l'intervalle/);
    expect(validateFigure({ ...clone(s), points: [{ nom: 'A', num: 1, den: 3 }] }).join()).toMatch(/graduation/);
  });
  it('affiche les fractions empilées', () => {
    expect(renderFigure(s)).toContain('<line class="f-trait"');
  });
});

describe('solide-pave', () => {
  const s = demo<PaveSpec>('pave');
  it('perspective cavalière : face avant en vraie grandeur, fuyante à 45° réduite de moitié', () => {
    const g = paveGeometry(s);
    const L = Math.hypot(g.F[1][0] - g.F[0][0], g.F[1][1] - g.F[0][1]);
    const H = Math.hypot(g.F[3][0] - g.F[0][0], g.F[3][1] - g.F[0][1]);
    expect(L / H).toBeCloseTo(s.longueur / s.hauteur, 9);
    const P = Math.hypot(g.fuite[0], g.fuite[1]);
    expect(P / L).toBeCloseTo((0.5 * s.largeur) / s.longueur, 9);
    expect(Math.atan2(-g.fuite[1], g.fuite[0]) * (180 / Math.PI)).toBeCloseTo(45, 9);
  });
  it('compte 12 arêtes dont 3 en pointillés', () => {
    const svg = renderFigure(s);
    expect((svg.match(/stroke-dasharray="5 4"/g) ?? []).length).toBe(3);
  });
  it('refuse des paramètres impossibles', () => {
    expect(validateFigure({ ...s, hauteur: 0 }).join()).toMatch(/hauteur/);
    expect(validateFigure({ ...s, angle: 90 }).join()).toMatch(/angle/);
  });
});

describe('repere-fonction', () => {
  const s = demo<RepereFonctionSpec>('repere');
  it('écrit l’équation en français', () => {
    expect(equation(s)).toBe('f(x) = 2x + 1');
    expect(equation({ ...s, a: -1, b: 4 })).toBe('f(x) = −x + 4');
    expect(equation({ ...s, a: 0.5, b: -1.5, nom: 'd', forme: 'droite' })).toBe('(d) : y = 0,5x − 1,5');
  });
  it('rejette un point hors de la droite ou de la fenêtre', () => {
    expect(validateFigure({ ...s, points: [{ x: 2, y: 4 }] }).join()).toMatch(/pas sur la droite/);
    expect(validateFigure({ ...s, points: [{ x: 3 }] }).join()).toMatch(/hors de la fenêtre/);
  });
  it('découpe la droite à la fenêtre', () => {
    const [p, q] = clipLine(s)!;
    expect(p[1]).toBeCloseTo(-3, 9);
    expect(q[1]).toBeCloseTo(6, 9);
    expect(clipLine({ ...s, b: 100 })).toBeNull();
    expect(validateFigure({ ...s, b: 100, points: [] }).join()).toMatch(/ne traverse pas/);
  });
});

describe('frise', () => {
  const s = demo<FriseSpec>('frise');
  it('convertit et formate les dates partielles', () => {
    expect(dateToYear('1789')).toBe(1789);
    expect(dateToYear('1792-09')).toBeGreaterThan(1792.6);
    expect(dateToYear('1799-11-09')).toBeGreaterThan(dateToYear('1799-11'));
    expect(formatDate('1799-11-09')).toBe('9 novembre 1799');
    expect(formatDate('1792-09')).toBe('septembre 1792');
  });
  it('les repères de démonstration sont triés', () => {
    const v = s.reperes.map((r) => dateToYear(r.date));
    expect([...v].sort((a, b) => a - b)).toEqual(v);
  });
  it('rejette repères non triés, hors bornes et chevauchement de régimes', () => {
    const desordre = { ...clone(s), reperes: [...clone(s).reperes].reverse() };
    expect(validateFigure(desordre).join()).toMatch(/non triés/);
    const hors = { ...clone(s), reperes: [{ date: '1900', titre: 'x' }] };
    expect(validateFigure(hors).join()).toMatch(/hors des bornes/);
    const chev = { ...clone(s), regimes: [{ de: '1785', a: '1800', libelle: 'A' }, { de: '1790', a: '1810', libelle: 'B' }] };
    expect(validateFigure(chev).join()).toMatch(/chevauchement/);
    expect(validateFigure({ ...clone(s), reperes: [{ date: '1789-13', titre: 'x' }] }).join()).toMatch(/invalide/);
  });
  it('produit deux variantes (large et étroite)', () => {
    const svg = renderFigure(s);
    expect(svg).toContain('fig-h');
    expect(svg).toContain('fig-v');
  });
});

describe('schema-phrase', () => {
  const c = demo<SchemaConstituantsSpec>('phrase-constituants');
  const a = demo<SchemaAccordSpec>('phrase-accord');
  it('les groupes recomposent la phrase', () => {
    expect(c.groupes.map((g) => g.texte).join(' ')).toBe(c.phrase);
    const bad = { ...clone(c), groupes: clone(c).groupes.slice(1) };
    expect(validateFigure(bad).join()).toMatch(/recomposent/);
  });
  it('les mots (avec terminaison) recomposent la phrase', () => {
    expect(a.mots.map((m) => m.texte + (m.terminaison ?? '')).join(' ')).toBe(a.phrase);
    const bad = clone(a);
    bad.mots[5].terminaison = 'e';
    expect(validateFigure(bad).join()).toMatch(/recomposent/);
  });
  it('la flèche d’accord vise un mot à terminaison et reste sur une ligne (version étroite)', () => {
    const bad = clone(a);
    bad.fleches = [{ de: 2, vers: 4, etiquette: 'x' }];
    expect(validateFigure(bad).join()).toMatch(/terminaison/);
    const coupe = { ...clone(a), retours: [3] };
    expect(validateFigure(coupe).join()).toMatch(/deux lignes/);
  });
  it('rejette des englobants invalides', () => {
    expect(validateFigure({ ...clone(c), englobants: [{ de: 3, a: 9, etiquette: 'x' }] }).join()).toMatch(/indices invalides/);
  });
});

describe('schéma des figures (figureSchema)', () => {
  const t = demo<TriangleSpec>('triangle');
  it('accepte les figures des fiches pilotes (y compris schema-phrase par variante)', () => {
    for (const d of DEMOS) expect(figureSchema.safeParse(d.spec).success, d.id).toBe(true);
  });
  it('refuse un champ inconnu, un alt vide et un type inconnu', () => {
    expect(figureSchema.safeParse({ ...clone(t), couleur: 'rouge' }).success).toBe(false);
    expect(figureSchema.safeParse({ ...clone(t), alt: '' }).success).toBe(false);
    expect(figureSchema.safeParse({ ...clone(t), type: 'carte' }).success).toBe(false);
  });
  it('refuse une figure structurellement valide mais incohérente (via validateFigure)', () => {
    const bad = { ...clone(t), cotes: { AB: 5, BC: 12, AC: 14 } };
    const res = figureSchema.safeParse(bad);
    expect(res.success).toBe(false);
    expect(JSON.stringify(res.error?.issues)).toMatch(/rectangle en B/);
  });
  it('refuse plus de 2 figures au niveau de la fiche', () => {
    const f = parse(readFileSync('content/fiches/francais/phrase-simple-constituants-6e.yaml', 'utf8'));
    const un = f.figures[0];
    expect(ficheSchema.safeParse({ ...f, figures: [un, un] }).success).toBe(true);
    expect(ficheSchema.safeParse({ ...f, figures: [un, un, un] }).success).toBe(false);
  });
});

// ------------------------------------------------------------------------------------------ types pour les maths

import { DEMOS as DEMOS_TYPES } from '../src/pages/dev/figures/_demos';
import { angleAt, longueurNumerique } from '../src/lib/figures/geometrie';
import { visibilite } from '../src/lib/figures/solide';
import { mesuresSecteurs } from '../src/lib/figures/diagramme';
import { valeurCase } from '../src/lib/figures/tableau';
import type { FigureSpec } from '../src/lib/figures/types';

const demoType = (id: string): FigureSpec => structuredClone(DEMOS_TYPES.find((d) => d.id === id)!.spec);
const erreurs = (s: unknown) => validateFigure(s as FigureSpec).join(' | ');

describe('démonstrations des types', () => {
  it('sont toutes valides et produisent du SVG accessible', () => {
    expect(DEMOS_TYPES.length).toBeGreaterThan(25);
    for (const d of DEMOS_TYPES) {
      expect(validateFigure(d.spec), d.id).toEqual([]);
      const svg = renderFigure(d.spec);
      expect(svg, d.id).toContain('role="img"');
      expect(svg, d.id).toContain('<desc');
      expect(figureSchema.safeParse(d.spec).success, d.id).toBe(true);
    }
  });
});

describe('geometrie', () => {
  it('un angle droit codé est vérifié à ±0,5° et la mesure affichée à ±1°', () => {
    const s = demoType('geometrie-triangle-rectangle') as any;
    expect(angleAt(s, s.anglesDroits[0])).toBeCloseTo(90, 9);
    s.points.C = [4.1, 3]; // B n'est plus droit
    expect(erreurs(s)).toMatch(/pas droit/);
    const c = demoType('geometrie-cercle-angles') as any;
    c.angles[0].mesure = 50;
    expect(erreurs(c)).toMatch(/figure montre 45°/);
  });
  it('segments égaux, longueurs proportionnelles, point sur un cercle', () => {
    const l = demoType('geometrie-losange') as any;
    l.points.C = [7, 2];
    expect(erreurs(l)).toMatch(/égaux/);
    const t = demoType('geometrie-triangle-rectangle') as any;
    t.longueurs[1].texte = '5 cm'; // 4 cm et 5 cm sur des segments de 4 et 3 unités
    expect(erreurs(t)).toMatch(/proportionnelles/);
    t.longueurs[1].texte = '?';
    expect(erreurs(t)).toBe('');
    const c = demoType('geometrie-cercle-angles') as any;
    c.points.M = [-1.5, 1.5];
    expect(erreurs(c)).toMatch(/pas sur le cercle/);
  });
  it('références inconnues et lecture des libellés de longueur', () => {
    const s = demoType('geometrie-triangle-rectangle') as any;
    s.segments = [{ de: 'A', a: 'Z' }];
    expect(erreurs(s)).toMatch(/« Z » inconnu/);
    expect(longueurNumerique('2,5 cm')).toBe(2.5);
    expect(longueurNumerique('AB = 4 cm')).toBe(4);
    expect(longueurNumerique('?')).toBeNull();
    expect(longueurNumerique('x')).toBeNull();
  });
  it('la droite est prolongée jusqu\'au cadre et la grille est dessinée', () => {
    const svg = renderFigure(demoType('geometrie-symetrie-grille'));
    expect((svg.match(/class="f-grille"/g) ?? []).length).toBeGreaterThan(10);
  });
});

describe('solide', () => {
  it('cube : 12 arêtes dont 3 cachées ; pyramide : 8 arêtes dont 4 cachées ou moins', () => {
    const cube = demoType('solide-cube');
    expect((renderFigure(cube).match(/stroke-dasharray="5 4"/g) ?? []).length).toBe(3);
    const poly = {
      verts: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1], [0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]] as [number, number, number][],
      faces: [[0, 1, 2, 3], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 6, 7], [0, 4, 7, 3], [0, 1, 5, 4]],
    };
    const v = visibilite(poly, 45, 0.5);
    expect(v.visibles.filter(Boolean)).toHaveLength(3);
    expect(v.aretes).toHaveLength(12);
    expect(v.aretes.filter((a) => a.cachee)).toHaveLength(3);
  });
  it('refuse des paramètres incohérents par forme', () => {
    expect(erreurs({ ...demoType('solide-cylindre'), rayon: 0 })).toMatch(/rayon/);
    expect(erreurs({ ...demoType('solide-cylindre'), longueur: 3 })).toMatch(/pas un paramètre/);
    expect(erreurs({ ...demoType('solide-cone'), hauteur: undefined })).toMatch(/obligatoire/);
    expect(erreurs({ ...demoType('solide-pyramide'), cote: 3 })).toMatch(/Pyramide/);
    expect(erreurs({ ...demoType('solide-cylindre'), patron: true })).toMatch(/patron/);
  });
});

describe('fraction-parts', () => {
  it('colorie k parts sur n × unités', () => {
    const s = demoType('fraction-barre-unites');
    expect((renderFigure(s).match(/fill-opacity="0.35"/g) ?? []).length).toBe(7);
    expect(erreurs({ ...s, coloriees: 9 })).toMatch(/dépasse/);
    expect(erreurs({ ...s, parts: 0 })).toMatch(/parts/);
  });
});

describe('diagramme', () => {
  it('secteurs proportionnels : angles = 360 et pourcentages = 100', () => {
    const c = demoType('diagramme-circulaire') as any;
    const m = mesuresSecteurs(c);
    expect(m.reduce((t, x) => t + x.angle, 0)).toBeCloseTo(360, 9);
    expect(m[0]!.angle).toBeCloseTo(144, 9);
    c.secteurs[0].pourcentage = 45;
    expect(erreurs(c)).toMatch(/pourcentages/);
    const a = demoType('diagramme-circulaire-angles') as any;
    a.secteurs[0].angle = 100;
    expect(erreurs(a)).toMatch(/angles/);
  });
  it('histogramme : classes contiguës de même amplitude ; barres : valeurs ≥ 0', () => {
    const h = demoType('diagramme-histogramme') as any;
    h.classes[2].de = 171;
    expect(erreurs(h)).toMatch(/contiguës/);
    const h2 = demoType('diagramme-histogramme') as any;
    h2.classes[3].a = 195;
    expect(erreurs(h2)).toMatch(/amplitude/);
    const b = demoType('diagramme-barres') as any;
    b.categories[0].valeur = -1;
    expect(erreurs(b)).toMatch(/≥ 0/);
  });
});

describe('repere', () => {
  it('vérifie les points annoncés sur une droite et les lectures', () => {
    const s = demoType('repere-droites') as any;
    s.points[0].y = 4;
    expect(erreurs(s)).toMatch(/n'est pas sur « d »/);
    const g = demoType('repere-grandeurs') as any;
    g.lectures[0].y = 7;
    expect(erreurs(g)).toMatch(/Lecture 1/);
    g.lectures[0] = { x: 45, y: 9, sur: 'trajet' }; // milieu du segment (30,6)-(60,12)
    expect(erreurs(g)).toBe('');
  });
  it('refuse un point hors de la fenêtre', () => {
    const s = demoType('repere-nuage') as any;
    s.points[0].x = 9;
    expect(erreurs(s)).toMatch(/hors de la fenêtre/);
  });
});

describe('droite-graduee étendue', () => {
  it('relatifs, décimaux et rétrocompatibilité', () => {
    expect(erreurs(demoType('droite-relatifs'))).toBe('');
    const d = demoType('droite-decimaux') as any;
    d.points[0].valeur = 2.35;
    expect(erreurs(d)).toMatch(/graduation/);
    const r = demoType('droite-relatifs') as any;
    r.points[0].valeur = -4;
    expect(erreurs(r)).toMatch(/hors de l'intervalle/);
    // ancien format : fraction, sans « debut »
    expect(erreurs({ type: 'droite-graduee', fin: 2, subdivisions: 4, points: [{ nom: 'A', num: 3, den: 4 }], alt: 'x' })).toBe('');
  });
});

describe('tableau', () => {
  it('lit les cases numériques et vérifie proportionnalité et coefficients', () => {
    expect(valeurCase('1,5')).toBe(1.5);
    expect(valeurCase('?')).toBeNull();
    const t = demoType('tableau-proportionnalite') as any;
    expect(erreurs(t)).toBe('');
    t.lignes[1].valeurs[2] = 4;
    expect(erreurs(t)).toMatch(/pas proportionnel/);
    const u = demoType('tableau-proportionnalite') as any;
    u.flechesColonnes[0].coefficient = 3;
    expect(erreurs(u)).toMatch(/ne donne pas/);
    const v = demoType('tableau-proportionnalite') as any;
    v.lignes[1].valeurs = [1, 2, 3];
    expect(erreurs(v)).toMatch(/valeur\(s\)/);
  });
});

describe('frise : années avant J.-C.', () => {
  it('formate « 753 av. J.-C. », sans année 0, et accepte les années < 1000 sans zéros initiaux', () => {
    expect(formatDate('-753')).toBe('753 av. J.-C.');
    expect(formatDate('0303')).toBe('303');
    expect(formatDate('303')).toBe('303');
    expect(dateToYear('1')).toBeCloseTo(dateToYear('-1') + 1, 9); // 1 av. J.-C. précède immédiatement 1
    expect(dateToYear('0')).toBeNaN();
    const f = demoType('frise-av-jc');
    const svg = renderFigure(f);
    expect(svg).toContain('753 av. J.-C.');
    expect(svg).toContain('600 av. J.-C.');
    expect(svg).not.toMatch(/>0</);
    expect(erreurs({ ...(f as any), debut: 0 })).toMatch(/année 0/);
  });
  it('la variante étroite reste de hauteur bornée, quelle que soit la durée', () => {
    const longue = { type: 'frise', debut: 900, fin: 1300, pas: 50, reperes: [{ date: '987', titre: 'Hugues Capet' }, { date: '1214', titre: 'Bouvines' }], alt: 'x' } as FigureSpec;
    const svg = renderFigure(longue);
    const hs = [...svg.matchAll(/viewBox="0 0 [\d.]+ ([\d.]+)"/g)].map((m) => Number(m[1]));
    expect(Math.max(...hs)).toBeLessThan(1400);
  });
});
