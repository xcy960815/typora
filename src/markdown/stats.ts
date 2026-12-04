import type { DocumentStats } from '../types';

const CJK_CHAR = /[一-鿿぀-ヿ가-힯]/;
const WORD = /[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g;

function countWords(text: string): number {
  let words = 0;
  for (const char of text) {
    if (CJK_CHAR.test(char)) words += 1;
  }
  return words + (text.match(WORD) ?? []).length;
}

export function computeDocumentStats(text: string, selectionText = ''): DocumentStats {
  const words = countWords(text);
  return {
    words,
    chars: text.length,
    charsNoSpaces: text.replace(/\s/g, '').length,
    lines: text.length === 0 ? 0 : text.split(/\r?\n/).length,
    readingMinutes: words === 0 ? 0 : Math.max(1, Math.ceil(words / 250)),
    selectionWords: countWords(selectionText),
    selectionChars: selectionText.length,
  };
}
