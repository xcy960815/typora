import { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  File,
  FilePlus,
  Folder,
  FolderOpen,
  FolderPlus,
  Pencil,
  Trash2,
} from 'lucide-react';
import { getMessages } from '../i18n';
import type { FileEntry, FileSortBy, SortOrder } from '../types';
import { useAppStore } from '../store/appStore';

function compareEntries(a: FileEntry, b: FileEntry, by: FileSortBy, order: SortOrder): number {
  const raw = by === 'name' ? a.name.localeCompare(b.name) : a.modifiedMs - b.modifiedMs;
  return order === 'asc' ? raw : -raw;
}

function sortTreeLevel(entries: FileEntry[], by: FileSortBy, order: SortOrder): FileEntry[] {
  return [
    ...entries.filter((entry) => entry.isDir).sort((a, b) => compareEntries(a, b, by, order)),
    ...entries.filter((entry) => !entry.isDir).sort((a, b) => compareEntries(a, b, by, order)),
  ];
}

function flattenFiles(entries: FileEntry[]): FileEntry[] {
  const files: FileEntry[] = [];
  for (const entry of entries) {
    if (entry.isDir) files.push(...flattenFiles(entry.children ?? []));
    else files.push(entry);
  }
  return files;
}

export function FileTree() {
  const {
    folderPath,
    fileTree,
    filePath,
    fileViewMode,
    fileSortBy,
    fileSortOrder,
    openFile,
    openFolderDialog,
    createWorkspaceFile,
    createWorkspaceDir,
    renameWorkspacePath,
    deleteWorkspacePath,
    locale,
  } = useAppStore();
  const m = getMessages(locale);
  const [expanded, setExpanded] = useState(() => new Set(fileTree.filter((entry) => entry.isDir).map((entry) => entry.path)));
  const [seededPath, setSeededPath] = useState(folderPath);
  const [renamingPath, setRenamingPath] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  if (folderPath !== seededPath) {
    setSeededPath(folderPath);
    setExpanded(new Set(fileTree.filter((entry) => entry.isDir).map((entry) => entry.path)));
  }

  if (folderPath === null && fileTree.length === 0) {
    return (
      <div className="sidebar-empty">
        <p>{m.noFolderOpened}</p>
        <button type="button" onClick={() => void openFolderDialog()}>
          {m.openFolderEllipsis}
        </button>
      </div>
    );
  }

  const startRename = (entry: FileEntry) => {
    setRenamingPath(entry.path);
    setRenameValue(entry.name);
  };

  const commitRename = (path: string) => {
    const name = renameValue.trim();
    setRenamingPath(null);
    if (!name) return;
    void renameWorkspacePath(path, name);
  };

  const renderActions = (entry: FileEntry) => (
    <span className="file-row-actions">
      {entry.isDir ? (
        <>
          <button
            type="button"
            title={m.newFile}
            onClick={(e) => {
              e.stopPropagation();
              const name = window.prompt(m.promptFileName)?.trim();
              if (!name) return;
              void createWorkspaceFile(entry.path, name);
            }}
          >
            <FilePlus size={14} />
          </button>
          <button
            type="button"
            title={m.newFolder}
            onClick={(e) => {
              e.stopPropagation();
              const name = window.prompt(m.promptFolderName)?.trim();
              if (!name) return;
              void createWorkspaceDir(entry.path, name);
            }}
          >
            <FolderPlus size={14} />
          </button>
        </>
      ) : null}
      <button
        type="button"
        title={m.rename}
        onClick={(e) => {
          e.stopPropagation();
          startRename(entry);
        }}
      >
        <Pencil size={14} />
      </button>
      <button
        type="button"
        title={m.delete}
        onClick={(e) => {
          e.stopPropagation();
          if (!window.confirm(m.confirmDelete(entry.name))) return;
          void deleteWorkspacePath(entry.path);
        }}
      >
        <Trash2 size={14} />
      </button>
    </span>
  );

  const renderRow = (entry: FileEntry, paddingLeft?: number) => {
    const renaming = renamingPath === entry.path;
    return (
      <div
        className={`file-tree-row${filePath === entry.path ? ' active' : ''}`}
        style={paddingLeft === undefined ? undefined : { paddingLeft }}
        onClick={() => {
          if (renaming) return;
          if (entry.isDir) {
            setExpanded((prev) => {
              const next = new Set(prev);
              if (next.has(entry.path)) next.delete(entry.path);
              else next.add(entry.path);
              return next;
            });
            return;
          }
          void openFile(entry.path);
        }}
      >
        {entry.isDir ? (
          expanded.has(entry.path) ? (
            <>
              <ChevronDown size={14} />
              <FolderOpen size={14} />
            </>
          ) : (
            <>
              <ChevronRight size={14} />
              <Folder size={14} />
            </>
          )
        ) : (
          <File size={14} />
        )}
        {renaming ? (
          <input
            className="inline-rename-input"
            value={renameValue}
            autoFocus
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => setRenameValue(e.target.value)}
            onBlur={() => setRenamingPath(null)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitRename(entry.path);
              else if (e.key === 'Escape') setRenamingPath(null);
            }}
          />
        ) : (
          <>
            <span>{entry.name}</span>
            {renderActions(entry)}
          </>
        )}
      </div>
    );
  };

  const renderTree = (entries: FileEntry[], depth: number) =>
    sortTreeLevel(entries, fileSortBy, fileSortOrder).map((entry) => (
      <div key={entry.path} className="file-tree-item">
        {renderRow(entry, 8 + depth * 14)}
        {entry.isDir && expanded.has(entry.path) ? renderTree(entry.children ?? [], depth + 1) : null}
      </div>
    ));

  if (fileViewMode === 'list') {
    return (
      <>
        {flattenFiles(fileTree)
          .sort((a, b) => compareEntries(a, b, fileSortBy, fileSortOrder))
          .map((entry) => (
            <div key={entry.path} className="file-tree-item">
              {renderRow(entry)}
            </div>
          ))}
      </>
    );
  }

  return <>{renderTree(fileTree, 0)}</>;
}
