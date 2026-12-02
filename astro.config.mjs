// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  // URL provisoire (idem src/config.ts) : à remplacer par le lot « mise en ligne ».
  site: 'https://fiches-aide-devoirs.vercel.app',
  trailingSlash: 'always',
  integrations: [
    // Les pages de recherche/favoris et les années hors année courante sont en noindex : hors sitemap.
    sitemap({
      filter: (page) =>
        !page.includes('/recherche/') && !page.includes('/favoris/') && !/\/\d{4}-\d{4}\//.test(page),
    }),
  ],
});
