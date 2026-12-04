import { useEffect, useRef, useState, type RefObject } from 'react';
import { ChevronDown, ChevronUp, Replace, X } from 'lucide-react';
import { getMessages } from '../i18n';
import type { EditorHandle, FindStatus } from '../types';
import { useAppStore } from '../store/appStore';

export function FindReplaceBar({ editorRef }: { editorRef: RefObject<EditorHandle | null> }) {
  const findOpen = useAppStore((state) => state.findOpen);
  const findReplaceMode = useAppStore((state) => state.findReplaceMode);
  const findInitialQuery = useAppStore((state) => state.findInitialQuery);
  const closeFind = useAppStore((state) => state.closeFind);
  const openFind = useAppStore((state) => state.openFind);
  const locale = useAppStore((state) => state.locale);
  const m = getMessages(locale);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(findInitialQuery);
  const [replaceText, setReplaceText] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [useRegex, setUseRegex] = useState(false);
  const [status, setStatus] = useState<FindStatus>({ current: 0, total: 0 });

  useEffect(() => {
    if (findInitialQuery !== '') setQuery(findInitialQuery);
  }, [findInitialQuery]);

  useEffect(() => {
    if (!findOpen) return;
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [findOpen]);

  useEffect(() => {
    if (!findOpen) return;
    const next = editorRef.current?.find({
      query,
      replaceText: '',
      caseSensitive,
      wholeWord,
      useRegex,
    });
    if (next) setStatus(next);
  }, [findOpen, query, caseSensitive, wholeWord, useRegex, editorRef]);

  if (!findOpen) return null;

  return (
    <div id="searchpanel-search-group">
      <div className="search-row">
        <input
          ref={inputRef}
          value={query}
          placeholder={m.find}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && e.shiftKey) {
              e.preventDefault();
              const next = editorRef.current?.findPrev();
              if (next) setStatus(next);
            } else if (e.key === 'Enter') {
              e.preventDefault();
              const next = editorRef.current?.findNext();
              if (next) setStatus(next);
            } else if (e.key === 'Escape') {
              e.preventDefault();
              editorRef.current?.clearFind();
              closeFind();
            }
          }}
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
        <span className="find-count">{`${status.current}/${status.total}`}</span>
        <button
          type="button"
          className="search-nav-btn"
          title={m.previous}
          onClick={() => {
            const next = editorRef.current?.findPrev();
            if (next) setStatus(next);
          }}
        >
          <ChevronUp size={14} />
        </button>
        <button
          type="button"
          className="search-nav-btn"
          title={m.next}
          onClick={() => {
            const next = editorRef.current?.findNext();
            if (next) setStatus(next);
          }}
        >
          <ChevronDown size={14} />
        </button>
        <button
          type="button"
          className="search-nav-btn"
          title={m.replace}
          onClick={() => openFind(!findReplaceMode)}
        >
          <Replace size={14} />
        </button>
        <button
          type="button"
          className="search-nav-btn"
          title={m.close}
          onClick={() => {
            editorRef.current?.clearFind();
            closeFind();
          }}
        >
          <X size={14} />
        </button>
      </div>
      {findReplaceMode ? (
        <div className="search-row replace-row">
          <input
            value={replaceText}
            placeholder={m.replace}
            onChange={(e) => setReplaceText(e.target.value)}
          />
          <button
            type="button"
            onClick={() => {
              const next = editorRef.current?.replaceCurrent(replaceText);
              if (next) setStatus(next);
            }}
          >
            {m.replace}
          </button>
          <button
            type="button"
            onClick={() => {
              editorRef.current?.replaceAll(replaceText);
              const next = editorRef.current?.find({
                query,
                replaceText,
                caseSensitive,
                wholeWord,
                useRegex,
              });
              if (next) setStatus(next);
            }}
          >
            {m.replaceAll}
          </button>
        </div>
      ) : null}
    </div>
  );
}
