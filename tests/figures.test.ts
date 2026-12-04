import { describe, expect, it } from 'vitest';
import { readFileSync, statSync } from 'node:fs';
import { parse } from 'yaml';
import { figureSchema, ficheSchema } from '../src/schemas';
import { figureBaseSchema } from '../src/schemas/figure';
import { FONDS } from '../src/lib/figures/carte';
import { project } from '../src/lib/figures/projection';
import { DEMOS as DEMOS_GALERIE } from '../src/pages/dev/figures/_demos';
import { collectFigures } from '../src/lib/figures/collect';
import { renderFigure, validateFigure } from '../src/lib/figures';
import type { CarteSpec, DroiteGradueeSpec, FriseSpec, PaveSpec, RepereFonctionSpec, SchemaAccordSpec, SchemaConstituantsSpec, TriangleSpec } from '../src/lib/figures/types';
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

// ------------------------------------------------------------------------------------------ extensions (lot figures 2)

import { separePonctuation } from '../src/lib/figures/schema-phrase';
import { valeurProba } from '../src/lib/figures/arbre';
import { vuesEmpilement } from '../src/lib/figures/solide';
import { etiquetteDeplacement } from '../src/lib/figures/droite-graduee';
import { friseDebordements } from '../src/lib/figures/frise';
import { figureAvertissements } from '../src/lib/figures/validate';

describe('schema-phrase : ponctuation, flèches multiples, nouvelles variantes', () => {
  it('sépare la ponctuation finale de la terminaison (non soulignée)', () => {
    expect(separePonctuation('e,')).toEqual({ fin: 'e', ponct: ',' });
    expect(separePonctuation('ent.')).toEqual({ fin: 'ent', ponct: '.' });
    expect(separePonctuation('s')).toEqual({ fin: 's', ponct: '' });
    expect(renderFigure(demoType('phrase-accord-multiple'))).toContain('>ent</tspan>,');
  });
  it('accepte plusieurs flèches vers un même mot, une seule étiquette commune', () => {
    const a = demoType('phrase-accord-multiple') as any;
    expect(erreurs(a)).toBe('');
    const svg = renderFigure(a);
    expect(svg.match(/>masculin pluriel<\/text>/g)!.length).toBe(2); // une étiquette par version (large, étroite)
    a.fleches[1].etiquette = 'féminin';
    expect(erreurs(a)).toMatch(/étiquettes différentes/);
  });
  it('accepte une flèche vers un mot placé avant', () => {
    const a = demoType('phrase-accord-arriere') as any;
    expect(erreurs(a)).toBe('');
    expect(renderFigure(a)).toContain('masculin pluriel');
  });
  it('propositions : recomposition, liens et liaison présente dans le texte', () => {
    const p = demoType('phrase-propositions') as any;
    expect(erreurs(p)).toBe('');
    p.elements[1].liaison = 'quand';
    expect(erreurs(p)).toMatch(/ne figure pas/);
    const q = demoType('phrase-propositions') as any;
    q.elements[3].nature = undefined;
    expect(erreurs(q)).toMatch(/nature/);
    expect(erreurs({ ...(demoType('phrase-propositions') as any), phrase: 'Autre phrase.' })).toMatch(/recomposent/);
  });
  it('groupe-nominal : un seul noyau, expansions étiquetées, sur la même ligne que le noyau', () => {
    const g = demoType('phrase-groupe-nominal') as any;
    expect(erreurs(g)).toBe('');
    g.mots[1].etiquette = undefined;
    expect(erreurs(g)).toMatch(/etiquette/);
    const h = demoType('phrase-groupe-nominal') as any;
    h.mots[0].role = 'noyau';
    expect(erreurs(h)).toMatch(/Un seul noyau/);
  });
  it('reprise : flèche pronom → antécédent', () => {
    const r = demoType('phrase-reprise') as any;
    expect(erreurs(r)).toBe('');
    expect(renderFigure(r)).toContain('reprend');
    r.fleches[0].vers = 6;
    expect(erreurs(r)).toMatch(/identiques/);
  });
});

describe('geometrie : points invisibles et libellés de longueur', () => {
  it('pointsInvisibles : ni marque ni nom, mais la droite est tracée', () => {
    const g = demoType('geometrie-axe-invisible') as any;
    expect(erreurs(g)).toBe('');
    const svg = renderFigure(g);
    expect(svg).not.toContain('>P<');
    expect(svg).not.toContain('>Q<');
    expect(svg).toContain('(d)');
    g.pointsInvisibles = ['Z'];
    expect(erreurs(g)).toMatch(/inconnu/);
  });
  it('les libellés de longueur évitent le nom du milieu et les autres libellés', () => {
    expect(renderFigure(demoType('geometrie-diagonales-longueurs'))).toContain('7,2 cm');
  });
});

