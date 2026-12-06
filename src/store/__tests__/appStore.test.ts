import { beforeEach, describe, expect, it } from 'vitest';
import { getMessages, WELCOME_MARKDOWN } from '../../i18n';
import { extractOutlineFromMarkdown } from '../../markdown/outline';
import { computeDocumentStats } from '../../markdown/stats';
import { useAppStore } from '../appStore';

const PREFS_KEY = 'typora_prefs_v2';

function resetStore() {
  localStorage.clear();
  const locale = 'zh-CN';
  const welcome = WELCOME_MARKDOWN[locale];
  const fileName = getMessages(locale).untitled;
  const tab = {
    id: 'tab-test-1',
    filePath: null,
    fileName,
    content: welcome,
    savedContent: welcome,
    isDirty: false,
    outline: extractOutlineFromMarkdown(welcome),
    stats: computeDocumentStats(welcome),
    lastKnownMtime: null,
    externalChangePending: false,
  };
  useAppStore.setState({
    tabs: [tab],
    activeTabId: tab.id,
    filePath: null,
    fileName: tab.fileName,
    content: welcome,
    savedContent: welcome,
    isDirty: false,
    outline: tab.outline,
    stats: tab.stats,
    lastKnownMtime: null,
    externalChangePending: false,
    docVersion: 0,
    lastScrollTop: 0,
    pendingScrollTop: null,
    lastFilePath: null,
    locale,
  });
}

function seedScrollState() {
  useAppStore.setState({ lastScrollTop: 240, pendingScrollTop: null });
}

function expectScrollCleared() {
  const { lastScrollTop, pendingScrollTop } = useAppStore.getState();
  expect(lastScrollTop).toBe(0);
  expect(pendingScrollTop).toBe(0);
}

describe('appStore scroll position', () => {
  beforeEach(() => {
    resetStore();
  });

  it('openFile resets lastScrollTop and pendingScrollTop', async () => {
    const store = useAppStore.getState();
    seedScrollState();
    await store.openFile('/Welcome.md');
    expectScrollCleared();

    seedScrollState();
    await useAppStore.getState().openFile('/Notes/Quick Start.md', { inNewTab: true });
    expectScrollCleared();
  });

  it('switchTab, newTab, newFile, and closeTab reset scroll fields', async () => {
    const store = useAppStore.getState();
    await store.openFile('/Welcome.md');
    await useAppStore.getState().openFile('/Notes/Quick Start.md', { inNewTab: true });
    const { tabs } = useAppStore.getState();
    const welcomeTab = tabs.find((tab) => tab.filePath === '/Welcome.md');
    if (welcomeTab === undefined) {
      expect.fail('missing welcome tab');
      return;
    }

    seedScrollState();
    useAppStore.getState().switchTab(welcomeTab.id);
    expectScrollCleared();

    seedScrollState();
    useAppStore.getState().newTab();
    expectScrollCleared();

    seedScrollState();
    await useAppStore.getState().newFile();
    expectScrollCleared();

    await useAppStore.getState().openFile('/Welcome.md');
    await useAppStore.getState().openFile('/Notes/Quick Start.md', { inNewTab: true });
    const activeId = useAppStore.getState().activeTabId;
    seedScrollState();
    await useAppStore.getState().closeTab(activeId);
    expectScrollCleared();

    resetStore();
    await useAppStore.getState().openFile('/Welcome.md');
    seedScrollState();
    await useAppStore.getState().closeTab(useAppStore.getState().activeTabId);
    expectScrollCleared();
  });

  it('setLastScrollTop ignores updates while pendingScrollTop is set', async () => {
    await useAppStore.getState().openFile('/Welcome.md');
    useAppStore.setState({ pendingScrollTop: 80, lastScrollTop: 0 });
    useAppStore.getState().setLastScrollTop(120);
    expect(useAppStore.getState().lastScrollTop).toBe(0);

    useAppStore.getState().clearPendingScrollTop();
    useAppStore.getState().setLastScrollTop(120);
    expect(useAppStore.getState().lastScrollTop).toBe(120);

    const raw = localStorage.getItem(PREFS_KEY);
    expect(raw).not.toBeNull();
    if (raw === null) return;
    expect(JSON.parse(raw)).toMatchObject({ lastScrollTop: 120 });
  });
});
