import { Plus, X } from 'lucide-react';
import { getMessages } from '../i18n';
import { useAppStore } from '../store/appStore';

export function TabBar() {
  const tabs = useAppStore((state) => state.tabs);
  const activeTabId = useAppStore((state) => state.activeTabId);
  const locale = useAppStore((state) => state.locale);
  const switchTab = useAppStore((state) => state.switchTab);
  const closeTab = useAppStore((state) => state.closeTab);
  const newTab = useAppStore((state) => state.newTab);
  if (tabs.length <= 1) return null;
  const m = getMessages(locale);
  return (
    <div id="ty-tab-bar">
      {tabs.map((tab) => (
        <div
          key={tab.id}
          className={`ty-tab${tab.id === activeTabId ? ' active' : ''}`}
          onClick={() => switchTab(tab.id)}
          onMouseDown={(e) => {
            if (e.button === 1) e.preventDefault();
          }}
          onAuxClick={(e) => {
            if (e.button !== 1) return;
            closeTab(tab.id);
          }}
        >
          <span className="ty-tab-name">{tab.fileName}</span>
          {tab.isDirty ? <span className="ty-tab-dirty" /> : null}
          <button
            type="button"
            className="ty-tab-close"
            title={m.closeTab}
            onClick={(e) => {
              e.stopPropagation();
              closeTab(tab.id);
            }}
          >
            <X size={12} />
          </button>
        </div>
      ))}
      <button type="button" className="ty-tab-add" title={m.newTab} onClick={() => newTab()}>
        <Plus size={14} />
      </button>
    </div>
  );
}
