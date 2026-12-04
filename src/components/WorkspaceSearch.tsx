import { useEffect, useState } from 'react';
import { getMessages } from '../i18n';
import type { WorkspaceSearchResult } from '../types';
import { useAppStore } from '../store/appStore';
import { fsBridge } from '../services/fsBridge';

export function WorkspaceSearch() {
  const folderPath = useAppStore((state) => state.folderPath);
  const openFile = useAppStore((state) => state.openFile);
  const openFind = useAppStore((state) => state.openFind);
  const locale = useAppStore((state) => state.locale);
  const m = getMessages(locale);
  const [query, setQuery] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [useRegex, setUseRegex] = useState(false);
  const [results, setResults] = useState<WorkspaceSearchResult[]>([]);
  const optionBtn = 'py-[3px] px-[7px] border rounded-[5px] text-[11px]';

  useEffect(() => {
    if (folderPath === null || query === '') {
      setResults([]);
      return;
    }
    const timer = window.setTimeout(() => {
      void fsBridge
        .searchWorkspace(folderPath, query, caseSensitive, wholeWord, useRegex)
        .then(setResults);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [folderPath, query, caseSensitive, wholeWord, useRegex]);

  return (
    <div className="flex flex-col h-full p-2">
      <div className="flex gap-1.5 mb-1.5">
        <input
          value={query}
          placeholder={m.searchInWorkspace}
          className="flex-1 min-w-0 text-[13px] bg-panel border border-border rounded-md py-[5px] px-2 outline-none focus:border-accent"
          onChange={(e) => setQuery(e.target.value)}
        />
        <button
          type="button"
          className={`${optionBtn}${caseSensitive ? ' text-accent border-accent bg-active-bg' : ' border-border text-muted'}`}
          title={m.caseSensitive}
          onClick={() => setCaseSensitive(!caseSensitive)}
        >
          Aa
        </button>
        <button
          type="button"
          className={`${optionBtn}${wholeWord ? ' text-accent border-accent bg-active-bg' : ' border-border text-muted'}`}
          title={m.wholeWord}
          onClick={() => setWholeWord(!wholeWord)}
        >
          W
        </button>
        <button
          type="button"
          className={`${optionBtn}${useRegex ? ' text-accent border-accent bg-active-bg' : ' border-border text-muted'}`}
          title={m.regex}
          onClick={() => setUseRegex(!useRegex)}
        >
          .*
        </button>
      </div>
      {folderPath === null ? (
        <div className="py-6 px-3 text-xs text-muted text-center">{m.openFolderToSearch}</div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto">
          {results.map((file) => (
            <div key={file.path}>
              <div className="pt-1.5 px-1 pb-0.5 text-xs font-semibold text-accent">
                {file.name}
              </div>
              {file.matches.map((match) => (
                <button
                  type="button"
                  className="block w-full text-left py-[3px] pr-1 pl-3.5 text-xs text-muted truncate rounded hover:bg-hover hover:text-fg"
                  key={`${file.path}:${match.line}:${match.column}`}
                  onClick={() => {
                    void openFile(file.path).then(() => openFind(false, query));
                  }}
                >
                  {match.line}: {match.lineText}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
