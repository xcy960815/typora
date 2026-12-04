import { invoke } from '@tauri-apps/api/core';
import { create } from 'zustand';
import { getMessages, WELCOME_MARKDOWN } from '../i18n';
import type {
  AppPreferences,
  DocumentStats,
  EditorMode,
  FileEntry,
  FileSortBy,
  FileViewMode,
  Locale,
  OutlineHeading,
  SidebarTab,
  SortOrder,
  ThemeName,
} from '../types';
import { fsBridge } from '../services/fsBridge';
import { extractOutlineFromMarkdown } from '../markdown/outline';
import { computeDocumentStats } from '../markdown/stats';

const PREFS_KEY = 'typora_prefs_v2';
const LEGACY_PREFS_KEY = 'typora_prefs_v1';

interface StoredPrefs {
  theme: ThemeName;
  sidebarWidth: number;
  fileViewMode: FileViewMode;
  fileSortBy: FileSortBy;
  fileSortOrder: SortOrder;
  recentFiles: string[];
  locale: Locale;
  focusMode: boolean;
  typewriterMode: boolean;
  preferences: AppPreferences;
}

const DEFAULT_PREFS: StoredPrefs = {
  theme: 'github',
  sidebarWidth: 260,
  fileViewMode: 'list',
  fileSortBy: 'modified',
  fileSortOrder: 'desc',
  recentFiles: [],
  locale: 'zh-CN',
  focusMode: false,
  typewriterMode: false,
  preferences: {
    fontSize: 0,
    editorMaxWidth: 860,
    autoSave: false,
    autoReload: true,
    imageInsertAction: 'copy-assets',
    imageCustomFolder: './${filename}.assets',
    imageUseRelativePath: true,
    imageAddDotSlash: true,
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function loadPrefs(): StoredPrefs {
  const raw = localStorage.getItem(PREFS_KEY);
  const legacyRaw = raw === null ? localStorage.getItem(LEGACY_PREFS_KEY) : null;
  const source = raw ?? legacyRaw;
  if (source === null) return DEFAULT_PREFS;
  let parsed: unknown;
  try {
    parsed = JSON.parse(source);
  } catch {
    return DEFAULT_PREFS;
  }
  if (!isRecord(parsed)) return DEFAULT_PREFS;
  const width = parsed.sidebarWidth;
  const recent = parsed.recentFiles;
  const fromV2 = raw !== null;
  const nested = parsed.preferences;
  const p = isRecord(nested) ? nested : {};
  const fontSize = p.fontSize;
  const editorMaxWidth = p.editorMaxWidth;
  const imageCustomFolder = p.imageCustomFolder;
  return {
    theme:
      parsed.theme === 'github' ||
      parsed.theme === 'night' ||
      parsed.theme === 'newsprint' ||
      parsed.theme === 'gothic' ||
      parsed.theme === 'pixyll' ||
      parsed.theme === 'whitey'
        ? parsed.theme
        : 'github',
    sidebarWidth:
      typeof width === 'number' && Number.isFinite(width)
        ? Math.min(480, Math.max(180, width))
        : 260,
    fileViewMode: fromV2 ? (parsed.fileViewMode === 'tree' ? 'tree' : 'list') : 'list',
    fileSortBy: fromV2 ? (parsed.fileSortBy === 'name' ? 'name' : 'modified') : 'modified',
    fileSortOrder: fromV2 ? (parsed.fileSortOrder === 'asc' ? 'asc' : 'desc') : 'desc',
    recentFiles: Array.isArray(recent)
      ? recent.filter((path): path is string => typeof path === 'string').slice(0, 15)
      : [],
    locale: parsed.locale === 'en' ? 'en' : 'zh-CN',
    focusMode: typeof parsed.focusMode === 'boolean' ? parsed.focusMode : false,
    typewriterMode: typeof parsed.typewriterMode === 'boolean' ? parsed.typewriterMode : false,
    preferences: {
      fontSize:
        typeof fontSize === 'number' && Number.isFinite(fontSize)
          ? fontSize === 0
            ? 0
            : Math.min(24, Math.max(12, Math.round(fontSize)))
          : 0,
      editorMaxWidth:
        typeof editorMaxWidth === 'number' && Number.isFinite(editorMaxWidth)
          ? Math.min(1200, Math.max(680, editorMaxWidth))
          : 860,
      autoSave: typeof p.autoSave === 'boolean' ? p.autoSave : false,
      autoReload: typeof p.autoReload === 'boolean' ? p.autoReload : true,
      imageInsertAction:
        p.imageInsertAction === 'none' ||
        p.imageInsertAction === 'copy-current' ||
        p.imageInsertAction === 'copy-assets' ||
        p.imageInsertAction === 'copy-filename-assets' ||
        p.imageInsertAction === 'copy-custom'
          ? p.imageInsertAction
          : 'copy-assets',
      imageCustomFolder:
        typeof imageCustomFolder === 'string' && imageCustomFolder !== ''
          ? imageCustomFolder
          : './${filename}.assets',
      imageUseRelativePath:
        typeof p.imageUseRelativePath === 'boolean' ? p.imageUseRelativePath : true,
      imageAddDotSlash: typeof p.imageAddDotSlash === 'boolean' ? p.imageAddDotSlash : true,
    },
  };
}

function persistPrefs(state: StoredPrefs): void {
  localStorage.setItem(
    PREFS_KEY,
    JSON.stringify({
      theme: state.theme,
      sidebarWidth: state.sidebarWidth,
      fileViewMode: state.fileViewMode,
      fileSortBy: state.fileSortBy,
      fileSortOrder: state.fileSortOrder,
      recentFiles: state.recentFiles,
      locale: state.locale,
      focusMode: state.focusMode,
      typewriterMode: state.typewriterMode,
      preferences: state.preferences,
    }),
  );
}

function fileNameOf(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1);
}

function joinUnder(dirPath: string, name: string): string {
  return dirPath === '/' ? `/${name}` : `${dirPath}/${name}`;
}

const prefs = loadPrefs();
const welcome = WELCOME_MARKDOWN[prefs.locale];

let toastTimer: ReturnType<typeof setTimeout> | undefined;

interface AppState {
  filePath: string | null;
  fileName: string;
  content: string;
  savedContent: string;
  isDirty: boolean;
  docVersion: number;
  folderPath: string | null;
  fileTree: FileEntry[];
  recentFiles: string[];
  editorMode: EditorMode;
  sidebarOpen: boolean;
  sidebarTab: SidebarTab;
  sidebarWidth: number;
  fileViewMode: FileViewMode;
  fileSortBy: FileSortBy;
  fileSortOrder: SortOrder;
  focusMode: boolean;
  typewriterMode: boolean;
  theme: ThemeName;
  locale: Locale;
  zoom: number;
  findOpen: boolean;
  findReplaceMode: boolean;
  findInitialQuery: string;
  quickOpenVisible: boolean;
  outline: OutlineHeading[];
  stats: DocumentStats;
  toast: string | null;
  preferences: AppPreferences;
  preferencesOpen: boolean;
  updateDocumentContent: (content: string, outline: OutlineHeading[], stats: DocumentStats) => void;
  updateSelectionStats: (selectionText: string) => void;
  openFile: (path: string) => Promise<void>;
  openFileDialog: () => Promise<void>;
  openFolder: (path: string) => Promise<void>;
  openFolderDialog: () => Promise<void>;
  newFile: () => void;
  saveFile: () => Promise<void>;
  saveFileAs: () => Promise<void>;
  refreshFolder: () => Promise<void>;
  createWorkspaceFile: (dirPath: string, name: string) => Promise<void>;
  createWorkspaceDir: (dirPath: string, name: string) => Promise<void>;
  renameWorkspacePath: (oldPath: string, newName: string) => Promise<void>;
  deleteWorkspacePath: (path: string) => Promise<void>;
  setEditorMode: (mode: EditorMode) => void;
  toggleSidebar: () => void;
  setSidebarTab: (tab: SidebarTab) => void;
  setSidebarWidth: (width: number) => void;
  setFileViewMode: (mode: FileViewMode) => void;
  setFileSort: (by: FileSortBy, order: SortOrder) => void;
  toggleFocusMode: () => void;
  toggleTypewriterMode: () => void;
  setTheme: (theme: ThemeName) => void;
  setLocale: (locale: Locale) => void;
  setZoom: (zoom: number) => void;
  openFind: (replaceMode: boolean, initialQuery?: string) => void;
  closeFind: () => void;
  setQuickOpenVisible: (visible: boolean) => void;
  setPreferencesOpen: (open: boolean) => void;
  updatePreferences: (patch: Partial<AppPreferences>) => void;
  showToast: (message: string) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  filePath: null,
  fileName: getMessages(prefs.locale).untitled,
  content: welcome,
  savedContent: welcome,
  isDirty: false,
  docVersion: 0,
  folderPath: null,
  fileTree: [],
  recentFiles: prefs.recentFiles,
  editorMode: 'wysiwyg',
  sidebarOpen: true,
  sidebarTab: 'files',
  sidebarWidth: prefs.sidebarWidth,
  fileViewMode: prefs.fileViewMode,
  fileSortBy: prefs.fileSortBy,
  fileSortOrder: prefs.fileSortOrder,
  focusMode: prefs.focusMode,
  typewriterMode: prefs.typewriterMode,
  theme: prefs.theme,
  locale: prefs.locale,
  zoom: 100,
  findOpen: false,
  findReplaceMode: false,
  findInitialQuery: '',
  quickOpenVisible: false,
  outline: extractOutlineFromMarkdown(welcome),
  stats: computeDocumentStats(welcome),
  toast: null,
  preferences: prefs.preferences,
  preferencesOpen: false,

  updateDocumentContent: (content, outline, stats) =>
    set((state) => ({
      content,
      outline,
      stats,
      isDirty: content !== state.savedContent,
    })),

  updateSelectionStats: (selectionText) => {
    const counted = computeDocumentStats(selectionText);
    set((state) => ({
      stats: {
        ...state.stats,
        selectionWords: counted.words,
        selectionChars: counted.chars,
      },
    }));
  },

  openFile: async (path) => {
    if (get().isDirty && !window.confirm(getMessages(get().locale).discardChanges)) return;
    const content = await fsBridge.readTextFile(path);
    const recentFiles = [path, ...get().recentFiles.filter((item) => item !== path)].slice(0, 15);
    set((state) => ({
      filePath: path,
      fileName: fileNameOf(path),
      content,
      savedContent: content,
      isDirty: false,
      docVersion: state.docVersion + 1,
      outline: extractOutlineFromMarkdown(content),
      stats: computeDocumentStats(content),
      recentFiles,
    }));
    persistPrefs(get());
  },

  openFileDialog: async () => {
    const path = await fsBridge.openFileDialog();
    if (path === null) return;
    await get().openFile(path);
  },

  openFolder: async (path) => {
    const fileTree = await fsBridge.listDirectoryTree(path);
    set({ folderPath: path, fileTree, sidebarOpen: true, sidebarTab: 'files' });
  },

  openFolderDialog: async () => {
    const path = await fsBridge.openFolderDialog();
    if (path === null) return;
    await get().openFolder(path);
  },

  newFile: () => {
    if (get().isDirty && !window.confirm(getMessages(get().locale).discardChanges)) return;
    set((state) => ({
      filePath: null,
      fileName: getMessages(get().locale).untitled,
      content: '',
      savedContent: '',
      isDirty: false,
      docVersion: state.docVersion + 1,
      outline: [],
      stats: computeDocumentStats(''),
    }));
  },

  saveFile: async () => {
    const { filePath, content, fileName } = get();
    if (filePath !== null) {
      await fsBridge.writeTextFile(filePath, content);
      set({ savedContent: content, isDirty: false });
      get().showToast(getMessages(get().locale).saved);
      return;
    }
    if (fsBridge.isTauri()) {
      await get().saveFileAs();
      return;
    }
    const name = fileName.endsWith('.md') ? fileName : `${fileName}.md`;
    const path = `/${name}`;
    await fsBridge.writeTextFile(path, content);
    set({ filePath: path, fileName: name, savedContent: content, isDirty: false });
    get().showToast(getMessages(get().locale).saved);
    await get().refreshFolder();
  },

  saveFileAs: async () => {
    const { content, fileName } = get();
    const defaultName = fileName.endsWith('.md') ? fileName : `${fileName}.md`;
    const path = fsBridge.isTauri()
      ? await fsBridge.saveFileDialog(defaultName)
      : window.prompt(getMessages(get().locale).saveAs, defaultName);
    if (path === null) return;
    await fsBridge.writeTextFile(path, content);
    set({
      filePath: path,
      fileName: fileNameOf(path),
      savedContent: content,
      isDirty: false,
    });
    get().showToast(getMessages(get().locale).saved);
    await get().refreshFolder();
  },

  refreshFolder: async () => {
    const { folderPath } = get();
    if (folderPath === null) return;
    set({ fileTree: await fsBridge.listDirectoryTree(folderPath) });
  },

  createWorkspaceFile: async (dirPath, name) => {
    await fsBridge.createFile(joinUnder(dirPath, name));
    await get().refreshFolder();
  },

  createWorkspaceDir: async (dirPath, name) => {
    await fsBridge.createDirectory(joinUnder(dirPath, name));
    await get().refreshFolder();
  },

  renameWorkspacePath: async (oldPath, newName) => {
    const slash = oldPath.lastIndexOf('/');
    const newPath = joinUnder(slash <= 0 ? '/' : oldPath.slice(0, slash), newName);
    await fsBridge.renamePath(oldPath, newPath);
    const { filePath } = get();
    if (filePath === oldPath) set({ filePath: newPath, fileName: newName });
    else if (filePath !== null && filePath.startsWith(oldPath + '/')) {
      set({ filePath: newPath + filePath.slice(oldPath.length) });
    }
    await get().refreshFolder();
  },

  deleteWorkspacePath: async (path) => {
    await fsBridge.deletePath(path);
    const { filePath } = get();
    if (filePath === path || (filePath !== null && filePath.startsWith(path + '/'))) {
      set({ filePath: null, fileName: getMessages(get().locale).untitled });
    }
    await get().refreshFolder();
  },

  setEditorMode: (mode) =>
    set((state) => ({
      editorMode: mode,
      docVersion: state.docVersion + 1,
      outline: extractOutlineFromMarkdown(state.content),
    })),

  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarTab: (tab) => set({ sidebarTab: tab }),
  setSidebarWidth: (width) => {
    set({ sidebarWidth: Math.min(480, Math.max(180, width)) });
    persistPrefs(get());
  },
  setFileViewMode: (mode) => {
    set({ fileViewMode: mode });
    persistPrefs(get());
  },
  setFileSort: (by, order) => {
    set({ fileSortBy: by, fileSortOrder: order });
    persistPrefs(get());
  },
  toggleFocusMode: () => {
    set((state) => ({ focusMode: !state.focusMode }));
    persistPrefs(get());
  },
  toggleTypewriterMode: () => {
    set((state) => ({ typewriterMode: !state.typewriterMode }));
    persistPrefs(get());
  },
  setTheme: (theme) => {
    set({ theme });
    persistPrefs(get());
  },
  setLocale: (locale) => {
    const { locale: prevLocale, filePath, isDirty, content, docVersion } = get();
    if (filePath === null && !isDirty && content === WELCOME_MARKDOWN[prevLocale]) {
      const next = WELCOME_MARKDOWN[locale];
      set({
        locale,
        fileName: getMessages(locale).untitled,
        content: next,
        savedContent: next,
        outline: extractOutlineFromMarkdown(next),
        stats: computeDocumentStats(next),
        docVersion: docVersion + 1,
      });
    } else {
      set({ locale, ...(filePath === null ? { fileName: getMessages(locale).untitled } : {}) });
    }
    persistPrefs(get());
    if (fsBridge.isTauri()) void invoke('set_menu_locale', { locale });
  },
  setZoom: (zoom) => set({ zoom: Math.min(200, Math.max(60, zoom)) }),
  openFind: (replaceMode, initialQuery = '') =>
    set({ findOpen: true, findReplaceMode: replaceMode, findInitialQuery: initialQuery }),
  closeFind: () => set({ findOpen: false, findReplaceMode: false, findInitialQuery: '' }),
  setQuickOpenVisible: (visible) => set({ quickOpenVisible: visible }),
  setPreferencesOpen: (open) => set({ preferencesOpen: open }),
  updatePreferences: (patch) => {
    set((state) => ({ preferences: { ...state.preferences, ...patch } }));
    persistPrefs(get());
  },
  showToast: (message) => {
    if (toastTimer !== undefined) clearTimeout(toastTimer);
    set({ toast: message });
    toastTimer = setTimeout(() => {
      set({ toast: null });
      toastTimer = undefined;
    }, 2500);
  },
}));
