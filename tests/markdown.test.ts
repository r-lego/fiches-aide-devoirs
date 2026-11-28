import { describe, expect, it } from 'vitest';
import { renderMarkdown, renderMarkdownInline } from '../src/lib/markdown';

describe('markdown.ts', () => {
  it('rend une formule inline en KaTeX avec MathML', () => {
    const html = renderMarkdown('Soit $\\frac{1}{4}$ une fraction.');
    expect(html).toContain('class="katex"');
    expect(html).toContain('<math');
    expect(html).toContain('<mfrac>');
  });

  it('rend une formule en bloc et le gras', () => {
    const html = renderMarkdown('**Attention**\n\n$$\\frac{a}{b}$$');
    expect(html).toContain('<strong>Attention</strong>');
    expect(html).toContain('katex-display');
  });

  it('inline : retire le paragraphe englobant', () => {
    expect(renderMarkdownInline('Un *mot*')).toBe('Un <em>mot</em>');
    expect(renderMarkdownInline('a\n\nb')).toContain('</p>');
  });

  it('ne plante pas sur une formule invalide', () => {
    expect(() => renderMarkdown('$\\frac{1$')).not.toThrow();
  });
});
