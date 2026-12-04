import { DOMParser as PMDOMParser, Slice, type Node } from 'prosemirror-model';
import { Plugin, PluginKey, TextSelection } from 'prosemirror-state';
import { Decoration, DecorationSet } from 'prosemirror-view';
import type { EditorView } from 'prosemirror-view';
import { getMessages } from '../i18n';
import { parseMarkdown } from '../markdown/parser';
import { cleanPastedHtml, looksLikeMarkdown } from '../markdown/paste';
import { markdownSchema } from '../markdown/schema';
import { fsBridge } from '../services/fsBridge';
import { useAppStore } from '../store/appStore';
import type { FindOptions, FindStatus } from '../types';

export const focusModePluginKey = new PluginKey<boolean>('focusMode');

export function createFocusModePlugin(initialEnabled = false): Plugin {
  return new Plugin<boolean>({
    key: focusModePluginKey,
    state: {
      init: () => initialEnabled,
      apply(tr, value) {
        const meta: unknown = tr.getMeta(focusModePluginKey);
        return typeof meta === 'boolean' ? meta : value;
      },
    },
    props: {
      decorations(state) {
        if (!focusModePluginKey.getState(state)) return null;
        const $from = state.selection.$from;
        const active = $from.depth > 0 ? $from.before(1) : $from.pos;
        const decorations: Decoration[] = [];
        state.doc.forEach((node, offset) => {
          if (offset === active) return;
          decorations.push(
            Decoration.node(offset, offset + node.nodeSize, { class: 'ty-focus-dim' }),
          );
        });
        return decorations.length === 0 ? null : DecorationSet.create(state.doc, decorations);
      },
    },
  });
}

export interface FindPluginState {
  options: FindOptions | null;
  matches: Array<{ from: number; to: number }>;
  activeIndex: number;
}

export const findPluginKey = new PluginKey<FindPluginState>('findReplace');

function isFindPluginState(value: unknown): value is FindPluginState {
  if (typeof value !== 'object' || value === null) return false;
  if (!('matches' in value) || !Array.isArray(value.matches)) return false;
  if (!('activeIndex' in value) || typeof value.activeIndex !== 'number') return false;
  return 'options' in value;
}

function compileFind(options: FindOptions): RegExp | null {
  if (!options.query) return null;
  const source = options.useRegex
    ? options.query
    : options.query.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
  const body = options.wholeWord ? `\\b(?:${source})\\b` : source;
  try {
    return new RegExp(body, options.caseSensitive ? 'g' : 'gi');
  } catch {
    return null;
  }
}

function findMatches(doc: Node, options: FindOptions): Array<{ from: number; to: number }> {
  const pattern = compileFind(options);
  if (!pattern) return [];
  const matches: Array<{ from: number; to: number }> = [];
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return;
    const text = node.textBetween(0, node.content.size, '', '\ufffc');
    pattern.lastIndex = 0;
    let found = pattern.exec(text);
    while (found) {
      const textMatch = found[0];
      const index = found.index;
      if (textMatch === undefined || index === undefined) break;
      if (textMatch.length === 0) pattern.lastIndex = index + 1;
      else matches.push({ from: pos + 1 + index, to: pos + 1 + index + textMatch.length });
      found = pattern.exec(text);
    }
    return false;
  });
  return matches;
}

function findStatus(pluginState: FindPluginState): FindStatus {
  return {
    current: pluginState.matches.length === 0 ? 0 : pluginState.activeIndex + 1,
    total: pluginState.matches.length,
  };
}

