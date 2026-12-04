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
    <div className="flex items-stretch gap-0.5 h-8 px-1.5 pt-1 bg-sidebar border-b border-border overflow-x-auto shrink-0 print:hidden">
      {tabs.map((tab) => (
        <div
          key={tab.id}
          className={`flex items-center gap-1.5 max-w-[180px] px-2 rounded-t-md text-xs cursor-pointer hover:text-fg${tab.id === activeTabId ? ' bg-bg text-fg' : ' text-muted'}`}
          onClick={() => switchTab(tab.id)}
          onMouseDown={(e) => {
            if (e.button === 1) e.preventDefault();
          }}
          onAuxClick={(e) => {
            if (e.button !== 1) return;
            void closeTab(tab.id);
          }}
        >
          <span className="truncate">{tab.fileName}</span>
          {tab.isDirty ? <span className="w-1.5 h-1.5 rounded-full bg-accent shrink-0" /> : null}
          <button
            type="button"
            className="inline-flex items-center justify-center w-4 h-4 rounded text-muted shrink-0 hover:text-fg hover:bg-hover"
            title={m.closeTab}
            onClick={(e) => {
              e.stopPropagation();
              void closeTab(tab.id);
            }}
          >
            <X size={12} />
          </button>
        </div>
      ))}
      <button
        type="button"
        className="inline-flex items-center justify-center w-7 rounded-md text-muted shrink-0 hover:text-fg hover:bg-hover"
        title={m.newTab}
        onClick={() => newTab()}
      >
        <Plus size={14} />
      </button>
    </div>
  );
}
