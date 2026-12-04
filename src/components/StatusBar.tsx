import { useState } from 'react';
import { Cloud, PanelLeft, Settings } from 'lucide-react';
import { getMessages } from '../i18n';
import { useAppStore } from '../store/appStore';
import type { ThemeName } from '../types';

export function StatusBar() {
  const sidebarOpen = useAppStore((state) => state.sidebarOpen);
  const editorMode = useAppStore((state) => state.editorMode);
  const focusMode = useAppStore((state) => state.focusMode);
  const typewriterMode = useAppStore((state) => state.typewriterMode);
  const theme = useAppStore((state) => state.theme);
  const locale = useAppStore((state) => state.locale);
  const zoom = useAppStore((state) => state.zoom);
  const stats = useAppStore((state) => state.stats);
  const toggleSidebar = useAppStore((state) => state.toggleSidebar);
  const setEditorMode = useAppStore((state) => state.setEditorMode);
  const setTheme = useAppStore((state) => state.setTheme);
  const setLocale = useAppStore((state) => state.setLocale);
  const setZoom = useAppStore((state) => state.setZoom);
  const setPreferencesOpen = useAppStore((state) => state.setPreferencesOpen);
  const webdavSyncing = useAppStore((state) => state.webdavSyncing);
  const setWebdavModalOpen = useAppStore((state) => state.setWebdavModalOpen);
  const m = getMessages(locale);
  const [statsOpen, setStatsOpen] = useState(false);
  const themeNames: Record<ThemeName, string> = {
    github: m.themeGithub,
    night: m.themeNight,
    newsprint: m.themeNewsprint,
    gothic: m.themeGothic,
    pixyll: m.themePixyll,
    whitey: m.themeWhitey,
  };

  return (
    <footer id="ty-status-bar" style={{ position: 'relative' }}>
      <div className="status-group">
        <button
          type="button"
          className="status-btn"
          title={m.toggleSidebar}
          aria-pressed={sidebarOpen}
          onClick={toggleSidebar}
        >
          <PanelLeft size={14} />
        </button>
        <button
          type="button"
          className="status-btn"
          title={m.sourceCodeMode}
          onClick={() => setEditorMode(editorMode === 'wysiwyg' ? 'source' : 'wysiwyg')}
        >
          {'</>'}
        </button>
        {focusMode ? <span className="mode-pill">{m.focusMode}</span> : null}
        {typewriterMode ? <span className="mode-pill">{m.typewriterMode}</span> : null}
        <button
          type="button"
          className="status-btn"
          title={m.preferences}
          onClick={() => setPreferencesOpen(true)}
        >
          <Settings size={14} />
        </button>
        <button
          type="button"
          className={`status-btn${webdavSyncing ? ' is-syncing' : ''}`}
          title={m.webdavConfig}
          onClick={() => setWebdavModalOpen(true)}
        >
          <Cloud size={14} />
        </button>
      </div>
      <div className="status-group">
        <button
          type="button"
          className="status-btn"
          onClick={() =>
            setTheme(
              theme === 'github'
                ? 'night'
                : theme === 'night'
                  ? 'newsprint'
                  : theme === 'newsprint'
                    ? 'gothic'
                    : theme === 'gothic'
                      ? 'pixyll'
                      : theme === 'pixyll'
                        ? 'whitey'
                        : 'github',
            )
          }
        >
          {themeNames[theme]}
        </button>
        <button
          type="button"
          className="status-btn"
          title={m.switchLanguage}
          onClick={() => setLocale(locale === 'zh-CN' ? 'en' : 'zh-CN')}
        >
          {m.langLabel}
        </button>
        {zoom !== 100 ? (
          <button
            type="button"
            className="status-btn"
            title={m.resetZoom}
            onClick={() => setZoom(100)}
          >
            {`${zoom}%`}
          </button>
        ) : null}
        <button type="button" className="status-btn" onClick={() => setStatsOpen(!statsOpen)}>
          {m.wordCountBadge(stats.words)}
        </button>
      </div>
      {statsOpen ? (
        <div className="word-count-popover">
          <div className="stat-line">
            <span>{m.words}</span>
            <span>{stats.words}</span>
          </div>
          <div className="stat-line">
            <span>{m.chars}</span>
            <span>{stats.chars}</span>
          </div>
          <div className="stat-line">
            <span>{m.charsNoSpaces}</span>
            <span>{stats.charsNoSpaces}</span>
          </div>
          <div className="stat-line">
            <span>{m.lines}</span>
            <span>{stats.lines}</span>
          </div>
          <div className="stat-line">
            <span>{m.readingTime}</span>
            <span>{m.minutes(stats.readingMinutes)}</span>
          </div>
          {stats.selectionWords > 0 || stats.selectionChars > 0 ? (
            <>
              <div className="stat-line">
                <span>{m.selectionWords}</span>
                <span>{stats.selectionWords}</span>
              </div>
              <div className="stat-line">
                <span>{m.selectionChars}</span>
                <span>{stats.selectionChars}</span>
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </footer>
  );
}