function scrollMatchIntoView(view: EditorView, from: number): void {
  const activeEl = view.dom.querySelector('.ty-find-match-active');
  if (activeEl instanceof HTMLElement) {
    activeEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
    return;
  }
  const $pos = view.state.doc.resolve(from);
  if ($pos.depth > 0) {
    const dom = view.nodeDOM($pos.before($pos.depth));
    if (dom instanceof HTMLElement) dom.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
}

function revealFind(view: EditorView, pluginState: FindPluginState): void {
  const match = pluginState.matches[pluginState.activeIndex];
  const tr = view.state.tr.setMeta(findPluginKey, pluginState);
  if (match) tr.setSelection(TextSelection.create(tr.doc, match.from, match.to));
  view.dispatch(tr);
  if (match) scrollMatchIntoView(view, match.from);
}

export function createFindPlugin(): Plugin {
  return new Plugin<FindPluginState>({
    key: findPluginKey,
    state: {
      init: (): FindPluginState => ({ options: null, matches: [], activeIndex: 0 }),
      apply(tr, prev) {
        const meta: unknown = tr.getMeta(findPluginKey);
        if (isFindPluginState(meta)) return meta;
        if (!tr.docChanged || !prev.options) return prev;
        const matches = findMatches(tr.doc, prev.options);
        return {
          options: prev.options,
          matches,
          activeIndex: matches.length === 0 ? 0 : Math.min(prev.activeIndex, matches.length - 1),
        };
      },
    },
    props: {
      decorations(state) {
        const pluginState = findPluginKey.getState(state);
        if (!pluginState || pluginState.matches.length === 0) return null;
        return DecorationSet.create(
          state.doc,
          pluginState.matches.map((match, index) =>
            Decoration.inline(match.from, match.to, {
              class:
                index === pluginState.activeIndex
                  ? 'ty-find-match ty-find-match-active'
                  : 'ty-find-match',
            }),
          ),
        );
      },
    },
  });
}

export function runFindInView(view: EditorView, options: FindOptions): FindStatus {
  const next: FindPluginState = {
    options,
    matches: findMatches(view.state.doc, options),
    activeIndex: 0,
  };
  revealFind(view, next);
  return findStatus(next);
}

export function stepFindInView(view: EditorView, delta: 1 | -1): FindStatus {
  const prev = findPluginKey.getState(view.state);
  if (!prev || prev.matches.length === 0) return { current: 0, total: 0 };
  const next: FindPluginState = {
    ...prev,
    activeIndex: (prev.activeIndex + delta + prev.matches.length) % prev.matches.length,
  };
  revealFind(view, next);
  return findStatus(next);
}

export function replaceCurrentInView(view: EditorView, replacement: string): FindStatus {
  const prev = findPluginKey.getState(view.state);
  if (!prev?.options || prev.matches.length === 0) return { current: 0, total: 0 };
  const current = prev.matches[prev.activeIndex];
  if (!current) return findStatus(prev);
  const tr = view.state.tr.insertText(replacement, current.from, current.to);
  const matches = findMatches(tr.doc, prev.options);
  const next: FindPluginState = {
    options: prev.options,
    matches,
    activeIndex: matches.length === 0 ? 0 : Math.min(prev.activeIndex, matches.length - 1),
  };
  const active = next.matches[next.activeIndex];
  if (active) tr.setSelection(TextSelection.create(tr.doc, active.from, active.to));
  tr.setMeta(findPluginKey, next);
  view.dispatch(tr);
  if (active) scrollMatchIntoView(view, active.from);
  return findStatus(next);
}

export function replaceAllInView(view: EditorView, replacement: string): number {
  const prev = findPluginKey.getState(view.state);
  if (!prev || prev.matches.length === 0) return 0;
  const tr = view.state.tr;
  for (let index = prev.matches.length - 1; index >= 0; index -= 1) {
    const match = prev.matches[index];
    if (!match) continue;
    tr.insertText(replacement, match.from, match.to);
  }
  const matches = prev.options ? findMatches(tr.doc, prev.options) : [];
  tr.setMeta(findPluginKey, { options: prev.options, matches, activeIndex: 0 });
  view.dispatch(tr);
  return prev.matches.length;
}

export function clearFindInView(view: EditorView): void {
  view.dispatch(
    view.state.tr.setMeta(findPluginKey, { options: null, matches: [], activeIndex: 0 }),
  );
}

function taskCheckbox(event: Event): HTMLInputElement | null {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || target.type !== 'checkbox') return null;
  const item = target.parentElement;
  if (!(item instanceof HTMLLIElement) || item.dataset.taskItem !== 'true') return null;
  return target;
}

function toggleTaskCheckbox(view: EditorView, input: HTMLInputElement): void {
  const item = input.parentElement;
  if (!(item instanceof HTMLElement)) return;
  const taskItem = markdownSchema.nodes.task_item;
  const pos = view.posAtDOM(item, 0);
  const $pos = view.state.doc.resolve(pos);
  let node = $pos.nodeAfter;
  let nodePos = pos;
  if (node?.type !== taskItem) {
    node = null;
    for (let depth = $pos.depth; depth > 0; depth -= 1) {
      if ($pos.node(depth).type !== taskItem) continue;
      node = $pos.node(depth);
      nodePos = $pos.before(depth);
      break;
    }
  }
  if (!node || node.type !== taskItem) return;
  view.dispatch(
    view.state.tr.setNodeMarkup(nodePos, undefined, {
      ...node.attrs,
      checked: !node.attrs.checked,
    }),
  );
}

function insertImageFiles(view: EditorView, files: File[], dropPos?: number): void {
  void (async () => {
    const { filePath, preferences, locale, showToast } = useAppStore.getState();
    const options = {
      docPath: filePath,
      action: preferences.imageInsertAction,
      customFolder: preferences.imageCustomFolder,
      useRelativePath: preferences.imageUseRelativePath,
      addDotSlash: preferences.imageAddDotSlash,
    };
    let pos = dropPos;
    try {
      for (const file of files) {
        const ext = file.type.split('/')[1]?.replace('jpeg', 'jpg') || 'png';
        const name = file.name || `image.${ext}`;
        const src = await fsBridge.saveImageAsset(
          options,
          name,
          new Uint8Array(await file.arrayBuffer()),
        );
        const image = markdownSchema.nodes.image.create({ src });
        if (pos === undefined) {
          view.dispatch(view.state.tr.replaceSelectionWith(image).scrollIntoView());
        } else {
          view.dispatch(view.state.tr.insert(pos, image).scrollIntoView());
          pos += image.nodeSize;
        }
      }
    } catch (error: unknown) {
      const raw = error instanceof Error ? error.message : String(error);
      showToast(
        raw === 'Please save the document first.' ? getMessages(locale).imageSaveDocFirst : raw,
      );
    }
  })();
}

