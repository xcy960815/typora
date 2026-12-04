import { describe, expect, it } from 'vitest';
import { cleanPastedHtml, looksLikeMarkdown } from '../paste';

describe('cleanPastedHtml', () => {
  it('removes script and style elements', () => {
    const html = cleanPastedHtml('<p>Hi</p><script>alert(1)</script><style>p{color:red}</style>');
    expect(html).toContain('Hi');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('<style');
    expect(html).not.toContain('alert');
  });

  it('turns word and docs bold italic spans into semantic tags', () => {
    const html = cleanPastedHtml(
      '<p><span style="font-weight:700">Bold</span> ' +
        '<span style="font-style: italic">Italic</span> ' +
        '<span style="font-weight:bold;font-style:italic">Both</span></p>',
    );
    expect(html).toContain('<strong>Bold</strong>');
    expect(html).toContain('<em>Italic</em>');
    expect(html).toMatch(/<strong><em>Both<\/em><\/strong>|<em><strong>Both<\/strong><\/em>/);
    expect(html).not.toContain('font-weight');
    expect(html).not.toContain('font-style');
  });

  it('keeps links and table alignment and strips unused inline style', () => {
    const html = cleanPastedHtml(
      '<p class="MsoNormal" style="margin:0;color:red">' +
        '<a href="https://example.com" style="color:blue">L</a></p>' +
        '<table><tr><td style="text-align:center;color:red" class="xl">C</td></tr></table>' +
        '<img src="a.png" style="zoom:50%;width:10px">',
    );
    expect(html).toContain('href="https://example.com"');
    expect(html).not.toContain('MsoNormal');
    expect(html).not.toContain('color');
    expect(html).not.toContain('width');
    expect(html).not.toContain('xl');
    expect(html).toMatch(/text-align:\s*center/i);
    expect(html).toMatch(/zoom:\s*50%/i);
  });

  it('turns underline and strike spans into semantic tags', () => {
    const html = cleanPastedHtml(
      '<span style="text-decoration: underline">U</span>' +
        '<span style="text-decoration:line-through">S</span>',
    );
    expect(html).toContain('<u>U</u>');
    expect(html).toContain('<s>S</s>');
  });
});

describe('looksLikeMarkdown', () => {
  it('detects headings, fences, lists, tables, bold, and links', () => {
    expect(looksLikeMarkdown('# Title')).toBe(true);
    expect(looksLikeMarkdown('## Title')).toBe(true);
    expect(looksLikeMarkdown('```\ncode\n```')).toBe(true);
    expect(looksLikeMarkdown('~~~\ncode\n~~~')).toBe(true);
    expect(looksLikeMarkdown('> quote')).toBe(true);
    expect(looksLikeMarkdown('- item')).toBe(true);
    expect(looksLikeMarkdown('* item')).toBe(true);
    expect(looksLikeMarkdown('1. item')).toBe(true);
    expect(looksLikeMarkdown('- [ ] task')).toBe(true);
    expect(looksLikeMarkdown('| a |\n| --- |\n| b |')).toBe(true);
    expect(looksLikeMarkdown('say **hi**')).toBe(true);
    expect(looksLikeMarkdown('see [docs](https://example.com)')).toBe(true);
    expect(looksLikeMarkdown('![alt](img.png)')).toBe(true);
  });

  it('rejects plain paragraphs, a single url, and empty text', () => {
    expect(looksLikeMarkdown('hello world')).toBe(false);
    expect(looksLikeMarkdown('https://example.com/a/b')).toBe(false);
    expect(looksLikeMarkdown('')).toBe(false);
    expect(looksLikeMarkdown('   ')).toBe(false);
  });
});
