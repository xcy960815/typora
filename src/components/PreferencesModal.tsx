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
    <div id="typora-prefs-backdrop" onClick={() => setPreferencesOpen(false)}>
      <div id="typora-prefs" onClick={(e) => e.stopPropagation()}>
        <nav className="prefs-nav">
          <button
            type="button"
            className={`prefs-nav-btn${section === 'general' ? ' active' : ''}`}
            onClick={() => setSection('general')}
          >
            {m.prefsGeneral}
          </button>
          <button
            type="button"
            className={`prefs-nav-btn${section === 'appearance' ? ' active' : ''}`}
            onClick={() => setSection('appearance')}
          >
            {m.prefsAppearance}
          </button>
          <button
            type="button"
            className={`prefs-nav-btn${section === 'editor' ? ' active' : ''}`}
            onClick={() => setSection('editor')}
          >
            {m.prefsEditor}
          </button>
          <button
            type="button"
            className={`prefs-nav-btn${section === 'image' ? ' active' : ''}`}
            onClick={() => setSection('image')}
          >
            {m.prefsImage}
          </button>
        </nav>
        <div className="prefs-body">
          {section === 'general' ? (
            <>
              <label className="prefs-row">
                <span>{m.prefsLanguage}</span>
                <select
                  className="prefs-select"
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
              <label className="prefs-row">
                <span>{m.autoSave}</span>
                <input
                  type="checkbox"
                  checked={preferences.autoSave}
                  onChange={(e) => updatePreferences({ autoSave: e.target.checked })}
                />
              </label>
              <label className="prefs-row">
                <span>{m.autoReload}</span>
                <input
                  type="checkbox"
                  checked={preferences.autoReload}
                  onChange={(e) => updatePreferences({ autoReload: e.target.checked })}
                />
              </label>
            </>
          ) : null}
          {section === 'appearance' ? (
            <>
              <div className="prefs-theme-grid">
                {THEME_CARDS.map((card) => (
                  <button
                    type="button"
                    key={card.id}
                    className={`prefs-theme-card${theme === card.id ? ' selected' : ''}`}
                    onClick={() => setTheme(card.id)}
                  >
                    <span
                      className="prefs-theme-swatch"
                      style={{ background: card.bg, boxShadow: `inset 0 -4px 0 ${card.accent}` }}
                    />
                    {themeNames[card.id]}
                  </button>
                ))}
              </div>
              <label className="prefs-row">
                <span>{m.fontSize}</span>
                <span className="prefs-inline">
                  <button
                    type="button"
                    className="prefs-choice"
                    aria-pressed={preferences.fontSize === 0}
                    onClick={() => updatePreferences({ fontSize: 0 })}
                  >
                    {m.fontSizeThemeDefault}
                  </button>
                  <button
                    type="button"
                    className="prefs-choice"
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
                <label className="prefs-row">
                  <input
                    className="prefs-range"
                    type="range"
                    min={12}
                    max={24}
                    value={preferences.fontSize}
                    onChange={(e) => updatePreferences({ fontSize: Number(e.target.value) })}
                  />
                  <span>{`${preferences.fontSize}px`}</span>
                </label>
              ) : null}
              <label className="prefs-row">
                <span>{m.editorMaxWidth}</span>
                <span className="prefs-inline">
                  <input
                    className="prefs-range"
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
              <label className="prefs-row">
                <span>{m.focusMode}</span>
                <input type="checkbox" checked={focusMode} onChange={toggleFocusMode} />
              </label>
              <label className="prefs-row">
                <span>{m.typewriterMode}</span>
                <input type="checkbox" checked={typewriterMode} onChange={toggleTypewriterMode} />
              </label>
              <div className="prefs-row">
                <span>{m.prefsEditorMode}</span>
                <span className="prefs-inline">
                  <button
                    type="button"
                    className="prefs-choice"
                    aria-pressed={editorMode === 'wysiwyg'}
                    onClick={() => setEditorMode('wysiwyg')}
                  >
                    {m.wysiwygMode}
                  </button>
                  <button
                    type="button"
                    className="prefs-choice"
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
              <label className="prefs-row">
                <span>{m.imageInsertAction}</span>
                <select
                  className="prefs-select"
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
                  <label className="prefs-row">
                    <span>{m.imageCustomFolder}</span>
                    <input
                      className="prefs-input"
                      value={preferences.imageCustomFolder}
                      onChange={(e) => updatePreferences({ imageCustomFolder: e.target.value })}
                    />
                  </label>
                  <p className="prefs-hint">{m.imageCustomFolderHint}</p>
                </>
              ) : null}
              <label className="prefs-row">
                <span>{m.imageUseRelativePath}</span>
                <input
                  type="checkbox"
                  checked={preferences.imageUseRelativePath}
                  onChange={(e) => updatePreferences({ imageUseRelativePath: e.target.checked })}
                />
              </label>
              <label className="prefs-row">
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
