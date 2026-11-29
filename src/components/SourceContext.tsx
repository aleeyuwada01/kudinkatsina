import React, { createContext, useContext, useEffect, useState } from 'react';
import { ExternalLink, ShieldCheck, X } from 'lucide-react';
import { LEDGER_DATA } from '../data/ledgerData';
import { haptics } from '../utils/haptics';

type SourceRecord = (typeof LEDGER_DATA.sources)[number];

interface SourceContextValue {
  openSources: (ids: readonly string[]) => void;
}

const SourceContext = createContext<SourceContextValue>({ openSources: () => {} });

export const useSourceInspector = () => useContext(SourceContext);

const categoryBadge = (cat: string) => {
  if (cat.includes('Official'))
    return 'bg-emerald-100 text-emerald-900 ring-1 ring-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/35';
  if (cat.includes('Federal'))
    return 'bg-sky-100 text-sky-900 ring-1 ring-sky-300 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/35';
  if (cat.includes('Civic'))
    return 'bg-teal-100 text-teal-900 ring-1 ring-teal-300 dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-500/35';
  return 'bg-amber-100 text-amber-900 ring-1 ring-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/35';
};

export const SourceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeIds, setActiveIds] = useState<string[] | null>(null);

  useEffect(() => {
    if (!activeIds) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveIds(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIds]);

  const openSources = (ids: readonly string[]) => {
    haptics.success();
    setActiveIds(Array.from(new Set(ids)));
  };

  const records: SourceRecord[] = activeIds
    ? activeIds
        .map((id) => LEDGER_DATA.sources.find((s) => s.id === id))
        .filter((s): s is SourceRecord => Boolean(s))
    : [];

  return (
    <SourceContext.Provider value={{ openSources }}>
      {children}

      {activeIds && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-stretch sm:justify-end"
          onClick={() => {
            haptics.tap();
            setActiveIds(null);
          }}
        >
          <div
            className="flex max-h-[86vh] w-full flex-col rounded-t-3xl border-t border-emerald-200 bg-white shadow-2xl sm:max-h-full sm:max-w-lg sm:rounded-none sm:border-t-0 sm:border-l dark:border-white/[0.1] dark:bg-[#111318]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile grabber handle */}
            <div className="flex justify-center pt-2.5 sm:hidden">
              <div className="h-1.5 w-12 rounded-full bg-emerald-200 dark:bg-white/[0.12]" />
            </div>

            <div className="flex items-center justify-between border-b border-emerald-100 px-5 py-4 dark:border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#008751]/12 text-[#008751] dark:bg-emerald-500/20 dark:text-emerald-300">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    Verified Source Inspector
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {records.length} primary / independent source{records.length === 1 ? '' : 's'} cited
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  haptics.tap();
                  setActiveIds(null);
                }}
                className="touch-press rounded-xl border border-emerald-200 bg-emerald-50 p-2 text-slate-700 hover:bg-emerald-100 dark:border-white/[0.1] dark:bg-[#161922] dark:text-slate-300"
                aria-label="Close source drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {records.map((src) => (
                <div
                  key={src.id}
                  className="rounded-2xl border border-emerald-100 bg-[#f7fbf8] p-4 text-xs dark:border-white/[0.08] dark:bg-[#181c26]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-num rounded-md bg-[#008751] px-2 py-0.5 text-[10px] font-bold text-white">
                        {src.id}
                      </span>
                      <span className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${categoryBadge(src.category)}`}>
                        {src.category}
                      </span>
                    </div>
                    <span className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                      {src.period}
                    </span>
                  </div>
                  <div className="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">{src.publisher}</div>
                  <div className="mt-1 font-semibold text-emerald-950 dark:text-slate-100">{src.title}</div>
                  <p className="mt-2 leading-relaxed text-slate-600 dark:text-slate-400">{src.notes}</p>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => haptics.tap()}
                    className="touch-press mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#008751] px-3.5 py-2 text-[11px] font-semibold text-white shadow-sm hover:bg-[#006b3f]"
                  >
                    Visit {src.url.replace('https://', '')} <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ))}
            </div>

            <div className="border-t border-emerald-100 bg-emerald-50/60 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-[11px] text-slate-600 dark:border-white/[0.08] dark:bg-[#0c0e13] dark:text-slate-400">
              All 25 source groups are downloadable in <code className="font-semibold">sources_ledger.csv</code>.
            </div>
          </div>
        </div>
      )}
    </SourceContext.Provider>
  );
};
