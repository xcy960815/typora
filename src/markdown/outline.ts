import type { Node as ProseMirrorNode } from 'prosemirror-model';
import type { OutlineHeading } from '../types';

const ATX_HEADING = /^(#{1,6})\s+(.+?)(?:\s+#+)?$/;
const FENCE_OPEN = /^ {0,3}(`{3,}|~{3,})/;

const toHeadingLevel = (n: number): OutlineHeading['level'] | null => {
  switch (n) {
    case 1:
    case 2:
    case 3:
    case 4:
    case 5:
    case 6:
      return n;
    default:
      return null;
  }
};

export function extractOutlineFromDoc(doc: ProseMirrorNode): OutlineHeading[] {
  const headings: OutlineHeading[] = [];
  doc.descendants((node, pos) => {
    if (node.type.name !== 'heading') return;
    const level = toHeadingLevel(Number(node.attrs.level));
    if (level === null) return;
    headings.push({
      id: `heading-${pos}`,
      level,
      text: node.textContent,
      pos,
      line: 0,
    });
  });
  return headings;
}

export function extractOutlineFromMarkdown(md: string): OutlineHeading[] {
  const headings: OutlineHeading[] = [];
  let fence: string | null = null;
  md.split('\n').forEach((raw, i) => {
    const line = raw.replace(/\r$/, '');
    const fenceMatch = FENCE_OPEN.exec(line);
    if (fenceMatch) {
      const marker = fenceMatch[1]!;
      const kind = marker[0]!;
      if (fence === null) {
        fence = kind.repeat(3);
      } else if (kind === fence[0] && marker.length >= fence.length) {
        fence = null;
      }
      return;
    }
    if (fence !== null) return;
    const headingMatch = ATX_HEADING.exec(line);
    if (headingMatch) {
      const level = toHeadingLevel(headingMatch[1]!.length);
      if (level === null) return;
      headings.push({
        id: `heading-line-${i + 1}`,
        level,
        text: headingMatch[2]!.trim(),
        pos: 0,
        line: i + 1,
      });
    }
  });
  return headings;
}

