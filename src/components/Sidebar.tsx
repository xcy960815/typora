import { useState } from 'react';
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
  } = useAppStore();
  const m = getMessages(locale);
  const [dragging, setDragging] = useState(false);

  if (!sidebarOpen) return null;

  return (
    <>
      <aside id="typora-sidebar" style={{ width: sidebarWidth }}>
        <div className="sidebar-tabs">
          <button
            type="button"
            className={`sidebar-tab${sidebarTab === 'files' ? ' active' : ''}`}
            onClick={() => setSidebarTab('files')}
          >
            <Files size={14} />
            {m.tabFiles}
          </button>
          <button
            type="button"
            className={`sidebar-tab${sidebarTab === 'outline' ? ' active' : ''}`}
            onClick={() => setSidebarTab('outline')}
          >
            <ListTree size={14} />
            {m.tabOutline}
          </button>
          <button
            type="button"
            className={`sidebar-tab${sidebarTab === 'search' ? ' active' : ''}`}
            onClick={() => setSidebarTab('search')}
          >
            <Search size={14} />
            {m.tabSearch}
          </button>
        </div>
        <div className="sidebar-body">
          {sidebarTab === 'files' ? (
            <FileTree />
          ) : sidebarTab === 'outline' ? (
            <OutlinePanel onSelectHeading={onSelectHeading} />
          ) : (
            <WorkspaceSearch />
          )}
        </div>
        {sidebarTab === 'files' ? (
          <div className="sidebar-footer">
            <div className="sidebar-footer-actions">
              <button type="button" title={m.openFolder} onClick={() => void openFolderDialog()}>
                <FolderOpen size={14} />
              </button>
              <button
                type="button"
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
              <button type="button" title={m.refresh} onClick={() => void refreshFolder()}>
                <RefreshCw size={14} />
              </button>
              <button
                type="button"
                title={fileViewMode === 'tree' ? m.treeView : m.listView}
                onClick={() => setFileViewMode(fileViewMode === 'tree' ? 'list' : 'tree')}
              >
                {fileViewMode === 'tree' ? <ListTree size={14} /> : <List size={14} />}
              </button>
            </div>
            <div className="sidebar-sort-wrap">
              <select
                className="sidebar-footer-select"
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
              <ChevronDown size={12} className="sidebar-sort-chevron" />
            </div>
          </div>
        ) : null}
      </aside>
      <div
        id="typora-sidebar-resizer"
        className={dragging ? 'dragging' : undefined}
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
    </>
  );
}
