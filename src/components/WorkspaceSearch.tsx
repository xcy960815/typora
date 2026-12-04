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
    <div className="workspace-search-panel">
      <div className="workspace-search-input-row">
        <input
          value={query}
          placeholder={m.searchInWorkspace}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button
          type="button"
          className={`search-option-btn${caseSensitive ? ' active' : ''}`}
          title={m.caseSensitive}
          onClick={() => setCaseSensitive(!caseSensitive)}
        >
          Aa
        </button>
        <button
          type="button"
          className={`search-option-btn${wholeWord ? ' active' : ''}`}
          title={m.wholeWord}
          onClick={() => setWholeWord(!wholeWord)}
        >
          W
        </button>
        <button
          type="button"
          className={`search-option-btn${useRegex ? ' active' : ''}`}
          title={m.regex}
          onClick={() => setUseRegex(!useRegex)}
        >
          .*
        </button>
      </div>
      {folderPath === null ? (
        <div className="sidebar-empty">{m.openFolderToSearch}</div>
      ) : (
        <div className="workspace-search-results">
          {results.map((file) => (
            <div key={file.path}>
              <div className="search-result-file">{file.name}</div>
              {file.matches.map((match) => (
                <button
                  type="button"
                  className="search-result-match"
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
