import MarkdownIt from 'markdown-it';
import type Token from 'markdown-it/lib/token.mjs';
import { Node as ProseMirrorNode, NodeType, Mark, MarkType } from 'prosemirror-model';
import { markdownSchema } from './schema';

export const markdownIt = new MarkdownIt({ html: true }).enable(['table', 'strikethrough']);

// ==highlight==：内容为空时不算标记，避免吞掉单独出现的 "=="
markdownIt.inline.ruler.before('emphasis', 'highlight', (state, silent) => {
  const src = state.src;
  if (src[state.pos] !== '=' || src[state.pos + 1] !== '=') return false;
  const end = src.indexOf('==', state.pos + 2);
  if (end < 0 || end === state.pos + 2) return false;
  if (!silent) {
    const open = state.push('highlight_open', 'mark', 1);
    open.markup = '==';
    const text = state.push('text', '', 0);
    text.content = src.slice(state.pos + 2, end);
    state.push('highlight_close', 'mark', -1);
  }
  state.pos = end + 2;
  return true;
});

const TASK_PREFIX = /^\[([ xX])\] /;

const nodeType = (name: string): NodeType => markdownSchema.nodes[name]!;
const markType = (name: string): MarkType => markdownSchema.marks[name]!;

function parseImgTag(html: string): ProseMirrorNode | null {
  const matched = /^<img\s([^>]*?)\s*\/?>$/i.exec(html.trim());
  if (!matched) return null;
  const raw = matched[1]!;
  const attr = (name: string): string | null => {
    const found = new RegExp(
      `(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`,
      'i',
    ).exec(raw);
    if (!found) return null;
    return found[1] ?? found[2] ?? found[3] ?? null;
  };
  const src = attr('src');
  if (!src) return null;
  const style = attr('style');
  const width = attr('width');
  let zoom: number | null = null;
  if (style) {
    const zoomMatch = /zoom\s*:\s*([\d.]+)\s*(%)?/i.exec(style);
    if (zoomMatch) {
      const value = Number(zoomMatch[1]);
      if (value > 0) zoom = zoomMatch[2] === '%' ? value : value * 100;
    }
  }
  if (zoom === null && width) {
    const widthMatch = /^([\d.]+)%$/.exec(width);
    if (widthMatch) {
      const value = Number(widthMatch[1]);
      if (value > 0) zoom = value;
    }
  }
  return nodeType('image').create({ src, alt: attr('alt'), title: attr('title'), zoom });
}

const alignFromAttr = (style: string | null): string | null => {
  if (!style) return null;
  if (style.includes('center')) return 'center';
  if (style.includes('right')) return 'right';
  if (style.includes('left')) return 'left';
  return null;
};

const inlineChildren = (token: Token): ProseMirrorNode[] => {
  const nodes: ProseMirrorNode[] = [];
  const marks: Mark[] = [];
  let underlineDepth = 0;
  const toggle = (mark: Mark) => {
    const i = marks.findIndex((m) => m.eq(mark));
    if (i >= 0) marks.splice(i, 1);
    else marks.push(mark);
  };
  for (const t of token.children ?? []) {
    switch (t.type) {
      case 'text':
        if (t.content) nodes.push(markdownSchema.text(t.content, marks));
        break;
      case 'code_inline':
        nodes.push(markdownSchema.text(t.content, [...marks, markType('code').create()]));
        break;
      case 'strong_open':
        marks.push(markType('strong').create());
        break;
      case 'strong_close':
        toggle(markType('strong').create());
        break;
      case 'em_open':
        marks.push(markType('em').create());
        break;
      case 'em_close':
        toggle(markType('em').create());
        break;
      case 's_open':
        marks.push(markType('strike').create());
        break;
      case 's_close':
        toggle(markType('strike').create());
        break;
      case 'highlight_open':
        marks.push(markType('highlight').create());
        break;
      case 'highlight_close':
        toggle(markType('highlight').create());
        break;
      case 'link_open':
        marks.push(
          markType('link').create({
            href: t.attrGet('href') ?? '',
            title: t.attrGet('title') ?? null,
          }),
        );
        break;
      case 'link_close':
        marks.pop();
        break;
      case 'image': {
        const attrs = {
          src: t.attrGet('src') ?? '',
          alt: t.children?.map((c) => c.content).join('') ?? null,
          title: t.attrGet('title') ?? null,
        };
        nodes.push(nodeType('image').create(attrs));
        break;
      }
      case 'hardbreak':
        nodes.push(nodeType('hard_break').create());
        break;
      case 'softbreak':
        if (
          nodes.length > 0 &&
          nodes[nodes.length - 1]!.type === nodeType('text') &&
          marks.length === 0
        ) {
          const last = nodes[nodes.length - 1]!;
          nodes[nodes.length - 1] = markdownSchema.text(`${last.text} `);
        } else {
          nodes.push(markdownSchema.text(' ', marks));
        }
        break;
      case 'html_inline': {
        const img = parseImgTag(t.content);
        if (img) {
          nodes.push(img);
          break;
        }
        // 仅识别成对的 <u>...</u>，其余内联 HTML 当纯文本
        if (t.content === '<u>') {
          underlineDepth += 1;
          marks.push(markType('underline').create());
        } else if (t.content === '</u>') {
          if (underlineDepth > 0) {
            underlineDepth -= 1;
            toggle(markType('underline').create());
          }
        } else {
          nodes.push(markdownSchema.text(t.content, marks));
        }
        break;
      }
    }
  }
  return nodes;
};

