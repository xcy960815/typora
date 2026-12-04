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
    <div className="absolute top-3 right-5 z-40 flex flex-col gap-1.5 w-[300px] p-2.5 bg-panel border border-border rounded-lg shadow-panel print:hidden">
      <div className="flex items-center gap-1.5">
        <input
          ref={inputRef}
          value={query}
          placeholder={m.find}
          className="flex-1 min-w-0 text-xs bg-bg border border-border rounded-[5px] py-1 px-[7px] outline-none focus:border-accent"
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
          className={`py-[3px] px-[7px] border rounded-[5px] text-[11px]${caseSensitive ? ' text-accent border-accent bg-active-bg' : ' border-border text-muted'}`}
          title={m.caseSensitive}
          onClick={() => setCaseSensitive(!caseSensitive)}
        >
          Aa
        </button>
        <button
          type="button"
          className={`py-[3px] px-[7px] border rounded-[5px] text-[11px]${wholeWord ? ' text-accent border-accent bg-active-bg' : ' border-border text-muted'}`}
          title={m.wholeWord}
          onClick={() => setWholeWord(!wholeWord)}
        >
          W
        </button>
        <button
          type="button"
          className={`py-[3px] px-[7px] border rounded-[5px] text-[11px]${useRegex ? ' text-accent border-accent bg-active-bg' : ' border-border text-muted'}`}
          title={m.regex}
          onClick={() => setUseRegex(!useRegex)}
        >
          .*
        </button>
        <span className="text-[11px] text-muted whitespace-nowrap">{`${status.current}/${status.total}`}</span>
        <button
          type="button"
          className="flex p-[3px] rounded text-muted hover:text-fg hover:bg-hover"
          title={m.previous}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            const next = editorRef.current?.findPrev();
            if (next) setStatus(next);
          }}
        >
          <ChevronUp size={14} />
        </button>
        <button
          type="button"
          className="flex p-[3px] rounded text-muted hover:text-fg hover:bg-hover"
          title={m.next}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            const next = editorRef.current?.findNext();
            if (next) setStatus(next);
          }}
        >
          <ChevronDown size={14} />
        </button>
        <button
          type="button"
          className="flex p-[3px] rounded text-muted hover:text-fg hover:bg-hover"
          title={m.replace}
          onClick={() => openFind(!findReplaceMode)}
        >
          <Replace size={14} />
        </button>
        <button
          type="button"
          className="flex p-[3px] rounded text-muted hover:text-fg hover:bg-hover"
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
        <div className="flex items-center gap-1.5">
          <input
            value={replaceText}
            placeholder={m.replace}
            className="flex-1 min-w-0 text-xs bg-bg border border-transparent rounded-[5px] py-1 px-[7px] outline-none focus:border-accent"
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
