import { describe, expect, it } from 'vitest';
import { renderExportHtml } from '../exporter';

describe('renderExportHtml', () => {
  it('escapes the title and sets the theme', () => {
    const html = renderExportHtml('A <script> & "x"', 'hello', 'night');
    expect(html.startsWith('<!doctype html>')).toBe(true);
    expect(html).toContain('<title>A &lt;script&gt; &amp; &quot;x&quot;</title>');
    expect(html).toContain('data-theme="night"');
    expect(html).toContain('[data-theme="github"]');
    expect(html).toContain('[data-theme="newsprint"]');
    expect(html).toContain('[data-theme="gothic"]');
    expect(html).toContain('[data-theme="pixyll"]');
    expect(html).toContain('[data-theme="whitey"]');
  });

  it('renders highlight, tables, and task checkboxes', () => {
    const html = renderExportHtml(
      'Doc',
      '==hi==\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\n- [ ] todo\n- [x] done\n',
      'github',
    );
    expect(html).toContain('data-theme="github"');
    expect(html).toContain('<mark>hi</mark>');
    expect(html).toContain('<table>');
    expect(html).toContain('<input type="checkbox" disabled>');
    expect(html).toContain('<input type="checkbox" disabled checked>');
  });
});
