import { useEffect, useRef } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { FindReplaceBar } from './components/FindReplaceBar';
import { PreferencesModal } from './components/PreferencesModal';
import { QuickOpenModal } from './components/QuickOpenModal';
import { Sidebar } from './components/Sidebar';
import { StatusBar } from './components/StatusBar';
import { SourceEditor } from './editor/SourceEditor';
import { WysiwygEditor } from './editor/WysiwygEditor';
import { useMenuBridge } from './hooks/useMenuBridge';
import { fsBridge } from './services/fsBridge';
import { useAppStore } from './store/appStore';
import type { EditorHandle } from './types';

export function App() {
  const theme = useAppStore((state) => state.theme);
  const locale = useAppStore((state) => state.locale);
  const fileName = useAppStore((state) => state.fileName);
  const isDirty = useAppStore((state) => state.isDirty);
  const editorMode = useAppStore((state) => state.editorMode);
  const zoom = useAppStore((state) => state.zoom);
  const toast = useAppStore((state) => state.toast);
  const preferences = useAppStore((state) => state.preferences);
  const editorRef = useRef<EditorHandle>(null);
  const paneRef = useRef<HTMLDivElement>(null);

  useMenuBridge(editorRef);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    document.title = `${fileName}${isDirty ? ' •' : ''} — Typora`;
    if (fsBridge.isTauri()) void getCurrentWindow().setTitle(`${fileName}${isDirty ? ' •' : ''}`);
  }, [fileName, isDirty]);

  useEffect(() => {
    if (fsBridge.isTauri() && useAppStore.getState().locale !== 'zh-CN') {
      void invoke('set_menu_locale', { locale: useAppStore.getState().locale });
    }
  }, []);

  useEffect(() => {
    const pane = paneRef.current;
    if (pane === null) return;
    pane.style.setProperty('--editor-max-width', `${preferences.editorMaxWidth}px`);
    if (preferences.fontSize === 0) pane.style.removeProperty('--editor-font-size');
    else pane.style.setProperty('--editor-font-size', `${preferences.fontSize}px`);
  }, [preferences.editorMaxWidth, preferences.fontSize]);

  return (
    <div className="app-shell">
      <div className="app-workspace">
        <Sidebar onSelectHeading={(heading) => editorRef.current?.scrollToHeading(heading)} />
        <main
          id="editor-pane"
          ref={paneRef}
          style={zoom === 100 ? undefined : { zoom: zoom / 100 }}
        >
          <FindReplaceBar editorRef={editorRef} />
          {editorMode === 'wysiwyg' ? (
            <WysiwygEditor ref={editorRef} paneRef={paneRef} />
          ) : (
            <SourceEditor ref={editorRef} />
          )}
        </main>
      </div>
      <StatusBar />
      <QuickOpenModal />
      <PreferencesModal />
      {toast !== null ? <div className="ty-toast">{toast}</div> : null}
    </div>
  );
}
