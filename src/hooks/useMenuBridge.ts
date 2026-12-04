import { useEffect, type RefObject } from 'react';
import { listen } from '@tauri-apps/api/event';
import { getMessages } from '../i18n';
import type { EditorHandle, MenuAction } from '../types';
import { exportHtmlFile, exportPdfFile } from '../services/exporter';
import { useAppStore } from '../store/appStore';
import { fsBridge } from '../services/fsBridge';

function isMenuAction(value: string): value is MenuAction {
  if (/^recent:(?:file|folder):\d+$/.test(value)) return true;
  switch (value) {
    case 'file:new':
    case 'file:new-tab':
    case 'file:close-tab':
    case 'file:new-window':
    case 'file:open':
    case 'file:open-folder':
    case 'file:save':
    case 'file:save-as':
    case 'file:quick-open':
    case 'file:export-html':
    case 'file:export-pdf':
    case 'recent:clear':
    case 'edit:undo':
    case 'edit:redo':
    case 'edit:find':
    case 'edit:find-replace':
    case 'para:h1':
    case 'para:h2':
    case 'para:h3':
    case 'para:h4':
    case 'para:h5':
    case 'para:h6':
    case 'para:paragraph':
    case 'para:heading-up':
    case 'para:heading-down':
    case 'para:blockquote':
    case 'para:bullet-list':
    case 'para:ordered-list':
    case 'para:task-list':
    case 'para:code-block':
    case 'para:table':
    case 'para:hr':
    case 'fmt:strong':
    case 'fmt:em':
    case 'fmt:underline':
    case 'fmt:code':
    case 'fmt:strike':
    case 'fmt:highlight':
    case 'fmt:link':
    case 'fmt:image':
    case 'fmt:clear':
    case 'view:toggle-sidebar':
    case 'view:outline':
    case 'view:files':
    case 'view:search':
    case 'view:source-mode':
    case 'view:focus-mode':
    case 'view:typewriter-mode':
    case 'view:zoom-in':
    case 'view:zoom-out':
    case 'view:zoom-reset':
    case 'theme:github':
    case 'theme:night':
    case 'theme:newsprint':
    case 'theme:gothic':
    case 'theme:pixyll':
    case 'theme:whitey':
    case 'app:preferences':
    case 'app:check-update':
    case 'webdav:config':
    case 'webdav:sync':
    case 'lang:zh-CN':
    case 'lang:en':
      return true;
    default:
      return false;
  }
}

