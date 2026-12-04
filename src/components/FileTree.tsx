import { useEffect, useState } from 'react';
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
import type { FileEntry, FileSortBy, Locale, SortOrder } from '../types';
import { useAppStore } from '../store/appStore';

function formatArticleDate(ms: number, locale: Locale): string {
  if (ms <= 0) return '';
  const date = new Date(ms);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dayMs = 86_400_000;
  if (ms >= startOfToday) return locale === 'en' ? 'Today' : '今天';
  if (ms >= startOfToday - dayMs) return locale === 'en' ? 'Yesterday' : '昨天';
  if (date.getFullYear() === now.getFullYear()) {
    return date.toLocaleDateString(locale === 'en' ? 'en-US' : 'zh-CN', {
      month: locale === 'en' ? 'short' : 'numeric',
      day: 'numeric',
    });
  }
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function splitFileName(name: string): { stem: string; ext: string } {
  const dot = name.lastIndexOf('.');
  if (dot <= 0) return { stem: name, ext: '' };
  return { stem: name.slice(0, dot), ext: name.slice(dot) };
}

function parentFolderName(entryPath: string, rootPath: string | null): string {
  const slash = entryPath.lastIndexOf('/');
  if (slash <= 0) return '';
  const dirPath = entryPath.slice(0, slash);
  const dirName = dirPath.slice(dirPath.lastIndexOf('/') + 1);
  if (dirName) return dirName;
  return rootPath ? rootPath.slice(rootPath.lastIndexOf('/') + 1) : '';
}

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

function ancestorDirs(filePath: string | null, folderPath: string | null): string[] {
  if (filePath === null || folderPath === null) return [];
  const prefix = folderPath + '/';
  if (!filePath.startsWith(prefix)) return [];
  const dirs: string[] = [];
  let cursor = folderPath.length;
  while (true) {
    const slash = filePath.indexOf('/', cursor + 1);
    if (slash < 0) break;
    dirs.push(filePath.slice(0, slash));
    cursor = slash;
  }
  return dirs;
}

export function FileTree() {
  const {
    folderPath,
    fileTree,
    filePath,
    fileViewMode,
    fileSortBy,
    fileSortOrder,
    recentFiles,
    recentFolders,
    openFile,
    openFolder,
    openFolderDialog,
    createWorkspaceFile,
    createWorkspaceDir,
    renameWorkspacePath,
    deleteWorkspacePath,
    locale,
  } = useAppStore();
  const m = getMessages(locale);
  const [expanded, setExpanded] = useState(
    () =>
      new Set([
        ...fileTree.filter((entry) => entry.isDir).map((entry) => entry.path),
        ...ancestorDirs(filePath, folderPath),
      ]),
  );
  const [seededPath, setSeededPath] = useState(folderPath);
  const [seededFile, setSeededFile] = useState(filePath);
  const [renamingPath, setRenamingPath] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  if (folderPath !== seededPath || filePath !== seededFile) {
    const folderChanged = folderPath !== seededPath;
    setSeededPath(folderPath);
    setSeededFile(filePath);
    setExpanded((prev) => {
      const next = folderChanged
        ? new Set(fileTree.filter((entry) => entry.isDir).map((entry) => entry.path))
        : new Set(prev);
      for (const dir of ancestorDirs(filePath, folderPath)) next.add(dir);
      return next;
    });
  }

  useEffect(() => {
    if (filePath === null) return;
    const el = document.querySelector(
      '#typora-sidebar .article-card.active, #typora-sidebar .file-tree-row.active',
    );
    if (el instanceof HTMLElement) el.scrollIntoView({ block: 'nearest' });
  }, [filePath, fileTree, fileViewMode]);

  if (folderPath === null && fileTree.length === 0) {
    return (
      <div className="sidebar-empty sidebar-empty-folder">
        <FolderOpen size={28} strokeWidth={1.5} className="sidebar-empty-icon" />
        <p className="sidebar-empty-text">{m.noFolderOpened}</p>
        <button type="button" className="sidebar-open-btn" onClick={() => void openFolderDialog()}>
          {m.openFolderEllipsis}
        </button>
        {recentFolders.length > 0 || recentFiles.length > 0 ? (
          <div className="recent-section">
            {recentFolders.length > 0 ? (
              <div className="recent-label">{m.recentFolders}</div>
            ) : null}
            {recentFolders.map((path) => (
              <button
                key={path}
                type="button"
                className="recent-item"
                title={path}
                onClick={() => void openFolder(path)}
              >
                <Folder size={13} />
                <span>{path.slice(path.lastIndexOf('/') + 1)}/</span>
              </button>
            ))}
            {recentFiles.length > 0 ? <div className="recent-label">{m.recentFiles}</div> : null}
            {recentFiles.map((path) => (
              <button
                key={path}
                type="button"
                className="recent-item"
                title={path}
                onClick={() => void openFile(path)}
              >
                <File size={13} />
                <span>{path.slice(path.lastIndexOf('/') + 1)}</span>
              </button>
            ))}
          </div>
        ) : null}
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
        onMouseDown={(e) => {
          if (e.button === 1) e.preventDefault();
        }}
        onAuxClick={(e) => {
          if (e.button !== 1 || renaming || entry.isDir) return;
          void openFile(entry.path, { inNewTab: true });
        }}
        onClick={(e) => {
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
          void openFile(entry.path, { inNewTab: e.metaKey || e.ctrlKey });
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
        {entry.isDir && expanded.has(entry.path)
          ? renderTree(entry.children ?? [], depth + 1)
          : null}
      </div>
    ));

  if (fileViewMode === 'list') {
    const files = flattenFiles(fileTree).sort((a, b) =>
      compareEntries(a, b, fileSortBy, fileSortOrder),
    );
    return (
      <div className="article-list">
        {files.map((entry) => {
          const renaming = renamingPath === entry.path;
          const active = filePath === entry.path;
          const { stem, ext } = splitFileName(entry.name);
          const folder = parentFolderName(entry.path, folderPath);
          const date = formatArticleDate(entry.modifiedMs, locale);
          return (
            <div
              key={entry.path}
              className={`article-card${active ? ' active' : ''}`}
              onMouseDown={(e) => {
                if (e.button === 1) e.preventDefault();
              }}
              onAuxClick={(e) => {
                if (e.button !== 1 || renaming) return;
                void openFile(entry.path, { inNewTab: true });
              }}
              onClick={(e) => {
                if (!renaming) void openFile(entry.path, { inNewTab: e.metaKey || e.ctrlKey });
              }}
            >
              <div className="article-card-meta">
                <span className="article-card-folder">{folder}</span>
                <span className="article-card-date">{date}</span>
              </div>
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
                <div className="article-card-title">
                  <span>{stem}</span>
                  {ext ? <span className="article-card-ext">{ext}</span> : null}
                </div>
              )}
              {entry.excerpt ? <div className="article-card-excerpt">{entry.excerpt}</div> : null}
              {!renaming ? (
                <span className="article-card-actions">
                  <button
                    type="button"
                    title={m.rename}
                    onClick={(e) => {
                      e.stopPropagation();
                      startRename(entry);
                    }}
                  >
                    <Pencil size={13} />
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
                    <Trash2 size={13} />
                  </button>
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
    );
  }

  return <>{renderTree(fileTree, 0)}</>;
}
