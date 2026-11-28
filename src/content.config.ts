/**
 * Collections Astro (contrat IMPLEMENTATION.md §3). Les schémas viennent de src/schemas/ (partagés
 * avec les scripts Node).
 *
 * Fixtures : si la variable d'environnement FIXTURES=1 est définie (`pnpm dev:fixtures`,
 * `pnpm build:fixtures`), les collections incluent aussi tests/fixtures/content/**.
 * Sans FIXTURES, seules les données de content/ sont chargées.
 */
import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { matiereSchema } from './schemas/matiere';
import { programmeMetaSchema, referentielSchema } from './schemas/referentiel';
import { ficheSchema } from './schemas/fiche';

const withFixtures = process.env.FIXTURES === '1' || process.env.FIXTURES === 'true';
const roots = ['content', ...(withFixtures ? ['tests/fixtures/content'] : [])];
const patterns = (sub: string) => roots.map((r) => `${r}/${sub}`);

const matieres = defineCollection({
  loader: file('content/matieres.yaml'),
  schema: matiereSchema,
});

const programmes = defineCollection({
  loader: glob({
    base: '.',
    pattern: patterns('referentiels/*/meta.yaml'),
    generateId: ({ data }) => String(data.id),
  }),
  schema: programmeMetaSchema,
});

const referentiels = defineCollection({
  loader: glob({
    base: '.',
    pattern: patterns('referentiels/*/!(meta).yaml'),
    generateId: ({ data }) => `${data.programme}.${data.matiere}`,
  }),
  schema: referentielSchema,
});

const fiches = defineCollection({
  loader: glob({
    base: '.',
    pattern: patterns('fiches/**/*.yaml'),
    generateId: ({ data }) => String(data.id),
  }),
  schema: ficheSchema,
});

export const collections = { matieres, programmes, referentiels, fiches };
