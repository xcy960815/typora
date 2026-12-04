import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Columns3,
  Minus,
  Plus,
  Rows3,
  Trash2,
} from 'lucide-react';
import type { EditorView } from 'prosemirror-view';
import { getMessages } from '../i18n';
import { useAppStore } from '../store/appStore';
import {
  addTableColAfter,
  addTableRowAfter,
  deleteTableCmd,
  deleteTableCol,
  deleteTableRow,
  setTableColAlign,
  type ActiveTableInfo,
} from './commands';

export function TableToolbar({
  view,
  tableInfo,
}: {
  view: EditorView | null;
  tableInfo: ActiveTableInfo | null;
}) {
  const locale = useAppStore((state) => state.locale);
  const m = getMessages(locale);
  if (!view || !tableInfo) return null;
  const dom = view.nodeDOM(tableInfo.pos);
  if (!(dom instanceof HTMLElement)) return null;
  const tableEl = dom instanceof HTMLTableElement ? dom : dom.querySelector('table');
  if (!(tableEl instanceof HTMLTableElement)) return null;
  const pane = tableEl.closest('#editor-pane');
  if (!(pane instanceof HTMLElement)) return null;
  const tableRect = tableEl.getBoundingClientRect();
  const paneRect = pane.getBoundingClientRect();
  const top = Math.max(4, tableRect.top - paneRect.top + pane.scrollTop - 36);
  const left = tableRect.left - paneRect.left;

  return (
    <div
      className="absolute z-30 flex items-center gap-0.5 py-1 px-1.5 bg-panel border border-border rounded-lg shadow-panel print:hidden"
      style={{ top, left }}
      onMouseDown={(e) => e.preventDefault()}
    >
      <button
        type="button"
        title={m.alignLeft}
        className={
          tableInfo.align === 'left'
            ? 'flex p-1 rounded-[5px] text-accent bg-active-bg'
            : 'flex p-1 rounded-[5px] text-muted hover:text-fg hover:bg-hover'
        }
        onClick={() => setTableColAlign('left')(view.state, view.dispatch, view)}
      >
        <AlignLeft size={14} />
      </button>
      <button
        type="button"
        title={m.alignCenter}
        className={
          tableInfo.align === 'center'
            ? 'flex p-1 rounded-[5px] text-accent bg-active-bg'
            : 'flex p-1 rounded-[5px] text-muted hover:text-fg hover:bg-hover'
        }
        onClick={() => setTableColAlign('center')(view.state, view.dispatch, view)}
      >
        <AlignCenter size={14} />
      </button>
      <button
        type="button"
        title={m.alignRight}
        className={
          tableInfo.align === 'right'
            ? 'flex p-1 rounded-[5px] text-accent bg-active-bg'
            : 'flex p-1 rounded-[5px] text-muted hover:text-fg hover:bg-hover'
        }
        onClick={() => setTableColAlign('right')(view.state, view.dispatch, view)}
      >
        <AlignRight size={14} />
      </button>
      <span className="w-px h-4 mx-[3px] bg-border" />
      <button
        type="button"
        title={m.addRow}
        className="flex p-1 rounded-[5px] text-muted hover:text-fg hover:bg-hover"
        onClick={() => addTableRowAfter(view.state, view.dispatch)}
      >
        <Rows3 size={14} />
        <Plus size={12} />
      </button>
      <button
        type="button"
        title={m.deleteRow}
        className="flex p-1 rounded-[5px] text-muted hover:text-fg hover:bg-hover"
        onClick={() => deleteTableRow(view.state, view.dispatch)}
      >
        <Rows3 size={14} />
        <Minus size={12} />
      </button>
      <button
        type="button"
        title={m.addCol}
        className="flex p-1 rounded-[5px] text-muted hover:text-fg hover:bg-hover"
        onClick={() => addTableColAfter(view.state, view.dispatch)}
      >
        <Columns3 size={14} />
        <Plus size={12} />
      </button>
      <button
        type="button"
        title={m.deleteCol}
        className="flex p-1 rounded-[5px] text-muted hover:text-fg hover:bg-hover"
        onClick={() => deleteTableCol(view.state, view.dispatch)}
      >
        <Columns3 size={14} />
        <Minus size={12} />
      </button>
      <button
        type="button"
        title={m.deleteTable}
        className="flex p-1 rounded-[5px] text-muted hover:text-fg hover:bg-hover"
        onClick={() => deleteTableCmd(view.state, view.dispatch)}
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}
