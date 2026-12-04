import { useState } from 'react';
import { FilePlus, Files, FolderOpen, List, ListTree, RefreshCw, Search } from 'lucide-react';
import type { OutlineHeading } from '../types';
import { useAppStore } from '../store/appStore';
import { FileTree } from './FileTree';
import { OutlinePanel } from './OutlinePanel';
import { WorkspaceSearch } from './WorkspaceSearch';

export function Sidebar({ onSelectHeading }: { onSelectHeading: (heading: OutlineHeading) => void }) {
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
  } = useAppStore();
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
            Files
          </button>
          <button
            type="button"
            className={`sidebar-tab${sidebarTab === 'outline' ? ' active' : ''}`}
            onClick={() => setSidebarTab('outline')}
          >
            <ListTree size={14} />
            Outline
          </button>
          <button
            type="button"
            className={`sidebar-tab${sidebarTab === 'search' ? ' active' : ''}`}
            onClick={() => setSidebarTab('search')}
          >
            <Search size={14} />
            Search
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
            <button type="button" title="Open Folder" onClick={() => void openFolderDialog()}>
              <FolderOpen size={14} />
            </button>
            <button
              type="button"
              title="New File"
              onClick={() => {
                if (folderPath === null) return;
                const name = window.prompt('File name')?.trim();
                if (!name) return;
                void createWorkspaceFile(folderPath, name);
              }}
            >
              <FilePlus size={14} />
            </button>
            <button type="button" title="Refresh" onClick={() => void refreshFolder()}>
              <RefreshCw size={14} />
            </button>
            <button
              type="button"
              title={fileViewMode === 'tree' ? 'Tree view' : 'List view'}
              onClick={() => setFileViewMode(fileViewMode === 'tree' ? 'list' : 'tree')}
            >
              {fileViewMode === 'tree' ? <ListTree size={14} /> : <List size={14} />}
            </button>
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
              <option value="name:asc">name:asc</option>
              <option value="name:desc">name:desc</option>
              <option value="modified:desc">modified:desc</option>
              <option value="modified:asc">modified:asc</option>
            </select>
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
