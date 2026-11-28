import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileSearch, HelpCircle, Search, X } from 'lucide-react';
import { LEDGER_DATA } from '../data/ledgerData';
import { SourcePills } from '../components/SourcePills';
import { type CurrencyMode, formatMoneyBn } from '../utils/format';
import { haptics } from '../utils/haptics';

type ProjectItem = (typeof LEDGER_DATA.projects)[number];

interface ProjectsTabProps {
  currencyMode: CurrencyMode;
  fxRate: number;
  initialSearch?: string;
}

export const ProjectsTab: React.FC<ProjectsTabProps> = ({
  currencyMode,
  fxRate,
  initialSearch = '',
}) => {
  const [search, setSearch] = useState(initialSearch);
  const [sectorFilter, setSectorFilter] = useState('All');
  const [zoneFilter, setZoneFilter] = useState('All');
  const [verifFilter, setVerifFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'cost_desc' | 'questions_desc' | 'name'>('cost_desc');
  const [selected, setSelected] = useState<ProjectItem | null>(LEDGER_DATA.projects[0]);

  const sectors = useMemo(() => ['All', ...Array.from(new Set(LEDGER_DATA.projects.map((p) => p.sector)))], []);
  const zones = useMemo(() => ['All', ...Array.from(new Set(LEDGER_DATA.projects.map((p) => p.zone)))], []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...LEDGER_DATA.projects]
      .filter((p) => {
        if (sectorFilter !== 'All' && p.sector !== sectorFilter) return false;
        if (zoneFilter !== 'All' && p.zone !== zoneFilter) return false;
        if (verifFilter !== 'All' && p.verification !== verifFilter) return false;
        if (q) {
          const hay = [p.name, p.sector, p.zone, p.contractor, ...p.lgas, ...p.open_questions].join(' ').toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'cost_desc') return (b.disclosed_cost_bn ?? -1) - (a.disclosed_cost_bn ?? -1);
        if (sortBy === 'questions_desc') return b.open_questions.length - a.open_questions.length;
        return a.name.localeCompare(b.name);
      });
  }, [search, sectorFilter, zoneFilter, verifFilter, sortBy]);

  const badgeStyle = (v: string) => {
    if (v === 'Verified Disclosed') return 'bg-emerald-100 text-emerald-900 ring-1 ring-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30';
    if (v === 'Partially Itemized') return 'bg-sky-100 text-sky-900 ring-1 ring-sky-300 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30';
    return 'bg-amber-100 text-amber-900 ring-1 ring-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/40';
  };

  const filteredSum = filtered.reduce((acc, p) => acc + (p.disclosed_cost_bn ?? 0), 0);

  return (
    <div className="animate-tab-in space-y-5">
      <div className="civic-card rounded-2xl p-4">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative sm:col-span-2 lg:col-span-4">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search project, LGA, contractor, or question..."
              className="w-full rounded-xl border border-emerald-200 bg-white py-2 pr-8 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#008751] focus:outline-none dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-white"
            />
            {search && (
              <button onClick={() => { haptics.tap(); setSearch(''); }} className="absolute top-2.5 right-2.5 text-slate-400 hover:text-slate-700">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <select value={sectorFilter} onChange={(e) => { haptics.tap(); setSectorFilter(e.target.value); }} className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs text-slate-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100 lg:col-span-2">
            {sectors.map((s) => (<option key={s} value={s}>Sector: {s}</option>))}
          </select>

          <select value={zoneFilter} onChange={(e) => { haptics.tap(); setZoneFilter(e.target.value); }} className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs text-slate-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100 lg:col-span-2">
            {zones.map((z) => (<option key={z} value={z}>Zone: {z}</option>))}
          </select>

          <select value={verifFilter} onChange={(e) => { haptics.tap(); setVerifFilter(e.target.value); }} className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs text-slate-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100 lg:col-span-2">
            <option value="All">Flag: All</option>
            <option value="Open Questions">Open Questions (?)</option>
            <option value="Partially Itemized">Partially Itemized</option>
            <option value="Verified Disclosed">Verified Disclosed</option>
          </select>

          <select value={sortBy} onChange={(e) => { haptics.tap(); setSortBy(e.target.value as typeof sortBy); }} className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs text-slate-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100 lg:col-span-2">
            <option value="cost_desc">Sort: Highest Cost</option>
            <option value="questions_desc">Sort: Most Questions</option>
            <option value="name">Sort: A → Z</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-emerald-200/75">
          <span>
            Showing <strong className="text-slate-900 dark:text-white">{filtered.length}</strong> of {LEDGER_DATA.projects.length} programs · Disclosed sum:{' '}
            <strong className="font-mono-num text-[#006b3f] dark:text-emerald-300">{formatMoneyBn(filteredSum, currencyMode, fxRate)}</strong>
          </span>
          <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300">Tap any project to inspect its full Audit Dossier</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="civic-card overflow-hidden rounded-2xl xl:col-span-7">
          <div className="max-h-[640px] overflow-y-auto divide-y divide-emerald-100 dark:divide-emerald-900/50">
            {filtered.map((p) => {
              const isSel = selected?.id === p.id;
              return (
                <div
                  key={p.id}
                  onClick={() => { haptics.select(); setSelected(p); }}
                  className={`cursor-pointer p-3.5 transition ${isSel ? 'bg-emerald-50/90 dark:bg-emerald-900/40' : 'hover:bg-emerald-50/40 dark:hover:bg-emerald-950/40'}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono-num text-[10px] font-bold text-slate-500">{p.id}</span>
                        <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-200">{p.sector}</span>
                        <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${badgeStyle(p.verification)}`}>
                          {p.verification === 'Open Questions' ? <HelpCircle className="h-2.5 w-2.5" /> : p.verification === 'Verified Disclosed' ? <CheckCircle2 className="h-2.5 w-2.5" /> : <AlertTriangle className="h-2.5 w-2.5" />}
                          {p.verification}
                        </span>
                      </div>
                      <div className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{p.name}</div>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-emerald-300/70">
                        {p.zone} · {p.lgas.slice(0, 3).join(', ')}{p.lgas.length > 3 ? ` +${p.lgas.length - 3}` : ''}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono-num text-sm font-extrabold text-[#006b3f] dark:text-emerald-300">
                        {formatMoneyBn(p.disclosed_cost_bn, currencyMode, fxRate)}
                      </div>
                      {p.implied_unit_cost_bn !== null && (
                        <div className="font-mono-num text-[10px] text-slate-500 dark:text-emerald-300/70">
                          {formatMoneyBn(p.implied_unit_cost_bn, currencyMode, fxRate)} · {p.unit_label}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <SourcePills ids={p.source_ids} compact />
                    <span className="text-[10.5px] font-semibold text-amber-700 dark:text-amber-300">
                      {p.open_questions.length} open question{p.open_questions.length === 1 ? '' : 's'} (?)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="civic-card rounded-2xl p-5 xl:col-span-5">
          {selected && (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="font-mono-num rounded bg-slate-100 px-2 py-0.5 font-bold text-slate-700 dark:bg-emerald-950 dark:text-emerald-200">{selected.id}</span>
                    <span className="rounded bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-200">{selected.sector}</span>
                    <span className={`rounded px-2 py-0.5 font-semibold ${badgeStyle(selected.verification)}`}>{selected.verification}</span>
                  </div>
                  <h3 className="font-editorial mt-2 text-xl font-bold text-slate-900 dark:text-white">{selected.name}</h3>
                </div>
                <FileSearch className="h-5 w-5 shrink-0 text-[#008751] dark:text-emerald-400" />
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-xl border border-emerald-100 bg-[#f7fbf8] p-3 text-xs dark:border-emerald-900/60 dark:bg-emerald-950/35">
                <div>
                  <div className="text-[10px] uppercase text-slate-500">Disclosed Cost</div>
                  <div className="font-mono-num mt-0.5 text-lg font-extrabold text-[#006b3f] dark:text-emerald-300">
                    {formatMoneyBn(selected.disclosed_cost_bn, currencyMode, fxRate)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-slate-500">Implied Unit Rate</div>
                  <div className="font-mono-num mt-0.5 text-base font-bold text-slate-900 dark:text-white">
                    {selected.implied_unit_cost_bn !== null ? formatMoneyBn(selected.implied_unit_cost_bn, currencyMode, fxRate) : 'Undisclosed'}
                  </div>
                  <div className="text-[10px] text-slate-500">{selected.unit_label}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-slate-500">Contractor / Agency</div>
                  <div className="mt-0.5 font-semibold text-slate-800 dark:text-emerald-100">{selected.contractor}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-slate-500">Status</div>
                  <div className="mt-0.5 font-semibold text-slate-800 dark:text-emerald-100">{selected.status} ({selected.year})</div>
                </div>
                <div className="col-span-2">
                  <div className="text-[10px] uppercase text-slate-500">Funding &amp; LGAs Covered</div>
                  <div className="mt-0.5 text-slate-700 dark:text-emerald-200">{selected.funding_source} · <strong>{selected.lgas.join(', ')}</strong></div>
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-800/50 dark:bg-emerald-950/35">
                <div className="text-xs font-bold text-[#006b3f] dark:text-emerald-300">Official Government Rationale &amp; Scope</div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-emerald-100/85">{selected.official_rationale}</p>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 dark:border-amber-800/50 dark:bg-amber-950/25">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                  <HelpCircle className="h-4 w-4" />
                  Documented Open Questions ({selected.open_questions.length})
                </div>
                <ul className="mt-2 space-y-2 text-xs leading-relaxed text-amber-950 dark:text-amber-100/90">
                  {selected.open_questions.map((q, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="font-mono-num mt-0.5 rounded bg-amber-200 px-1.5 text-[10px] font-bold text-amber-900 dark:bg-amber-500/30 dark:text-amber-200">?{i + 1}</span>
                      <span>{q}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-emerald-100 pt-3 dark:border-emerald-900/50">
                <div className="mb-2 text-[10.5px] font-bold uppercase tracking-wide text-slate-500">Tap Source Pill to Verify Citation</div>
                <SourcePills ids={selected.source_ids} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