let nextPastePlain = false;

function hasHtmlTags(html: string): boolean {
  return /<[a-z!/]/i.test(html);
}

function insertClipboardText(
  view: EditorView,
  plain: string,
  html: string,
  forcePlain: boolean,
): void {
  if (!forcePlain && plain !== '' && !hasHtmlTags(html) && looksLikeMarkdown(plain)) {
    const parsed = parseMarkdown(plain);
    const only = parsed.childCount === 1 ? parsed.firstChild : null;
    const content = only !== null && only.type.name === 'paragraph' ? only.content : parsed.content;
    view.dispatch(view.state.tr.replaceSelection(new Slice(content, 0, 0)).scrollIntoView());
    return;
  }
  if (!forcePlain && hasHtmlTags(html)) {
    const body = new DOMParser().parseFromString(cleanPastedHtml(html), 'text/html').body;
    const slice = PMDOMParser.fromSchema(markdownSchema).parseSlice(body);
    view.dispatch(view.state.tr.replaceSelection(slice).scrollIntoView());
    return;
  }
  if (plain === '') return;
  view.dispatch(view.state.tr.insertText(plain).scrollIntoView());
}

async function readClipboard(forcePlain: boolean): Promise<{ plain: string; html: string }> {
  if (forcePlain) return { plain: await navigator.clipboard.readText(), html: '' };
  try {
    const items = await navigator.clipboard.read();
    let plain = '';
    let html = '';
    for (const item of items) {
      if (item.types.includes('text/plain')) {
        plain = await (await item.getType('text/plain')).text();
      }
      if (item.types.includes('text/html')) {
        html = await (await item.getType('text/html')).text();
      }
    }
    return { plain, html };
  } catch {
    return { plain: await navigator.clipboard.readText(), html: '' };
  }
}

export function createEditorInteractionPlugin(): Plugin {
  return new Plugin({
    view(editorView) {
      const onPaste = (event: Event) => {
        const forcePlain = event.type === 'ty-paste-plain';
        void readClipboard(forcePlain).then(({ plain, html }) => {
          insertClipboardText(editorView, plain, html, forcePlain);
          editorView.focus();
        });
      };
      editorView.dom.addEventListener('ty-paste-plain', onPaste);
      editorView.dom.addEventListener('ty-paste', onPaste);
      return {
        destroy() {
          editorView.dom.removeEventListener('ty-paste-plain', onPaste);
          editorView.dom.removeEventListener('ty-paste', onPaste);
        },
      };
    },
    props: {
      transformPastedHTML: cleanPastedHtml,
      handleKeyDown(_view, event) {
        if (event.key.toLowerCase() === 'v' && (event.metaKey || event.ctrlKey) && event.shiftKey) {
          nextPastePlain = true;
        }
        return false;
      },
      handlePaste(view, event) {
        const data = event.clipboardData;
        const items = data?.items;
        if (items) {
          const files: File[] = [];
          for (let i = 0; i < items.length; i += 1) {
            const item = items[i];
            if (!item || !item.type.startsWith('image/')) continue;
            const file = item.getAsFile();
            if (file) files.push(file);
          }
          if (files.length > 0) {
            nextPastePlain = false;
            event.preventDefault();
            insertImageFiles(view, files);
            return true;
          }
        }
        const plain = data?.getData('text/plain') ?? '';
        if (nextPastePlain) {
          nextPastePlain = false;
          event.preventDefault();
          insertClipboardText(view, plain, '', true);
          return true;
        }
        const html = data?.getData('text/html') ?? '';
        if (plain !== '' && !hasHtmlTags(html) && looksLikeMarkdown(plain)) {
          event.preventDefault();
          insertClipboardText(view, plain, '', false);
          return true;
        }
        return false;
      },
      handleDrop(view, event) {
        const dropped = event.dataTransfer?.files;
        if (!dropped || dropped.length === 0) return false;
        const files = [...dropped].filter((file) => file.type.startsWith('image/'));
        if (files.length === 0) return false;
        event.preventDefault();
        const pos =
          view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos ??
          view.state.selection.from;
        insertImageFiles(view, files, pos);
        return true;
      },
      handleDOMEvents: {
        mousedown(view, event) {
          const input = taskCheckbox(event);
          if (!input || !view.dom.contains(input)) return false;
          event.preventDefault();
          return true;
        },
        click(view, event) {
          const input = taskCheckbox(event);
          if (input) {
            event.preventDefault();
            toggleTaskCheckbox(view, input);
            return true;
          }
          if (!event.metaKey && !event.ctrlKey) return false;
          const target = event.target;
          if (!(target instanceof Element) || !view.dom.contains(target)) return false;
          const anchor = target.closest('a[href]');
          if (!(anchor instanceof HTMLAnchorElement)) return false;
          const href = anchor.getAttribute('href');
          if (!href) return false;
          event.preventDefault();
          void fsBridge.openExternalUrl(href);
          return true;
        },
      },
    },
  });
}
