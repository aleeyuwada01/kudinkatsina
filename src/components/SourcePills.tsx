import React from 'react';
import { BookOpen } from 'lucide-react';
import { LEDGER_DATA } from '../data/ledgerData';
import { useSourceInspector } from './SourceContext';

interface SourcePillsProps {
  ids: readonly string[];
  compact?: boolean;
  label?: string;
}

export const SourcePills: React.FC<SourcePillsProps> = ({ ids, compact = false, label }) => {
  const { openSources } = useSourceInspector();
  const uniqueIds = Array.from(new Set(ids));

  return (
    <div className="inline-flex flex-wrap items-center gap-1">
      {label && <span className="mr-0.5 text-[10px] font-medium text-slate-500 dark:text-emerald-300/60">{label}</span>}
      {uniqueIds.map((id) => {
        const src = LEDGER_DATA.sources.find((s) => s.id === id);
        const shortPub = src ? src.publisher.split('/')[0].split('(')[0].trim() : id;
        return (
          <button
            key={id}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openSources(uniqueIds);
            }}
            title={src ? `${src.id}: ${src.publisher} — ${src.title}` : id}
            className="touch-press inline-flex items-center gap-1 rounded-md border border-[#008751]/25 bg-[#008751]/8 px-1.5 py-0.5 text-[10px] font-medium text-[#006b3f] hover:border-[#008751] hover:bg-[#008751]/15 dark:border-emerald-500/35 dark:bg-emerald-500/12 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
          >
            <BookOpen className="h-2.5 w-2.5 shrink-0 opacity-80" />
            <span className="font-mono-num font-bold">{id}</span>
            {!compact && <span className="max-w-[110px] truncate text-slate-700 dark:text-emerald-100/85">{shortPub}</span>}
          </button>
        );
      })}
    </div>
  );
};
