import { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { getMessages } from '../i18n';
import { testWebdavConnection } from '../services/fsBridge';
import { useAppStore } from '../store/appStore';

export function WebDavModal() {
  const open = useAppStore((state) => state.webdavModalOpen);
  const setOpen = useAppStore((state) => state.setWebdavModalOpen);
  const webdav = useAppStore((state) => state.webdav);
  const updateWebdavConfig = useAppStore((state) => state.updateWebdavConfig);
  const folderPath = useAppStore((state) => state.folderPath);
  const syncing = useAppStore((state) => state.webdavSyncing);
  const lastSummary = useAppStore((state) => state.webdavLastSummary);
  const lastError = useAppStore((state) => state.webdavLastError);
  const lastAt = useAppStore((state) => state.webdavLastSyncAt);
  const syncWebdav = useAppStore((state) => state.syncWebdav);
  const locale = useAppStore((state) => state.locale);
  const m = getMessages(locale);
  const [showPassword, setShowPassword] = useState(false);
  const [testState, setTestState] = useState<'idle' | 'testing' | 'ok' | 'fail'>('idle');
  const [testError, setTestError] = useState<string | null>(null);
  const [dailyDraft, setDailyDraft] = useState(
    webdav.syncDailyTime !== '' ? webdav.syncDailyTime : '22:00',
  );

  useEffect(() => {
    if (!open) return;
    setTestState('idle');
    setTestError(null);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  if (!open) return null;

  const clearTest = () => {
    setTestState('idle');
    setTestError(null);
  };

  return (
    <div id="typora-webdav-backdrop" onClick={() => setOpen(false)}>
      <div
        id="typora-webdav"
        role="dialog"
        aria-labelledby="typora-webdav-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="typora-webdav-title" className="webdav-title">
          {m.webdavTitle}
        </h2>
        <label className="webdav-field">
          <span>{m.webdavServerUrl}</span>
          <input
            type="text"
            placeholder="https://dav.jianguoyun.com/dav/"
            value={webdav.url}
            onChange={(event) => {
              updateWebdavConfig({ url: event.target.value });
              clearTest();
            }}
          />
        </label>
        <label className="webdav-field">
          <span>{m.webdavUsername}</span>
          <input
            type="text"
            value={webdav.username}
            onChange={(event) => {
              updateWebdavConfig({ username: event.target.value });
              clearTest();
            }}
          />
        </label>
        <label className="webdav-field">
          <span>{m.webdavPassword}</span>
          <span className="webdav-password">
            <input
              type={showPassword ? 'text' : 'password'}
              value={webdav.password}
              onChange={(event) => {
                updateWebdavConfig({ password: event.target.value });
                clearTest();
              }}
            />
            <button
              type="button"
              className="webdav-eye"
              title={showPassword ? m.webdavHidePassword : m.webdavShowPassword}
              onClick={() => setShowPassword((visible) => !visible)}
            >
              {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </span>
        </label>
        <label className="webdav-field">
          <span>{m.webdavRemotePath}</span>
          <input
            type="text"
            value={webdav.remotePath}
            onChange={(event) => {
              updateWebdavConfig({ remotePath: event.target.value });
              clearTest();
            }}
          />
        </label>
        <label className="webdav-check">
          <span>{m.webdavAutoSync}</span>
          <input
            type="checkbox"
            checked={webdav.autoSyncOnSave}
            onChange={(event) => updateWebdavConfig({ autoSyncOnSave: event.target.checked })}
          />
        </label>
        <label className="webdav-row">
          <span>{m.webdavIntervalSync}</span>
          <select
            className="webdav-select"
            value={webdav.syncIntervalMinutes}
            onChange={(event) =>
              updateWebdavConfig({ syncIntervalMinutes: Number(event.target.value) })
            }
          >
            <option value={0}>{m.webdavScheduleOff}</option>
            {[5, 15, 30, 60].map((n) => (
              <option key={n} value={n}>
                {m.webdavEveryMinutes(n)}
              </option>
            ))}
          </select>
        </label>
        <div className="webdav-row">
          <span>{m.webdavDailySync}</span>
          <div className="webdav-daily-controls">
            <input
              type="time"
              className="webdav-time"
              aria-label={m.webdavDailySync}
              value={webdav.syncDailyTime !== '' ? webdav.syncDailyTime : dailyDraft}
              disabled={webdav.syncDailyTime === ''}
              onChange={(event) => {
                const next = event.target.value;
                if (next === '') return;
                setDailyDraft(next);
                updateWebdavConfig({ syncDailyTime: next });
              }}
            />
            <input
              type="checkbox"
              aria-label={m.webdavDailySync}
              checked={webdav.syncDailyTime !== ''}
              onChange={(event) =>
                updateWebdavConfig({ syncDailyTime: event.target.checked ? dailyDraft : '' })
              }
            />
          </div>
        </div>
        <p className="webdav-meta">
          {m.webdavWorkspace}
          {' · '}
          {folderPath ?? m.noFolderOpened}
        </p>
        {lastError !== null ? <p className="webdav-meta webdav-error">{lastError}</p> : null}
        {lastSummary !== null ? (
          <div className="webdav-meta">
            <div>
              {m.webdavLastSummary}
              {lastAt !== null
                ? ` · ${new Date(lastAt).toLocaleString(locale === 'en' ? 'en' : 'zh-CN')}`
                : ''}
            </div>
            <div>{m.webdavSummary(lastSummary)}</div>
            {lastSummary.conflicts.length > 0 ? (
              <div>{m.webdavConflicts(lastSummary.conflicts)}</div>
            ) : null}
          </div>
        ) : null}
        <div className="webdav-actions">
          <button
            type="button"
            disabled={testState === 'testing'}
            onClick={() => {
              setTestState('testing');
              setTestError(null);
              void testWebdavConnection(useAppStore.getState().webdav).then(
                () => setTestState('ok'),
                (error: unknown) => {
                  setTestState('fail');
                  setTestError(
                    error instanceof Error
                      ? error.message
                      : typeof error === 'string'
                        ? error
                        : m.webdavTestFail,
                  );
                },
              );
            }}
          >
            {testState === 'testing' ? m.webdavTesting : m.webdavTest}
          </button>
          {testState === 'ok' ? <span className="webdav-feedback ok">{m.webdavTestOk}</span> : null}
          {testState === 'fail' ? (
            <span className="webdav-feedback fail">{testError ?? m.webdavTestFail}</span>
          ) : null}
          <button type="button" disabled={syncing} onClick={() => void syncWebdav()}>
            {syncing ? m.webdavSyncing : m.webdavSync}
          </button>
          <button type="button" onClick={() => setOpen(false)}>
            {m.close}
          </button>
        </div>
      </div>
    </div>
  );
}
