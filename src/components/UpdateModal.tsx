import { useEffect } from 'react';
import { getMessages } from '../i18n';
import { fsBridge } from '../services/fsBridge';
import { useAppStore } from '../store/appStore';

export function UpdateModal() {
  const updateModalOpen = useAppStore((state) => state.updateModalOpen);
  const setUpdateModalOpen = useAppStore((state) => state.setUpdateModalOpen);
  const updateInfo = useAppStore((state) => state.updateInfo);
  const ignoreUpdateVersion = useAppStore((state) => state.ignoreUpdateVersion);
  const locale = useAppStore((state) => state.locale);
  const m = getMessages(locale);

  useEffect(() => {
    if (!updateModalOpen || updateInfo === null || !updateInfo.hasUpdate) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setUpdateModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [updateModalOpen, updateInfo, setUpdateModalOpen]);

  if (!updateModalOpen || updateInfo === null || !updateInfo.hasUpdate) return null;

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/32 flex items-center justify-center print:hidden"
      onClick={() => setUpdateModalOpen(false)}
    >
      <div
        role="dialog"
        aria-labelledby="typora-update-title"
        className="flex flex-col gap-3 w-[480px] max-w-[calc(100vw-48px)] max-h-[calc(100vh-72px)] overflow-auto pt-[18px] px-[22px] pb-4 bg-panel border border-border rounded-[10px] shadow-panel"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="typora-update-title" className="m-0 text-[15px] font-semibold">
          {m.updateTitle}
        </h2>
        <p className="m-0 text-[13px] text-muted">
          {`v${updateInfo.currentVersion} → v${updateInfo.latestVersion}`}
          {updateInfo.publishedAt !== ''
            ? ` · ${new Date(updateInfo.publishedAt).toLocaleString(locale === 'en' ? 'en' : 'zh-CN')}`
            : ''}
        </p>
        <div className="max-h-[220px] overflow-y-auto p-2.5 bg-bg border border-border rounded-md text-xs leading-relaxed whitespace-pre-wrap break-words">
          {updateInfo.notes.trim() !== '' ? updateInfo.notes : m.updateNoNotes}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="py-[5px] px-3 border border-border rounded-md text-xs whitespace-nowrap hover:enabled:bg-hover disabled:opacity-50 disabled:cursor-default"
            onClick={() => void fsBridge.openExternalUrl(updateInfo.downloadUrl)}
          >
            {m.updateDownload}
          </button>
          <button
            type="button"
            className="py-[5px] px-3 border border-border rounded-md text-xs whitespace-nowrap hover:enabled:bg-hover disabled:opacity-50 disabled:cursor-default"
            onClick={() => void fsBridge.openExternalUrl(updateInfo.releaseUrl)}
          >
            {m.updateViewRelease}
          </button>
          <button
            type="button"
            className="py-[5px] px-3 border border-border rounded-md text-xs whitespace-nowrap hover:enabled:bg-hover disabled:opacity-50 disabled:cursor-default"
            onClick={() => ignoreUpdateVersion(updateInfo.latestVersion)}
          >
            {m.updateIgnore}
          </button>
          <button
            type="button"
            className="py-[5px] px-3 border border-border rounded-md text-xs whitespace-nowrap hover:enabled:bg-hover disabled:opacity-50 disabled:cursor-default"
            onClick={() => setUpdateModalOpen(false)}
          >
            {m.updateLater}
          </button>
        </div>
      </div>
    </div>
  );
}