describe('frise : débordements', () => {
  it('replie un libellé de période trop long et ne signale aucun débordement', () => {
    const f = {
      type: 'frise', debut: 1900, fin: 1950, pas: 10,
      reperes: [{ date: '1914', titre: 'Début' }],
      periodes: [{ de: '1930', a: '1949', libelle: 'Une période au libellé démesurément long qui ne tiendra jamais sur une seule ligne de la frise' }],
      alt: 'x',
    } as FriseSpec;
    expect(friseDebordements(f)).toEqual([]);
    expect(figureAvertissements(f as any)).toEqual([]);
    expect(renderFigure(f as any)).toContain('fig-h');
  });
});

describe('repere : étiquette de droite dans le cadre', () => {
  it('ne sort jamais du cadre et « lignes » sans nom n\'affiche rien', () => {
    const s = demoType('repere-droites') as any;
    const svg = renderFigure(s);
    const w = Number(/viewBox="0 0 ([\d.]+)/.exec(svg)![1]);
    for (const m of svg.matchAll(/<text x="([\d.-]+)"[^>]*text-anchor="start"[^>]*>\(d2?\)/g)) expect(Number(m[1])).toBeLessThan(w);
    const g = demoType('repere-grandeurs') as any;
    delete g.lignes[0].nom;
    delete g.lectures[0].sur;
    expect(renderFigure(g)).not.toContain('>trajet<');
  });
});

describe('arbre', () => {
  it('lit les probabilités et vérifie la somme à 1 si toutes sont données', () => {
    expect(valeurProba('3/10')).toBeCloseTo(0.3, 9);
    expect(valeurProba('0,25')).toBe(0.25);
    expect(valeurProba('?')).toBeNull();
    const a = demoType('arbre-deux-niveaux') as any;
    expect(erreurs(a)).toBe('');
    a.branches[0].suite[0].proba = '1/2';
    expect(erreurs(a)).toMatch(/somme 1/);
    const b = demoType('arbre-un-niveau') as any;
    b.branches[0].proba = '?';
    expect(erreurs(b)).toBe(''); // probabilité à trouver : pas de contrôle de somme
    b.branches[1].proba = 'x';
    expect(erreurs(b)).toMatch(/illisible/);
  });
});

describe('solide : empilement, patrons, prisme debout, sommets', () => {
  it('calcule les vues d\'un empilement', () => {
    const v = vuesEmpilement([[3, 1, 0], [2, 1, 1], [1, 0, 0]]);
    expect(v.face).toEqual([3, 1, 1]);
    expect(v.gauche).toEqual([1, 2, 3]);
    expect(v.dessus[2]).toEqual([true, false, false]);
    const e = demoType('solide-empilement') as any;
    expect(erreurs(e)).toBe('');
    e.empilement = [[1, 2], [1]];
    expect(erreurs(e)).toMatch(/même nombre de colonnes/);
  });
  it('patrons de pyramide et de cône : cohérence hauteur / apothème / génératrice', () => {
    const p = demoType('solide-patron-pyramide') as any;
    expect(erreurs(p)).toBe('');
    p.hauteur = 3;
    expect(erreurs(p)).toMatch(/apothème/);
    const c = demoType('solide-patron-cone') as any;
    expect(erreurs(c)).toBe('');
    c.hauteur = 5;
    expect(erreurs(c)).toMatch(/génératrice/);
  });
  it('prisme : profondeur (couché) ou hauteur (debout), pas les deux', () => {
    const p = demoType('solide-prisme-debout') as any;
    expect(erreurs(p)).toBe('');
    p.profondeur = 6;
    expect(erreurs(p)).toMatch(/pas les deux/);
  });
  it('sommets nommés du pavé (convention ABCDEFGH)', () => {
    const svg = renderFigure(demoType('solide-pave-sommets'));
    for (const n of 'ABCDEFGH') expect(svg).toContain(`>${n}</text>`);
  });
});

describe('droite-graduee : déplacements et loupe', () => {
  it('étiquette par défaut « + 9 » / « − 4 » ; extrémités sur des graduations', () => {
    expect(etiquetteDeplacement(-4, 5)).toBe('+ 9');
    expect(etiquetteDeplacement(5, 1)).toBe('− 4');
    const d = demoType('droite-deplacements') as any;
    expect(erreurs(d)).toBe('');
    d.deplacements[0].a = 40;
    expect(erreurs(d)).toMatch(/hors de l'intervalle/);
  });
  it('loupe : bornes sur des graduations, points de la loupe sur ses graduations', () => {
    const l = demoType('droite-loupe') as any;
    expect(erreurs(l)).toBe('');
    l.points[0].valeur = 7.345;
    expect(erreurs(l)).toMatch(/graduation de la loupe/);
    const m = demoType('droite-loupe') as any;
    m.loupe.de = 7.25;
    expect(erreurs(m)).toMatch(/graduations de l'axe/);
  });
});

describe('tableau : double entrée et 12 colonnes', () => {
  it('accepte le tableau 6×6 des sommes de deux dés et les cases en évidence', () => {
    const t = demoType('tableau-double-entree') as any;
    expect(erreurs(t)).toBe('');
    expect(renderFigure(t)).toContain('fill-opacity="0.32"');
    t.misesEnEvidence.push({ ligne: 9, colonne: 0 });
    expect(erreurs(t)).toMatch(/inexistante/);
    expect(erreurs(demoType('tableau-12-colonnes'))).toBe('');
    const u = demoType('tableau-12-colonnes') as any;
    u.lignes.forEach((l: any) => l.valeurs.push(13));
    expect(erreurs(u)).toMatch(/12 colonnes/);
  });
});

describe('carte', () => {
  const base = () =>
    figureBaseSchema.parse({
      type: 'carte',
      fond: 'europe',
      zones: { FRA: 'aplat-fonce', DEU: 'hachures' },
      points: [
        { nom: 'Paris', lat: 48.86, lon: 2.35 },
        { nom: 'Berlin', lat: 52.52, lon: 13.4 },
      ],
      fleches: [{ de: 'Paris', vers: 'Berlin' }],
      legendeCarte: { entrees: [{ style: 'aplat-fonce', texte: 'France' }, { style: 'hachures', texte: 'Allemagne' }, { fleche: 'plein', texte: 'Flux' }] },
      alt: "Carte de l'Europe : la France et l'Allemagne, Paris et Berlin reliées par une flèche.",
    }) as CarteSpec;

  it('les fonds sont compacts et leurs projections placent les villes dans le cadre', () => {
    for (const id of ['monde', 'europe', 'france'] as const) {
      expect(statSync(`src/lib/figures/fonds/${id}.json`).size).toBeLessThan(120 * 1024);
      const f = FONDS[id];
      const [x, y] = project(f.projection, 48.86, 2.35);
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(f.cadre.w);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(f.cadre.h);
    }
    // Paris à l'ouest de Moscou et au sud de Stockholm
    const eu = FONDS.europe.projection;
    expect(project(eu, 48.86, 2.35)[0]).toBeLessThan(project(eu, 55.75, 37.6)[0]);
    expect(project(eu, 48.86, 2.35)[1]).toBeGreaterThan(project(eu, 59.33, 18.07)[1]);
    // Equal Earth : le centre du fond est (0°, 0°)
    expect(project(FONDS.monde.projection, 0, 0)[0]).toBeCloseTo(FONDS.monde.cadre.w / 2, 0);
  });

  it('valide une carte cohérente et refuse les incohérences', () => {
    expect(validateFigure(base())).toEqual([]);
    const inconnue = base();
    inconnue.zones = { ...inconnue.zones, ZZZ: 'pointilles' };
    expect(validateFigure(inconnue).join('|')).toMatch(/ZZZ.*n'existe pas/);
    const sansLegende = base();
    sansLegende.legendeCarte!.entrees = sansLegende.legendeCarte!.entrees.filter((en) => en.style !== 'hachures');
    expect(validateFigure(sansLegende).join('|')).toMatch(/« hachures » est utilisé mais absent/);
    const fleche = base();
    fleche.fleches = [{ de: 'Paris', vers: 'Rome' }];
    expect(validateFigure(fleche).join('|')).toMatch(/point « Rome »/);
    const dehors = base();
    dehors.points = [{ nom: 'Tokyo', lat: 35.7, lon: 139.7 }];
    dehors.fleches = undefined;
    dehors.legendeCarte!.entrees = dehors.legendeCarte!.entrees.slice(0, 2);
    expect(validateFigure(dehors).join('|')).toMatch(/Tokyo.*hors du cadre/);
    const trop = base();
    trop.points = Array.from({ length: 13 }, (_, i) => ({ nom: `P${i}`, lat: 45 + i * 0.5, lon: i })) as CarteSpec['points'];
    trop.fleches = undefined;
    trop.legendeCarte!.entrees = trop.legendeCarte!.entrees.slice(0, 2);
    expect(validateFigure(trop).join('|')).toMatch(/Trop de points étiquetés/);
  });

  it('rend deux variantes : étiquettes (large) et pastilles numérotées avec liste (étroite)', () => {
    const html = renderFigure(base());
    expect(html.startsWith('<div class="fig-duo">')).toBe(true);
    const [large, etroite] = html.match(/<svg [\s\S]*?<\/svg>/g)!;
    expect(large).toContain('fig-h');
    expect(etroite).toContain('fig-v');
    expect(large).toMatch(/>Paris<\/text>/);
    expect(etroite).toContain('class="c-badge"');
    expect(etroite).toContain('>Lieux<');
    // zones à motifs : motif défini et repris dans la légende
    expect(large).toMatch(/<pattern id="[^"]+-hachures"/);
    expect(large).toContain('>Allemagne<');
    // pas de SVG de plus de 150 Ko
    expect(large.length).toBeLessThan(150 * 1024);
  });

  it('les démonstrations de cartes sont valides et sans avertissement de mise en page', () => {
    const cartes = DEMOS_GALERIE.filter((d) => d.spec.type === 'carte');
    expect(cartes.length).toBeGreaterThanOrEqual(3);
    for (const d of cartes) {
      expect(validateFigure(d.spec), d.id).toEqual([]);
      expect(figureAvertissements(d.spec), d.id).toEqual([]);
    }
  });
});