export function useMenuBridge(editorRef: RefObject<EditorHandle | null>): void {
  useEffect(() => {
    const dispatchMenuAction = (action: MenuAction): void => {
      const store = useAppStore.getState();
      if (action.startsWith('recent:file:')) {
        const path = store.recentFiles[Number(action.slice('recent:file:'.length))];
        if (path !== undefined) void store.openFile(path);
        return;
      }
      if (action.startsWith('recent:folder:')) {
        const path = store.recentFolders[Number(action.slice('recent:folder:'.length))];
        if (path !== undefined) void store.openFolder(path);
        return;
      }
      switch (action) {
        case 'file:new':
          void store.newFile();
          return;
        case 'file:new-tab':
          store.newTab();
          return;
        case 'file:close-tab':
          void store.closeTab(store.activeTabId);
          return;
        case 'file:new-window':
          void fsBridge.createNewWindow();
          return;
        case 'file:export-html':
          void exportHtmlFile(store.fileName, store.content, store.theme).then((ok) => {
            if (ok) store.showToast(getMessages(useAppStore.getState().locale).exportedHtml);
          });
          return;
        case 'file:export-pdf':
          exportPdfFile();
          return;
        case 'recent:clear':
          store.clearRecentHistory();
          return;
        case 'file:open':
          void store.openFileDialog();
          return;
        case 'file:open-folder':
          void store.openFolderDialog();
          return;
        case 'file:save':
          void store.saveFile();
          return;
        case 'file:save-as':
          void store.saveFileAs();
          return;
        case 'file:quick-open':
          store.setQuickOpenVisible(true);
          return;
        case 'edit:find':
          store.openFind(false);
          return;
        case 'edit:find-replace':
          store.openFind(true);
          return;
        case 'view:toggle-sidebar':
          store.toggleSidebar();
          return;
        case 'view:outline':
          if (!store.sidebarOpen) store.toggleSidebar();
          store.setSidebarTab('outline');
          return;
        case 'view:files':
          if (!store.sidebarOpen) store.toggleSidebar();
          store.setSidebarTab('files');
          return;
        case 'view:search':
          if (!store.sidebarOpen) store.toggleSidebar();
          store.setSidebarTab('search');
          return;
        case 'view:source-mode':
          store.setEditorMode(store.editorMode === 'wysiwyg' ? 'source' : 'wysiwyg');
          return;
        case 'view:focus-mode':
          store.toggleFocusMode();
          return;
        case 'view:typewriter-mode':
          store.toggleTypewriterMode();
          return;
        case 'view:zoom-in':
          store.setZoom(store.zoom + 10);
          return;
        case 'view:zoom-out':
          store.setZoom(store.zoom - 10);
          return;
        case 'view:zoom-reset':
          store.setZoom(100);
          return;
        case 'theme:github':
          store.setTheme('github');
          return;
        case 'theme:night':
          store.setTheme('night');
          return;
        case 'theme:newsprint':
          store.setTheme('newsprint');
          return;
        case 'theme:gothic':
          store.setTheme('gothic');
          return;
        case 'theme:pixyll':
          store.setTheme('pixyll');
          return;
        case 'theme:whitey':
          store.setTheme('whitey');
          return;
        case 'app:preferences':
          store.setPreferencesOpen(true);
          return;
        case 'app:check-update':
          void store.checkForUpdates({ silent: false });
          return;
        case 'webdav:config':
          store.setWebdavModalOpen(true);
          return;
        case 'webdav:sync':
          void store.syncWebdav();
          return;
        case 'lang:zh-CN':
          store.setLocale('zh-CN');
          return;
        case 'lang:en':
          store.setLocale('en');
          return;
        case 'edit:undo':
        case 'edit:redo':
        case 'para:h1':
        case 'para:h2':
        case 'para:h3':
        case 'para:h4':
        case 'para:h5':
        case 'para:h6':
        case 'para:paragraph':
        case 'para:heading-up':
        case 'para:heading-down':
        case 'para:blockquote':
        case 'para:bullet-list':
        case 'para:ordered-list':
        case 'para:task-list':
        case 'para:code-block':
        case 'para:table':
        case 'para:hr':
        case 'fmt:strong':
        case 'fmt:em':
        case 'fmt:underline':
        case 'fmt:code':
        case 'fmt:strike':
        case 'fmt:highlight':
        case 'fmt:link':
        case 'fmt:image':
        case 'fmt:clear':
          editorRef.current?.runCommand(action);
      }
    };

    let cancelled = false;
    let unlisten: (() => void) | undefined;
    if (fsBridge.isTauri()) {
      void listen<string>('menu-action', (event) => {
        if (isMenuAction(event.payload)) dispatchMenuAction(event.payload);
      }).then((fn) => {
        if (cancelled) fn();
        else unlisten = fn;
      });
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F8') {
        e.preventDefault();
        dispatchMenuAction('view:focus-mode');
        return;
      }
      if (e.key === 'F9') {
        e.preventDefault();
        dispatchMenuAction('view:typewriter-mode');
        return;
      }
      if (!(e.metaKey || e.ctrlKey)) return;
      let action: MenuAction | undefined;
      if (e.code === 'KeyS') action = e.shiftKey ? 'file:save-as' : 'file:save';
      else if (e.code === 'KeyO') action = e.shiftKey ? 'file:open-folder' : 'file:open';
      else if (e.code === 'KeyN') action = e.shiftKey ? 'file:new-window' : 'file:new';
      else if (e.code === 'KeyT') action = 'file:new-tab';
      else if (e.code === 'KeyW') action = 'file:close-tab';
      else if (e.code === 'KeyP') action = 'file:quick-open';
      else if (e.code === 'KeyF') action = e.altKey ? 'edit:find-replace' : 'edit:find';
      else if (e.code === 'KeyL' && e.shiftKey) action = 'view:toggle-sidebar';
      else if (e.key === '/') action = 'view:source-mode';
      else if (e.key === ',') action = 'app:preferences';
      if (action === undefined) return;
      e.preventDefault();
      dispatchMenuAction(action);
    };

    // Tauri 下原生菜单已绑定加速键，重复监听 keydown 会双发命令
    if (!fsBridge.isTauri()) window.addEventListener('keydown', onKeyDown);
    return () => {
      cancelled = true;
      unlisten?.();
      if (!fsBridge.isTauri()) window.removeEventListener('keydown', onKeyDown);
    };
  }, [editorRef]);
}