const taskStateOf = (
  paragraph: ProseMirrorNode,
): { checked: boolean | null; stripped: ProseMirrorNode | null } => {
  const first = paragraph.firstChild;
  if (!first || first.type !== nodeType('text')) return { checked: null, stripped: null };
  const match = TASK_PREFIX.exec(first.text ?? '');
  if (!match) return { checked: null, stripped: null };
  const checked = match[1] !== ' ';
  const rest = (first.text ?? '').slice(match[0].length);
  const content = rest
    ? [markdownSchema.text(rest), ...paragraph.content.content.slice(1)]
    : paragraph.content.content.slice(1);
  return { checked, stripped: nodeType('paragraph').create(null, content) };
};

class MarkdownTreeBuilder {
  private pos = 0;

  constructor(private tokens: Token[]) {}

  doc(): ProseMirrorNode {
    const children: ProseMirrorNode[] = [];
    while (this.pos < this.tokens.length) {
      const node = this.parseBlock();
      if (node) children.push(node);
    }
    return nodeType('doc').create(null, children);
  }

  private parseBlock(): ProseMirrorNode | null {
    const token = this.tokens[this.pos]!;
    switch (token.type) {
      case 'heading_open': {
        this.pos += 1;
        const inline = this.tokens[this.pos]!;
        this.pos += 2;
        return nodeType('heading').create(
          { level: Number(String(token.tag).slice(1)) },
          inlineChildren(inline),
        );
      }
      case 'paragraph_open': {
        this.pos += 1;
        const inline = this.tokens[this.pos]!;
        this.pos += 2;
        return nodeType('paragraph').create(null, inlineChildren(inline));
      }
      case 'blockquote_open': {
        this.pos += 1;
        const children: ProseMirrorNode[] = [];
        while (
          this.pos < this.tokens.length &&
          this.tokens[this.pos]!.type !== 'blockquote_close'
        ) {
          const node = this.parseBlock();
          if (node) children.push(node);
        }
        this.pos += 1;
        return nodeType('blockquote').create(null, children);
      }
      case 'bullet_list_open': {
        this.pos += 1;
        const items: { checked: boolean | null; node: ProseMirrorNode }[] = [];
        while (
          this.pos < this.tokens.length &&
          this.tokens[this.pos]!.type !== 'bullet_list_close'
        ) {
          if (this.tokens[this.pos]!.type !== 'list_item_open') {
            this.pos += 1;
            continue;
          }
          this.pos += 1;
          const children: ProseMirrorNode[] = [];
          while (
            this.pos < this.tokens.length &&
            this.tokens[this.pos]!.type !== 'list_item_close'
          ) {
            const node = this.parseBlock();
            if (node) children.push(node);
          }
          this.pos += 1;
          const first = children.shift();
          const paragraph =
            first?.type === nodeType('paragraph') ? first : nodeType('paragraph').create();
          const task = taskStateOf(paragraph);
          items.push({
            checked: task.checked,
            node: nodeType('list_item').create(null, [task.stripped ?? paragraph, ...children]),
          });
        }
        this.pos += 1;
        if (items.some((item) => item.checked !== null)) {
          const taskItems = items.map((item) =>
            nodeType('task_item').create({ checked: Boolean(item.checked) }, item.node.content),
          );
          return nodeType('task_list').create(null, taskItems);
        }
        return nodeType('bullet_list').create(
          null,
          items.map((item) => item.node),
        );
      }
      case 'ordered_list_open': {
        this.pos += 1;
        const order = Number(token.attrGet('start') ?? 1);
        const items: ProseMirrorNode[] = [];
        while (
          this.pos < this.tokens.length &&
          this.tokens[this.pos]!.type !== 'ordered_list_close'
        ) {
          if (this.tokens[this.pos]!.type !== 'list_item_open') {
            this.pos += 1;
            continue;
          }
          this.pos += 1;
          const children: ProseMirrorNode[] = [];
          while (
            this.pos < this.tokens.length &&
            this.tokens[this.pos]!.type !== 'list_item_close'
          ) {
            const node = this.parseBlock();
            if (node) children.push(node);
          }
          this.pos += 1;
          items.push(nodeType('list_item').create(null, children));
        }
        this.pos += 1;
        return nodeType('ordered_list').create({ order }, items);
      }
      case 'fence':
      case 'code_block': {
        this.pos += 1;
        const content = token.content.replace(/\n$/, '');
        return nodeType('code_block').create(
          { language: token.info.trim() },
          content ? [markdownSchema.text(content)] : [],
        );
      }
      case 'hr': {
        this.pos += 1;
        return nodeType('horizontal_rule').create();
      }
      case 'table_open': {
        this.pos += 1;
        return this.parseTable();
      }
      case 'html_block': {
        this.pos += 1;
        const img = parseImgTag(token.content);
        return img ? nodeType('paragraph').create(null, [img]) : null;
      }
      default: {
        this.pos += 1;
        return null;
      }
    }
  }

