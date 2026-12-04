import { describe, it, expect } from 'vitest';
import { computeDocumentStats } from '../stats';

describe('computeDocumentStats', () => {
  it('counts empty text as zeros', () => {
    expect(computeDocumentStats('')).toEqual({
      words: 0,
      chars: 0,
      charsNoSpaces: 0,
      lines: 0,
      readingMinutes: 0,
      selectionWords: 0,
      selectionChars: 0,
    });
  });

  it('counts English words including hyphen and apostrophe compounds', () => {
    const stats = computeDocumentStats("hello-world don't");
    expect(stats.words).toBe(2);
    expect(stats.chars).toBe(17);
    expect(stats.charsNoSpaces).toBe(16);
    expect(stats.lines).toBe(1);
    expect(stats.readingMinutes).toBe(1);
  });

  it('counts each CJK character as a word', () => {
    expect(computeDocumentStats('你好世界').words).toBe(4);
    expect(computeDocumentStats('こんにちは').words).toBe(5);
    expect(computeDocumentStats('한글').words).toBe(2);
  });

  it('counts mixed CJK and English words', () => {
    const stats = computeDocumentStats('Hello 世界');
    expect(stats.words).toBe(3);
    expect(stats.chars).toBe(8);
    expect(stats.charsNoSpaces).toBe(7);
  });

  it('counts lines and rounds reading minutes up past 250 words', () => {
    const multiline = computeDocumentStats('one\ntwo\nthree');
    expect(multiline.words).toBe(3);
    expect(multiline.lines).toBe(3);

    const text = Array.from({ length: 251 }, () => 'word').join(' ');
    expect(computeDocumentStats(text).words).toBe(251);
    expect(computeDocumentStats(text).readingMinutes).toBe(2);
  });

  it('counts selection words and chars from selectionText', () => {
    const stats = computeDocumentStats('hello world', 'hello');
    expect(stats.words).toBe(2);
    expect(stats.chars).toBe(11);
    expect(stats.selectionWords).toBe(1);
    expect(stats.selectionChars).toBe(5);
  });
});
