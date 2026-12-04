import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  FilePlus,
  Files,
  FolderOpen,
  List,
  ListTree,
  RefreshCw,
  Search,
} from 'lucide-react';
import { getMessages } from '../i18n';
import type { OutlineHeading } from '../types';
import { useAppStore } from '../store/appStore';
import { FileTree } from './FileTree';
import { OutlinePanel } from './OutlinePanel';
import { WorkspaceSearch } from './WorkspaceSearch';

export function Sidebar({
  onSelectHeading,
}: {
  onSelectHeading: (heading: OutlineHeading) => void;
}) {
  const {
    sidebarOpen,
    sidebarTab,
    sidebarWidth,
    folderPath,
    fileViewMode,
    fileSortBy,
    fileSortOrder,
    setSidebarTab,
    setSidebarWidth,
    openFolderDialog,
    createWorkspaceFile,
    refreshFolder,
    setFileViewMode,
    setFileSort,
    locale,
    webdav,
    setWebdavModalOpen,
    syncWebdav,
  } = useAppStore();
  const m = getMessages(locale);
  const [dragging, setDragging] = useState(false);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!el || !menu) return;
    const rect = el.getBoundingClientRect();
    const x = Math.max(4, Math.min(menu.x, window.innerWidth - rect.width - 4));
    const y = Math.max(4, Math.min(menu.y, window.innerHeight - rect.height - 4));
    if (x !== menu.x || y !== menu.y) setMenu({ x, y });
  }, [menu]);

  useEffect(() => {
    if (!sidebarOpen) setMenu(null);
  }, [sidebarOpen]);

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    const onPointer = (event: MouseEvent) => {
      const root = menuRef.current;
      if (root && event.target instanceof Node && root.contains(event.target)) return;
      close();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('scroll', close, true);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('scroll', close, true);
    };
  }, [menu]);

  if (!sidebarOpen) return null;

  const tabBtn =
    'flex-1 flex items-center justify-center gap-[5px] py-[5px] px-2 rounded-md text-xs';
  const footerIconBtn =
    'inline-flex items-center justify-center w-6 h-6 rounded-[5px] text-muted hover:bg-hover hover:text-fg';
  const contextItem =
    'flex items-center justify-between gap-4 w-full py-[5px] px-2 rounded-[5px] text-[13px] text-left text-fg hover:bg-hover';

  return (
    <>
      <aside
        id="typora-sidebar"
        className="flex flex-col min-w-[180px] max-w-[60vw] bg-sidebar border-r border-border overflow-hidden print:hidden"
        style={{ width: sidebarWidth }}
        onContextMenu={(event) => {
          event.preventDefault();
          setMenu({ x: event.clientX, y: event.clientY });
        }}
      >
        <div className="flex gap-0.5 py-1.5 px-2 border-b border-border">
          <button
            type="button"
            className={`${tabBtn} ${sidebarTab === 'files' ? 'bg-active-bg text-accent' : 'text-muted hover:bg-hover hover:text-fg'}`}
            onClick={() => setSidebarTab('files')}
          >
            <Files size={14} />
            {m.tabFiles}
          </button>
          <button
            type="button"
            className={`${tabBtn} ${sidebarTab === 'outline' ? 'bg-active-bg text-accent' : 'text-muted hover:bg-hover hover:text-fg'}`}
            onClick={() => setSidebarTab('outline')}
          >
            <ListTree size={14} />
            {m.tabOutline}
          </button>
          <button
            type="button"
            className={`${tabBtn} ${sidebarTab === 'search' ? 'bg-active-bg text-accent' : 'text-muted hover:bg-hover hover:text-fg'}`}
            onClick={() => setSidebarTab('search')}
          >
            <Search size={14} />
            {m.tabSearch}
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto p-1.5">
          {sidebarTab === 'files' ? (
            <FileTree />
          ) : sidebarTab === 'outline' ? (
            <OutlinePanel onSelectHeading={onSelectHeading} />
          ) : (
            <WorkspaceSearch />
          )}
        </div>
        {sidebarTab === 'files' ? (
          <div className="flex items-center justify-between gap-1.5 h-[34px] py-[5px] px-2 border-t border-border">
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                className={footerIconBtn}
                title={m.openFolder}
                onClick={() => void openFolderDialog()}
              >
                <FolderOpen size={14} />
              </button>
              <button
                type="button"
                className={footerIconBtn}
                title={m.newFile}
                onClick={() => {
                  if (folderPath === null) return;
                  const name = window.prompt(m.promptFileName)?.trim();
                  if (!name) return;
                  void createWorkspaceFile(folderPath, name);
                }}
              >
                <FilePlus size={14} />
              </button>
              <button
                type="button"
                className={footerIconBtn}
                title={m.refresh}
                onClick={() => void refreshFolder()}
              >
                <RefreshCw size={14} />
              </button>
              <button
                type="button"
                className={footerIconBtn}
                title={fileViewMode === 'tree' ? m.treeView : m.listView}
                onClick={() => setFileViewMode(fileViewMode === 'tree' ? 'list' : 'tree')}
              >
                {fileViewMode === 'tree' ? <ListTree size={14} /> : <List size={14} />}
              </button>
            </div>
            <div className="relative inline-flex items-center min-w-0 rounded-[5px] hover:bg-hover">
              <select
                className="appearance-none h-6 max-w-[124px] py-0 pr-[18px] pl-1.5 text-[11.5px] leading-6 text-muted bg-transparent border border-transparent rounded-[5px] cursor-pointer outline-none text-right truncate hover:text-fg hover:border-border focus:text-fg focus:border-border"
                value={`${fileSortBy}:${fileSortOrder}`}
                onChange={(e) => {
                  const value = e.target.value;
                  if (value === 'name:asc') setFileSort('name', 'asc');
                  else if (value === 'name:desc') setFileSort('name', 'desc');
                  else if (value === 'modified:desc') setFileSort('modified', 'desc');
                  else if (value === 'modified:asc') setFileSort('modified', 'asc');
                }}
              >
                <option value="name:asc">{m.sortNameAsc}</option>
                <option value="name:desc">{m.sortNameDesc}</option>
                <option value="modified:desc">{m.sortModDesc}</option>
                <option value="modified:asc">{m.sortModAsc}</option>
              </select>
              <ChevronDown
                size={12}
                className="absolute right-[5px] text-muted pointer-events-none"
              />
            </div>
          </div>
        ) : null}
      </aside>
      <div
        className={`w-1 shrink-0 cursor-col-resize print:hidden ${dragging ? 'bg-accent' : 'bg-transparent hover:bg-accent'}`}
        onMouseDown={(e) => {
          e.preventDefault();
          setDragging(true);
          const onMove = (ev: MouseEvent) => setSidebarWidth(ev.clientX);
          const onUp = () => {
            setDragging(false);
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
          };
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
        }}
      />
      {menu ? (
        <div
          ref={menuRef}
          className="fixed z-[80] min-w-[188px] p-1 bg-panel border border-border rounded-lg shadow-panel print:hidden"
          style={{ left: menu.x, top: menu.y }}
          onMouseDown={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            className={contextItem}
            onMouseDown={(event) => {
              event.preventDefault();
              setMenu(null);
              setWebdavModalOpen(true);
            }}
          >
            {m.webdavConfig}
          </button>
          {webdav.url.trim() !== '' ? (
            <button
              type="button"
              className={contextItem}
              onMouseDown={(event) => {
                event.preventDefault();
                setMenu(null);
                void syncWebdav();
              }}
            >
              {m.webdavSyncNow}
            </button>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