  private parseTable(): ProseMirrorNode {
    const headerCells: ProseMirrorNode[] = [];
    const bodyRows: ProseMirrorNode[] = [];
    let inHead = true;
    let rowCells: ProseMirrorNode[] | null = null;
    while (this.pos < this.tokens.length && this.tokens[this.pos]!.type !== 'table_close') {
      const token = this.tokens[this.pos]!;
      switch (token.type) {
        case 'thead_open':
          inHead = true;
          this.pos += 1;
          break;
        case 'tbody_open':
          inHead = false;
          this.pos += 1;
          break;
        case 'tr_open':
          rowCells = [];
          this.pos += 1;
          break;
        case 'tr_close':
          if (rowCells) {
            if (inHead) headerCells.push(...rowCells);
            else bodyRows.push(nodeType('table_row').create(null, rowCells));
          }
          rowCells = null;
          this.pos += 1;
          break;
        case 'th_open':
        case 'td_open': {
          const align = alignFromAttr(token.attrGet('style'));
          this.pos += 1;
          const inline = this.tokens[this.pos]!;
          this.pos += 2;
          const paragraph = nodeType('paragraph').create(null, inlineChildren(inline));
          const cell = (
            token.type === 'th_open' ? nodeType('table_header') : nodeType('table_cell')
          ).create({ align, colspan: 1, rowspan: 1, colwidth: null }, [paragraph]);
          rowCells?.push(cell);
          break;
        }
        default:
          this.pos += 1;
      }
    }
    this.pos += 1;
    const headerRow = nodeType('table_row').create(null, headerCells);
    return nodeType('table').create(null, [headerRow, ...bodyRows]);
  }
}

export function parseMarkdown(mdText: string): ProseMirrorNode {
  const doc = new MarkdownTreeBuilder(markdownIt.parse(mdText, {})).doc();
  if (doc.content.size > 0) return doc;
  return nodeType('doc').create(null, [nodeType('paragraph').create()]);
}
