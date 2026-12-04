import { useState } from 'react';
import { getMessages } from '../i18n';
import type { FileEntry } from '../types';
import { useAppStore } from '../store/appStore';

function flattenFiles(entries: FileEntry[]): FileEntry[] {
  const files: FileEntry[] = [];
  for (const entry of entries) {
    if (entry.isDir) files.push(...flattenFiles(entry.children ?? []));
    else files.push(entry);
  }
  return files;
}

export function QuickOpenModal() {
  const quickOpenVisible = useAppStore((state) => state.quickOpenVisible);
  const setQuickOpenVisible = useAppStore((state) => state.setQuickOpenVisible);
  const fileTree = useAppStore((state) => state.fileTree);
  const recentFiles = useAppStore((state) => state.recentFiles);
  const openFile = useAppStore((state) => state.openFile);
  const locale = useAppStore((state) => state.locale);
  const m = getMessages(locale);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (!quickOpenVisible) return null;

  const seen = new Set<string>();
  const merged: string[] = [];
  for (const file of flattenFiles(fileTree)) {
    if (seen.has(file.path)) continue;
    seen.add(file.path);
    merged.push(file.path);
  }
  for (const path of recentFiles) {
    if (seen.has(path)) continue;
    seen.add(path);
    merged.push(path);
  }
  const needle = query.toLowerCase();
  const items = merged
    .filter((path) => {
      if (needle === '') return true;
      const name = path.slice(path.lastIndexOf('/') + 1).toLowerCase();
      return name.includes(needle) || path.toLowerCase().includes(needle);
    })
    .slice(0, 50);

  const openSelected = (path: string) => {
    void openFile(path);
    setQuickOpenVisible(false);
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/32 flex items-start justify-center pt-[12vh] print:hidden"
      onClick={() => setQuickOpenVisible(false)}
    >
      <div
        className="flex flex-col w-full max-w-[560px] max-h-[60vh] bg-panel border border-border rounded-[10px] shadow-panel overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          autoFocus
          value={query}
          placeholder={m.quickOpenPlaceholder}
          className="text-sm py-3 px-3.5 bg-transparent border-b border-border outline-none"
          onChange={(e) => {
            setQuery(e.target.value);
            setSelectedIndex(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              if (items.length === 0) return;
              setSelectedIndex((index) => (index + 1) % items.length);
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              if (items.length === 0) return;
              setSelectedIndex((index) => (index - 1 + items.length) % items.length);
            } else if (e.key === 'Enter') {
              e.preventDefault();
              const path = items[selectedIndex];
              if (path === undefined) return;
              openSelected(path);
            } else if (e.key === 'Escape') {
              e.preventDefault();
              setQuickOpenVisible(false);
            }
          }}
        />
        <div className="flex-1 min-h-0 overflow-y-auto p-1">
          {items.map((path, index) => (
            <button
              type="button"
              key={path}
              className={`flex flex-col gap-px w-full py-1.5 px-2.5 rounded-md text-left text-[13px] text-fg${index === selectedIndex ? ' bg-active-bg' : ''}`}
              onClick={() => openSelected(path)}
            >
              <span>{path.slice(path.lastIndexOf('/') + 1)}</span>
              <span className="text-[11px] text-muted truncate">{path}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
