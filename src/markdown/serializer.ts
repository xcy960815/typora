import type { Node as ProseMirrorNode, Mark } from 'prosemirror-model';

const HEADING_PREFIX = ['', '# ', '## ', '### ', '#### ', '##### ', '###### '];

const fenceOf = (content: string): string => (content.includes('```') ? '````' : '```');

const alignSeparator = (align: unknown): string => {
  if (align === 'left') return ':---';
  if (align === 'center') return ':---:';
  if (align === 'right') return '---:';
  return '---';
};

const imageMarkdown = (node: ProseMirrorNode): string => {
  const alt = node.attrs.alt === null ? '' : String(node.attrs.alt);
  const src = String(node.attrs.src);
  const zoom = node.attrs.zoom;
  if (typeof zoom === 'number' && zoom > 0 && zoom !== 100) {
    const title = node.attrs.title === null ? '' : String(node.attrs.title);
    const altAttr = alt === '' ? '' : ` alt="${alt.replace(/"/g, '&quot;')}"`;
    const titleAttr = title === '' ? '' : ` title="${title.replace(/"/g, '&quot;')}"`;
    return `<img src="${src.replace(/"/g, '&quot;')}"${altAttr}${titleAttr} style="zoom:${zoom}%;" />`;
  }
  const title = node.attrs.title === null ? '' : ` "${String(node.attrs.title)}"`;
  return `![${alt}](${src}${title})`;
};

const applyMarks = (text: string, marks: readonly Mark[]): string => {
  let result = text;
  for (let i = marks.length - 1; i >= 0; i -= 1) {
    const mark = marks[i]!;
    switch (mark.type.name) {
      case 'strong':
        result = `**${result}**`;
        break;
      case 'em':
        result = `*${result}*`;
        break;
      case 'strike':
        result = `~~${result}~~`;
        break;
      case 'underline':
        result = `<u>${result}</u>`;
        break;
      case 'highlight':
        result = `==${result}==`;
        break;
      case 'code':
        result =
          result.startsWith('`') || result.endsWith('`') ? `\` ${result} \`` : `\`${result}\``;
        break;
      case 'link': {
        const title = mark.attrs.title === null ? '' : ` "${String(mark.attrs.title)}"`;
        result = `[${result}](${String(mark.attrs.href)}${title})`;
        break;
      }
    }
  }
  return result;
};

const inlineText = (node: ProseMirrorNode): string => {
  const parts: string[] = [];
  node.forEach((child) => {
    if (child.isText && child.text !== undefined) {
      parts.push(applyMarks(child.text, child.marks));
    } else if (child.type.name === 'hard_break') {
      parts.push('  \n');
    } else if (child.type.name === 'image') {
      parts.push(applyMarks(imageMarkdown(child), child.marks));
    }
  });
  return parts.join('');
};

const cellText = (cell: ProseMirrorNode): string =>
  cell.content.content
    .map((block) =>
      block.type.name === 'paragraph' ? inlineText(block).replace(/ *\n/g, '<br>') : '',
    )
    .join('<br>')
    .replace(/\|/g, '\\|');

const serializeTable = (table: ProseMirrorNode): string => {
  const rows = table.content.content;
  const headerCells = rows[0]!.content.content;
  const lines = [
    `| ${headerCells.map(cellText).join(' | ')} |`,
    `|${headerCells.map((cell) => alignSeparator(cell.attrs.align)).join('|')}|`,
    ...rows.slice(1).map((row) => `| ${row.content.content.map(cellText).join(' | ')} |`),
  ];
  return lines.join('\n');
};

const serializeBlocks = (node: ProseMirrorNode, indent: string, gap: string): string =>
  node.content.content.map((child) => serializeBlock(child, indent)).join(gap);

const serializeListItem = (item: ProseMirrorNode, prefix: string, continuation: string): string => {
  const [first, ...rest] = item.content.content;
  const head = first === undefined ? prefix.trimEnd() : serializeBlock(first, prefix);
  const tail = rest.map((child) => serializeBlock(child, continuation));
  return [head, ...tail].join('\n');
};

function serializeBlock(node: ProseMirrorNode, indent: string): string {
  switch (node.type.name) {
    case 'paragraph':
      return `${indent}${inlineText(node)}`;
    case 'heading': {
      const level = Number(node.attrs.level);
      return `${indent}${HEADING_PREFIX[level]}${inlineText(node)}`;
    }
    case 'blockquote':
      return serializeBlocks(node, '', '\n\n')
        .split('\n')
        .map((line) => `${indent}${line === '' ? '>' : `> ${line}`}`)
        .join('\n');
    case 'bullet_list':
      return node.content.content
        .map((item) => serializeListItem(item, `${indent}- `, `${indent}    `))
        .join('\n');
    case 'ordered_list': {
      const order = Number(node.attrs.order);
      return node.content.content
        .map((item, i) => serializeListItem(item, `${indent}${order + i}. `, `${indent}    `))
        .join('\n');
    }
    case 'task_list':
      return node.content.content
        .map((item) =>
          serializeListItem(
            item,
            `${indent}- [${item.attrs.checked ? 'x' : ' '}] `,
            `${indent}    `,
          ),
        )
        .join('\n');
    case 'code_block': {
      const content = node.textContent;
      const fence = fenceOf(content);
      return [
        `${indent}${fence}${String(node.attrs.language)}`,
        ...content.split('\n').map((line) => `${indent}${line}`),
        `${indent}${fence}`,
      ].join('\n');
    }
    case 'horizontal_rule':
      return `${indent}---`;
    case 'table':
      return `${indent}${serializeTable(node)}`;
    default:
      return '';
  }
}

export function serializeMarkdown(doc: ProseMirrorNode): string {
  const only = doc.content.childCount === 1 ? doc.content.child(0) : null;
  if (only?.type.name === 'paragraph' && only.content.size === 0) return '';
  return `${serializeBlocks(doc, '', '\n\n')}\n`;
}
