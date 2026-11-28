/**
 * Rendu d'un champ Markdown + LaTeX (`$…$`, `$$…$$`) en HTML, au build (aucun JS client).
 *
 * KaTeX produit du HTML visuel (aria-hidden) ET du MathML (lu par les lecteurs d'écran).
 * La feuille de style KaTeX est importée une seule fois dans src/styles/global.css.
 * Pur (aucun import `astro:*`) : utilisable dans Vitest et dans les scripts Node.
 *
 * Exports :
 *  - renderMarkdown(src)        : HTML de blocs (<p>, <ul>, formules en bloc…)
 *  - renderMarkdownInline(src)  : HTML en ligne (pas de <p> englobant), pour énoncés, réponses, listes
 */
import { unified, type Plugin } from 'unified';
import remarkParse from 'remark-parse';
import remarkMath from 'remark-math';
import remarkRehype from 'remark-rehype';
import rehypeKatex from 'rehype-katex';
import rehypeStringify from 'rehype-stringify';

// Typage : les types hast de rehype-katex et de unified divergent (TS 6) ; le plugin est correct à l'exécution.
const katex = rehypeKatex as unknown as Plugin<[Record<string, unknown>]>;

const processor = unified()
  .use(remarkParse)
  .use(remarkMath)
  .use(remarkRehype)
  .use(katex, { output: 'htmlAndMathml', throwOnError: false })
  .use(rehypeStringify);

const cache = new Map<string, string>();

export function renderMarkdown(src: string): string {
  const hit = cache.get(src);
  if (hit !== undefined) return hit;
  // Une ligne réduite à `$$…$$` est une formule en bloc (remark-math ne la traite sinon qu'en ligne).
  const normalized = src.trim().replace(/^[ \t]*\$\$(.+?)\$\$[ \t]*$/gm, '$$$$\n$1\n$$$$');
  const html = String(processor.processSync(normalized)).trim();
  cache.set(src, html);
  return html;
}

/** Comme renderMarkdown, mais retire le <p> englobant quand le texte tient en un seul paragraphe. */
export function renderMarkdownInline(src: string): string {
  const html = renderMarkdown(src);
  const m = /^<p>([\s\S]*)<\/p>$/.exec(html);
  return m && !m[1]!.includes('</p>') ? m[1]! : html;
}
