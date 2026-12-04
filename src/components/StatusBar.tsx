import { useState } from 'react';
import { PanelLeft } from 'lucide-react';
import { useAppStore } from '../store/appStore';

export function StatusBar() {
  const sidebarOpen = useAppStore((state) => state.sidebarOpen);
  const editorMode = useAppStore((state) => state.editorMode);
  const focusMode = useAppStore((state) => state.focusMode);
  const typewriterMode = useAppStore((state) => state.typewriterMode);
  const theme = useAppStore((state) => state.theme);
  const zoom = useAppStore((state) => state.zoom);
  const stats = useAppStore((state) => state.stats);
  const toggleSidebar = useAppStore((state) => state.toggleSidebar);
  const setEditorMode = useAppStore((state) => state.setEditorMode);
  const setTheme = useAppStore((state) => state.setTheme);
  const setZoom = useAppStore((state) => state.setZoom);
  const [statsOpen, setStatsOpen] = useState(false);

  return (
    <footer id="ty-status-bar" style={{ position: 'relative' }}>
      <div className="status-group">
        <button
          type="button"
          className="status-btn"
          title="Toggle Sidebar"
          aria-pressed={sidebarOpen}
          onClick={toggleSidebar}
        >
          <PanelLeft size={14} />
        </button>
        <button
          type="button"
          className="status-btn"
          title="Source Code Mode"
          onClick={() => setEditorMode(editorMode === 'wysiwyg' ? 'source' : 'wysiwyg')}
        >
          {'</>'}
        </button>
        {focusMode ? <span className="mode-pill">Focus</span> : null}
        {typewriterMode ? <span className="mode-pill">Typewriter</span> : null}
      </div>
      <div className="status-group">
        <button
          type="button"
          className="status-btn"
          onClick={() => setTheme(theme === 'github' ? 'night' : 'github')}
        >
          {theme === 'github' ? 'GitHub' : 'Night'}
        </button>
        {zoom !== 100 ? (
          <button type="button" className="status-btn" title="Reset zoom" onClick={() => setZoom(100)}>
            {`${zoom}%`}
          </button>
        ) : null}
        <button type="button" className="status-btn" onClick={() => setStatsOpen(!statsOpen)}>
          {`${stats.words} words`}
        </button>
      </div>
      {statsOpen ? (
        <div className="word-count-popover">
          <div className="stat-line">
            <span>Words</span>
            <span>{stats.words}</span>
          </div>
          <div className="stat-line">
            <span>Characters</span>
            <span>{stats.chars}</span>
          </div>
          <div className="stat-line">
            <span>Characters (no spaces)</span>
            <span>{stats.charsNoSpaces}</span>
          </div>
          <div className="stat-line">
            <span>Lines</span>
            <span>{stats.lines}</span>
          </div>
          <div className="stat-line">
            <span>Reading time</span>
            <span>{`${stats.readingMinutes} min`}</span>
          </div>
          {stats.selectionWords > 0 || stats.selectionChars > 0 ? (
            <>
              <div className="stat-line">
                <span>Selection words</span>
                <span>{stats.selectionWords}</span>
              </div>
              <div className="stat-line">
                <span>Selection chars</span>
                <span>{stats.selectionChars}</span>
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </footer>
  );
}
