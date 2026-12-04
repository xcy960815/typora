import { useEffect, useState } from 'react';
import { getMessages } from '../i18n';
import { useAppStore } from '../store/appStore';
import type { ThemeName } from '../types';

const THEME_CARDS: { id: ThemeName; bg: string; accent: string }[] = [
  { id: 'github', bg: '#ffffff', accent: '#0969da' },
  { id: 'night', bg: '#282c34', accent: '#61afef' },
  { id: 'newsprint', bg: '#f3f2ee', accent: '#9a3412' },
  { id: 'gothic', bg: '#fcfcfc', accent: '#2f6f8f' },
  { id: 'pixyll', bg: '#ffffff', accent: '#1a60c6' },
  { id: 'whitey', bg: '#fafaf8', accent: '#4a6fa5' },
];

export function PreferencesModal() {
  const preferencesOpen = useAppStore((state) => state.preferencesOpen);
  const setPreferencesOpen = useAppStore((state) => state.setPreferencesOpen);
  const preferences = useAppStore((state) => state.preferences);
  const updatePreferences = useAppStore((state) => state.updatePreferences);
  const locale = useAppStore((state) => state.locale);
  const setLocale = useAppStore((state) => state.setLocale);
  const theme = useAppStore((state) => state.theme);
  const setTheme = useAppStore((state) => state.setTheme);
  const editorMode = useAppStore((state) => state.editorMode);
  const setEditorMode = useAppStore((state) => state.setEditorMode);
  const focusMode = useAppStore((state) => state.focusMode);
  const toggleFocusMode = useAppStore((state) => state.toggleFocusMode);
  const typewriterMode = useAppStore((state) => state.typewriterMode);
  const toggleTypewriterMode = useAppStore((state) => state.toggleTypewriterMode);
  const updateChecking = useAppStore((state) => state.updateChecking);
  const checkForUpdates = useAppStore((state) => state.checkForUpdates);
  const m = getMessages(locale);
  const [section, setSection] = useState<'general' | 'appearance' | 'editor' | 'image'>('general');
  const themeNames: Record<ThemeName, string> = {
    github: m.themeGithub,
    night: m.themeNight,
    newsprint: m.themeNewsprint,
    gothic: m.themeGothic,
    pixyll: m.themePixyll,
    whitey: m.themeWhitey,
  };

  useEffect(() => {
    if (!preferencesOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      setPreferencesOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [preferencesOpen, setPreferencesOpen]);

  if (!preferencesOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/32 flex items-center justify-center print:hidden"
      onClick={() => setPreferencesOpen(false)}
    >
      <div
        className="flex w-[740px] max-w-[calc(100vw-48px)] h-[520px] max-h-[calc(100vh-72px)] bg-panel border border-border rounded-[10px] shadow-panel overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <nav className="flex flex-col gap-0.5 w-[148px] shrink-0 py-3 px-2 bg-sidebar border-r border-border">
          <button
            type="button"
            className={`py-[7px] px-2.5 rounded-md text-[13px] text-left${section === 'general' ? ' bg-active-bg text-accent' : ' text-muted hover:bg-hover hover:text-fg'}`}
            onClick={() => setSection('general')}
          >
            {m.prefsGeneral}
          </button>
          <button
            type="button"
            className={`py-[7px] px-2.5 rounded-md text-[13px] text-left${section === 'appearance' ? ' bg-active-bg text-accent' : ' text-muted hover:bg-hover hover:text-fg'}`}
            onClick={() => setSection('appearance')}
          >
            {m.prefsAppearance}
          </button>
          <button
            type="button"
            className={`py-[7px] px-2.5 rounded-md text-[13px] text-left${section === 'editor' ? ' bg-active-bg text-accent' : ' text-muted hover:bg-hover hover:text-fg'}`}
            onClick={() => setSection('editor')}
          >
            {m.prefsEditor}
          </button>
          <button
            type="button"
            className={`py-[7px] px-2.5 rounded-md text-[13px] text-left${section === 'image' ? ' bg-active-bg text-accent' : ' text-muted hover:bg-hover hover:text-fg'}`}
            onClick={() => setSection('image')}
          >
            {m.prefsImage}
          </button>
        </nav>
        <div className="flex-1 min-w-0 overflow-y-auto pt-4.5 px-5.5 pb-6 flex flex-col gap-3">
          {section === 'general' ? (
            <>
              <label className="flex items-center justify-between gap-4 text-[13px]">
                <span>{m.prefsLanguage}</span>
                <select
                  className="min-w-[180px] text-[13px] text-fg bg-bg border border-border rounded-md py-[5px] px-2 outline-none focus:border-accent"
                  value={locale}
                  onChange={(e) => {
                    if (e.target.value === 'en') setLocale('en');
                    else setLocale('zh-CN');
                  }}
                >
                  <option value="zh-CN">{m.langZhCN}</option>
                  <option value="en">{m.langEn}</option>
                </select>
              </label>
              <label className="flex items-center justify-between gap-4 text-[13px]">
                <span>{m.autoSave}</span>
                <input
                  type="checkbox"
                  checked={preferences.autoSave}
                  onChange={(e) => updatePreferences({ autoSave: e.target.checked })}
                />
              </label>
              <label className="flex items-center justify-between gap-4 text-[13px]">
                <span>{m.autoReload}</span>
                <input
                  type="checkbox"
                  checked={preferences.autoReload}
                  onChange={(e) => updatePreferences({ autoReload: e.target.checked })}
                />
              </label>
              <label className="flex items-center justify-between gap-4 text-[13px]">
                <span>{m.checkUpdatesOnStartup}</span>
                <input
                  type="checkbox"
                  checked={preferences.checkUpdatesOnStartup}
                  onChange={(e) => updatePreferences({ checkUpdatesOnStartup: e.target.checked })}
                />
              </label>
              <div className="flex items-center justify-between gap-4 text-[13px]">
                <span>{m.checkForUpdates}</span>
                <button
                  type="button"
                  className="py-[5px] px-3 border border-border rounded-md text-xs whitespace-nowrap hover:enabled:bg-hover disabled:opacity-50 disabled:cursor-default"
                  disabled={updateChecking}
                  onClick={() => void checkForUpdates({ silent: false })}
                >
                  {updateChecking ? m.checkingUpdates : m.checkForUpdates}
                </button>
              </div>
            </>
          ) : null}
          {section === 'appearance' ? (
            <>
              <div className="grid grid-cols-3 gap-2">
                {THEME_CARDS.map((card) => (
                  <button
                    type="button"
                    key={card.id}
                    className={`flex flex-col gap-2 p-2 border rounded-lg text-left text-xs text-fg${theme === card.id ? ' border-accent bg-active-bg' : ' border-border hover:bg-hover'}`}
                    onClick={() => setTheme(card.id)}
                  >
                    <span
                      className="block h-10 rounded-[5px] border border-border"
                      style={{ background: card.bg, boxShadow: `inset 0 -4px 0 ${card.accent}` }}
                    />
                    {themeNames[card.id]}
                  </button>
                ))}
              </div>
              <label className="flex items-center justify-between gap-4 text-[13px]">
                <span>{m.fontSize}</span>
                <span className="flex items-center gap-1.5">
                  <button
                    type="button"
                    className="py-1 px-2.5 border border-border rounded-md text-xs text-muted hover:text-fg hover:bg-hover aria-[pressed=true]:text-accent aria-[pressed=true]:border-accent aria-[pressed=true]:bg-active-bg"
                    aria-pressed={preferences.fontSize === 0}
                    onClick={() => updatePreferences({ fontSize: 0 })}
                  >
                    {m.fontSizeThemeDefault}
                  </button>
                  <button
                    type="button"
                    className="py-1 px-2.5 border border-border rounded-md text-xs text-muted hover:text-fg hover:bg-hover aria-[pressed=true]:text-accent aria-[pressed=true]:border-accent aria-[pressed=true]:bg-active-bg"
                    aria-pressed={preferences.fontSize !== 0}
                    onClick={() =>
                      updatePreferences({
                        fontSize: preferences.fontSize === 0 ? 16 : preferences.fontSize,
                      })
                    }
                  >
                    {m.fontSizeCustom}
                  </button>
                </span>
              </label>
              {preferences.fontSize !== 0 ? (
                <label className="flex items-center justify-between gap-4 text-[13px]">
                  <input
                    className="flex-1 min-w-0 accent-accent"
                    type="range"
                    min={12}
                    max={24}
                    value={preferences.fontSize}
                    onChange={(e) => updatePreferences({ fontSize: Number(e.target.value) })}
                  />
                  <span>{`${preferences.fontSize}px`}</span>
                </label>
              ) : null}
              <label className="flex items-center justify-between gap-4 text-[13px]">
                <span>{m.editorMaxWidth}</span>
                <span className="flex items-center gap-1.5">
                  <input
                    className="flex-1 min-w-0 accent-accent"
                    type="range"
                    min={680}
                    max={1200}
                    value={preferences.editorMaxWidth}
                    onChange={(e) => updatePreferences({ editorMaxWidth: Number(e.target.value) })}
                  />
                  <span>{`${preferences.editorMaxWidth}px`}</span>
                </span>
              </label>
            </>
          ) : null}
          {section === 'editor' ? (
            <>
              <label className="flex items-center justify-between gap-4 text-[13px]">
                <span>{m.focusMode}</span>
                <input type="checkbox" checked={focusMode} onChange={toggleFocusMode} />
              </label>
              <label className="flex items-center justify-between gap-4 text-[13px]">
                <span>{m.typewriterMode}</span>
                <input type="checkbox" checked={typewriterMode} onChange={toggleTypewriterMode} />
              </label>
              <div className="flex items-center justify-between gap-4 text-[13px]">
                <span>{m.prefsEditorMode}</span>
                <span className="flex items-center gap-1.5">
                  <button
                    type="button"
                    className="py-1 px-2.5 border border-border rounded-md text-xs text-muted hover:text-fg hover:bg-hover aria-[pressed=true]:text-accent aria-[pressed=true]:border-accent aria-[pressed=true]:bg-active-bg"
                    aria-pressed={editorMode === 'wysiwyg'}
                    onClick={() => setEditorMode('wysiwyg')}
                  >
                    {m.wysiwygMode}
                  </button>
                  <button
                    type="button"
                    className="py-1 px-2.5 border border-border rounded-md text-xs text-muted hover:text-fg hover:bg-hover aria-[pressed=true]:text-accent aria-[pressed=true]:border-accent aria-[pressed=true]:bg-active-bg"
                    aria-pressed={editorMode === 'source'}
                    onClick={() => setEditorMode('source')}
                  >
                    {m.sourceCodeMode}
                  </button>
                </span>
              </div>
            </>
          ) : null}
          {section === 'image' ? (
            <>
              <label className="flex items-center justify-between gap-4 text-[13px]">
                <span>{m.imageInsertAction}</span>
                <select
                  className="min-w-[180px] text-[13px] text-fg bg-bg border border-border rounded-md py-[5px] px-2 outline-none focus:border-accent"
                  value={preferences.imageInsertAction}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (
                      value === 'none' ||
                      value === 'copy-current' ||
                      value === 'copy-assets' ||
                      value === 'copy-filename-assets' ||
                      value === 'copy-custom'
                    ) {
                      updatePreferences({ imageInsertAction: value });
                    }
                  }}
                >
                  <option value="none">{m.imageInsertNone}</option>
                  <option value="copy-current">{m.imageInsertCopyCurrent}</option>
                  <option value="copy-assets">{m.imageInsertCopyAssets}</option>
                  <option value="copy-filename-assets">{m.imageInsertCopyFilenameAssets}</option>
                  <option value="copy-custom">{m.imageInsertCopyCustom}</option>
                </select>
              </label>
              {preferences.imageInsertAction === 'copy-custom' ? (
                <>
                  <label className="flex items-center justify-between gap-4 text-[13px]">
                    <span>{m.imageCustomFolder}</span>
                    <input
                      className="flex-1 min-w-0 text-[13px] text-fg bg-bg border border-border rounded-md py-[5px] px-2 outline-none focus:border-accent"
                      value={preferences.imageCustomFolder}
                      onChange={(e) => updatePreferences({ imageCustomFolder: e.target.value })}
                    />
                  </label>
                  <p className="m-0 text-xs text-muted leading-normal">{m.imageCustomFolderHint}</p>
                </>
              ) : null}
              <label className="flex items-center justify-between gap-4 text-[13px]">
                <span>{m.imageUseRelativePath}</span>
                <input
                  type="checkbox"
                  checked={preferences.imageUseRelativePath}
                  onChange={(e) => updatePreferences({ imageUseRelativePath: e.target.checked })}
                />
              </label>
              <label className="flex items-center justify-between gap-4 text-[13px]">
                <span>{m.imageAddDotSlash}</span>
                <input
                  type="checkbox"
                  checked={preferences.imageAddDotSlash}
                  onChange={(e) => updatePreferences({ imageAddDotSlash: e.target.checked })}
                />
              </label>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
