import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChevronRight,
  FileSearch,
  HelpCircle,
  Layers,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { LEDGER_DATA } from '../data/ledgerData';
import { getSectorVisual, SITE_VISUALS } from '../data/projectVisuals';
import { SectionVisualBanner } from '../components/SectionVisualBanner';
import { SourcePills } from '../components/SourcePills';
import { type CurrencyMode, formatMoneyBn } from '../utils/format';
import { haptics } from '../utils/haptics';
import { trackEvent } from '../utils/tracker';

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
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);
  const [selected, setSelected] = useState<ProjectItem | null>(LEDGER_DATA.projects[0]);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const sectors = useMemo(
    () => ['All', ...Array.from(new Set(LEDGER_DATA.projects.map((p) => p.sector)))],
    []
  );
  const zones = useMemo(
    () => ['All', ...Array.from(new Set(LEDGER_DATA.projects.map((p) => p.zone)))],
    []
  );

  const sectorCounts = useMemo(() => {
    const counts: Record<string, number> = { All: LEDGER_DATA.projects.length };
    LEDGER_DATA.projects.forEach((p) => {
      counts[p.sector] = (counts[p.sector] ?? 0) + 1;
    });
    return counts;
  }, []);

  useEffect(() => {
    if (!mobileSheetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileSheetOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileSheetOpen]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...LEDGER_DATA.projects]
      .filter((p) => {
        if (sectorFilter !== 'All' && p.sector !== sectorFilter) return false;
        if (zoneFilter !== 'All' && p.zone !== zoneFilter) return false;
        if (verifFilter !== 'All' && p.verification !== verifFilter) return false;
        if (q) {
          const hay = [p.name, p.sector, p.zone, p.contractor, ...p.lgas, ...p.open_questions]
            .join(' ')
            .toLowerCase();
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
    if (v === 'Verified Disclosed') {
      return 'bg-emerald-100 text-emerald-900 ring-1 ring-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30';
    }
    if (v === 'Partially Itemized') {
      return 'bg-sky-100 text-sky-900 ring-1 ring-sky-300 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30';
    }
    return 'bg-amber-100 text-amber-900 ring-1 ring-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/40';
  };

  const filteredSum = filtered.reduce((acc, p) => acc + (p.disclosed_cost_bn ?? 0), 0);
  const activeBannerImage =
    sectorFilter === 'All' ? SITE_VISUALS.roads : getSectorVisual(sectorFilter).image;
  const activeBannerAlt =
    sectorFilter === 'All'
      ? 'Illustrative Katsina public infrastructure projects visual'
      : getSectorVisual(sectorFilter).alt;

  const handleSelectProject = (p: ProjectItem) => {
    haptics.select();
    setSelected(p);
    trackEvent('project_inspect', 'projects', `${p.id}: ${p.name.slice(0, 60)}`);
    if (typeof window !== 'undefined' && window.innerWidth < 1280) {
      setMobileSheetOpen(true);
    }
  };

  const renderDossier = (item: ProjectItem, isMobileSheet = false) => {
    const vis = getSectorVisual(item.sector);
    const SectorIcon = vis.icon;

    return (
      <div className="space-y-4">
        {/* Visual Hero Header */}
        <div className="relative overflow-hidden rounded-2xl bg-slate-950">
          <img
            src={vis.image}
            alt={vis.alt}
            loading="lazy"
            decoding="async"
            className="h-44 w-full object-cover object-center sm:h-48"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/15" />

          <div className="absolute top-3 right-3 left-3 flex items-center justify-between gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-bold shadow-sm ${vis.iconBgClass}`}>
              <SectorIcon className="h-3.5 w-3.5" />
              <span>{item.sector}</span>
            </span>

            {isMobileSheet ? (
              <button
                type="button"
                aria-label="Close project dossier"
                onClick={() => {
                  haptics.tap();
                  setMobileSheetOpen(false);
                }}
                className="touch-press flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-md hover:bg-black/80"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            ) : (
              <span className="rounded-full bg-black/50 px-2 py-0.5 font-mono-num text-[10px] font-bold text-white/90 backdrop-blur-sm">
                {item.id}
              </span>
            )}
          </div>

          <div className="absolute right-3 bottom-3 left-3">
            <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
              <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-white backdrop-blur-sm">
                {item.id}
              </span>
              <span className={`rounded px-2 py-0.5 text-[10px] font-semibold ${badgeStyle(item.verification)}`}>
                {item.verification}
              </span>
            </div>
            <h3 className="font-editorial text-lg font-extrabold leading-snug text-white sm:text-xl">
              {item.name}
            </h3>
            <div className="mt-1 text-[10px] text-white/70">{vis.caption}</div>
          </div>
        </div>

        {/* Cost & Metadata Grid */}
        <div className="grid grid-cols-2 gap-3 rounded-xl border border-emerald-100 bg-[#f7fbf8] p-3.5 text-xs dark:border-white/[0.08] dark:bg-[#161922]">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              Disclosed Cost
            </div>
            <div className="font-mono-num mt-0.5 text-lg font-extrabold text-[#006b3f] dark:text-emerald-300">
              {formatMoneyBn(item.disclosed_cost_bn, currencyMode, fxRate)}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              Implied Unit Rate
            </div>
            <div className="font-mono-num mt-0.5 text-base font-bold text-slate-900 dark:text-white">
              {item.implied_unit_cost_bn !== null
                ? formatMoneyBn(item.implied_unit_cost_bn, currencyMode, fxRate)
                : 'Undisclosed'}
            </div>
            <div className="text-[10px] text-slate-500">{item.unit_label}</div>
          </div>
          <div>
            <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              <Building2 className="h-3 w-3" /> Contractor / Agency
            </div>
            <div className="mt-0.5 font-semibold text-slate-800 dark:text-slate-100">
              {item.contractor}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              Status
            </div>
            <div className="mt-0.5 font-semibold text-slate-800 dark:text-slate-100">
              {item.status} ({item.year})
            </div>
          </div>
          <div className="col-span-2 border-t border-emerald-100 pt-2 dark:border-white/[0.07]">
            <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              <MapPin className="h-3 w-3" /> Funding &amp; LGAs Covered
            </div>
            <div className="mt-0.5 text-slate-700 dark:text-slate-300">
              {item.funding_source} · <strong>{item.lgas.join(', ')}</strong>
            </div>
          </div>
        </div>

        {/* Official Rationale */}
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-white/[0.1] dark:bg-[#161922]">
          <div className="text-xs font-bold text-[#006b3f] dark:text-emerald-300">
            Official Government Rationale &amp; Scope
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
            {item.official_rationale}
          </p>
        </div>

        {/* Open Questions */}
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 dark:border-amber-800/50 dark:bg-amber-950/25">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
            <HelpCircle className="h-4 w-4" />
            Documented Open Questions ({item.open_questions.length})
          </div>
          <ul className="mt-2 space-y-2 text-xs leading-relaxed text-amber-950 dark:text-amber-100/90">
            {item.open_questions.map((q, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="font-mono-num mt-0.5 rounded bg-amber-200 px-1.5 text-[10px] font-bold text-amber-900 dark:bg-amber-500/30 dark:text-amber-200">
                  ?{i + 1}
                </span>
                <span>{q}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Source Pills */}
        <div className="border-t border-emerald-100 pt-3 dark:border-white/[0.08]">
          <div className="mb-2 text-[10.5px] font-bold uppercase tracking-wide text-slate-500">
            Tap Source Pill to Verify Citation
          </div>
          <SourcePills ids={item.source_ids} />
        </div>
      </div>
    );
  };

  return (
    <div className="animate-tab-in space-y-5">
      {/* Editorial Section Hero */}
      <SectionVisualBanner
        image={activeBannerImage}
        alt={activeBannerAlt}
        eyebrow="Capital Projects & Open Audit Dossier"
        title="26 Verified State & LGA Capital Programs"
        subtitle="Inspect every disclosed road, water, health, agriculture, school, security, and ward CDP project alongside 41 documented FOI open questions (?)."
        icon={<FileSearch className="h-3.5 w-3.5" />}
        metricLabel="Disclosed Program Sum"
        metricValue={formatMoneyBn(filteredSum, currencyMode, fxRate)}
        sourceIds={['SRC-03', 'SRC-12', 'SRC-02']}
        accentColor="emerald"
      />

      {/* Horizontal Scrollable Sector Icon Pills (Native Mobile Snap Strip) */}
      <div className="no-scrollbar -mx-3 flex snap-x snap-mandatory items-center gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:px-0">
        {sectors.map((s) => {
          const isActive = sectorFilter === s;
          const vis = s === 'All' ? null : getSectorVisual(s);
          const Icon = vis ? vis.icon : Layers;
          return (
            <button
              key={s}
              type="button"
              onClick={() => {
                haptics.tap();
                setSectorFilter(s);
              }}
              className={`touch-press inline-flex shrink-0 snap-start items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition ${
                isActive
                  ? 'border-[#008751] bg-[#008751] text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 dark:border-white/10 dark:bg-[#111318] dark:text-slate-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{vis ? vis.shortLabel : 'All Sectors'}</span>
              <span
                className={`font-mono-num rounded-full px-1.5 py-0.5 text-[10px] ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-400'
                }`}
              >
                {sectorCounts[s] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Filter Controls */}
      <div className="civic-card rounded-2xl p-3.5 sm:p-4">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search project, LGA, contractor, or question..."
              className="min-h-[42px] w-full rounded-xl border border-emerald-200 bg-white py-2 pr-9 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#008751] focus:outline-none dark:border-white/[0.1] dark:bg-[#161922] dark:text-white"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  haptics.tap();
                  setSearch('');
                }}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              haptics.tap();
              setShowFiltersMobile((v) => !v);
            }}
            className={`touch-press inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold lg:hidden ${
              showFiltersMobile || zoneFilter !== 'All' || verifFilter !== 'All'
                ? 'border-[#008751] bg-emerald-50 text-[#006b3f] dark:bg-emerald-500/15 dark:text-emerald-300'
                : 'border-slate-200 bg-white text-slate-700 dark:border-white/10 dark:bg-[#161922] dark:text-slate-200'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Filter</span>
          </button>
        </div>

        <div
          className={`mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3 ${
            showFiltersMobile ? 'grid' : 'hidden lg:grid'
          }`}
        >
          <select
            value={zoneFilter}
            onChange={(e) => {
              haptics.tap();
              setZoneFilter(e.target.value);
            }}
            className="min-h-[40px] rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs text-slate-800 dark:border-white/[0.1] dark:bg-[#161922] dark:text-slate-100"
          >
            {zones.map((z) => (
              <option key={z} value={z}>
                Zone: {z}
              </option>
            ))}
          </select>

          <select
            value={verifFilter}
            onChange={(e) => {
              haptics.tap();
              setVerifFilter(e.target.value);
            }}
            className="min-h-[40px] rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs text-slate-800 dark:border-white/[0.1] dark:bg-[#161922] dark:text-slate-100"
          >
            <option value="All">Flag: All Statuses</option>
            <option value="Open Questions">Open Questions (?)</option>
            <option value="Partially Itemized">Partially Itemized</option>
            <option value="Verified Disclosed">Verified Disclosed</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => {
              haptics.tap();
              setSortBy(e.target.value as typeof sortBy);
            }}
            className="min-h-[40px] rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs text-slate-800 dark:border-white/[0.1] dark:bg-[#161922] dark:text-slate-100"
          >
            <option value="cost_desc">Sort: Highest Cost</option>
            <option value="questions_desc">Sort: Most Questions</option>
            <option value="name">Sort: A → Z</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
          <span>
            Showing <strong className="text-slate-900 dark:text-white">{filtered.length}</strong> of{' '}
            {LEDGER_DATA.projects.length} programs · Disclosed sum:{' '}
            <strong className="font-mono-num text-[#006b3f] dark:text-emerald-300">
              {formatMoneyBn(filteredSum, currencyMode, fxRate)}
            </strong>
          </span>
          <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
            Tap any project card to open its full Audit Dossier
          </span>
        </div>
      </div>

      {/* Main Split: Visual Project Cards + Sticky Desktop Inspector */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-3 xl:col-span-7">
          {filtered.length === 0 ? (
            <div className="civic-card rounded-2xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No projects match those filters. Try clearing your search or selecting <strong>All Sectors</strong>.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-1">
              {filtered.map((p) => {
                const isSel = selected?.id === p.id;
                const vis = getSectorVisual(p.sector);
                const SectorIcon = vis.icon;

                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectProject(p)}
                    className={`civic-card civic-card-interactive touch-press group flex w-full flex-col overflow-hidden rounded-2xl text-left transition sm:flex-col xl:flex-row ${
                      isSel
                        ? 'ring-2 ring-[#008751] dark:ring-emerald-400'
                        : ''
                    }`}
                  >
                    {/* Visual Thumbnail */}
                    <div className="relative h-36 w-full shrink-0 overflow-hidden bg-slate-900 xl:h-auto xl:w-44">
                      <img
                        src={vis.image}
                        alt={vis.alt}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                      <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                        <span className={`flex h-7 w-7 items-center justify-center rounded-lg shadow-sm ${vis.iconBgClass}`}>
                          <SectorIcon className="h-3.5 w-3.5" />
                        </span>
                        <span className="rounded-md bg-black/55 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-white backdrop-blur-sm">
                          {p.id}
                        </span>
                      </div>
                      <div className="absolute right-2.5 bottom-2.5 left-2.5 flex items-center justify-between gap-2 xl:hidden">
                        <span className="rounded-md bg-black/60 px-2 py-0.5 font-mono-num text-xs font-extrabold text-emerald-300 backdrop-blur-sm">
                          {formatMoneyBn(p.disclosed_cost_bn, currencyMode, fxRate)}
                        </span>
                        <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${badgeStyle(p.verification)}`}>
                          {p.verification === 'Open Questions' ? (
                            <HelpCircle className="h-2.5 w-2.5" />
                          ) : p.verification === 'Verified Disclosed' ? (
                            <CheckCircle2 className="h-2.5 w-2.5" />
                          ) : (
                            <AlertTriangle className="h-2.5 w-2.5" />
                          )}
                          {p.verification}
                        </span>
                      </div>
                    </div>

                    {/* Card Details */}
                    <div className="flex min-w-0 flex-1 flex-col justify-between p-3.5">
                      <div>
                        <div className="hidden flex-wrap items-center justify-between gap-2 xl:flex">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold ${vis.chipClass}`}>
                              <SectorIcon className="h-3 w-3" />
                              {p.sector}
                            </span>
                            <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${badgeStyle(p.verification)}`}>
                              {p.verification === 'Open Questions' ? (
                                <HelpCircle className="h-2.5 w-2.5" />
                              ) : p.verification === 'Verified Disclosed' ? (
                                <CheckCircle2 className="h-2.5 w-2.5" />
                              ) : (
                                <AlertTriangle className="h-2.5 w-2.5" />
                              )}
                              {p.verification}
                            </span>
                          </div>
                          <div className="text-right">
                            <div className="font-mono-num text-sm font-extrabold text-[#006b3f] dark:text-emerald-300">
                              {formatMoneyBn(p.disclosed_cost_bn, currencyMode, fxRate)}
                            </div>
                          </div>
                        </div>

                        <div className="mt-0.5 text-sm font-bold leading-snug text-slate-900 group-hover:text-[#006b3f] xl:mt-1.5 dark:text-white dark:group-hover:text-emerald-300">
                          {p.name}
                        </div>
                        <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span className="truncate">
                            {p.zone} · {p.lgas.slice(0, 3).join(', ')}
                            {p.lgas.length > 3 ? ` +${p.lgas.length - 3}` : ''}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-white/[0.06]">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                          <HelpCircle className="h-3.5 w-3.5" />
                          {p.open_questions.length} open question{p.open_questions.length === 1 ? '' : 's'}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#008751] dark:text-emerald-400">
                          Inspect <ChevronRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Sticky Desktop Audit Dossier Panel (xl+) */}
        <div className="hidden xl:col-span-5 xl:block">
          <div className="civic-card sticky top-20 rounded-2xl p-5">
            {selected && renderDossier(selected, false)}
          </div>
        </div>
      </div>

      {/* Native Mobile Slide-Up Bottom Sheet Audit Dossier (< xl) */}
      {mobileSheetOpen && selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selected.name}
          className="fixed inset-0 z-50 flex items-end bg-black/65 backdrop-blur-xs xl:hidden"
          onClick={() => {
            haptics.tap();
            setMobileSheetOpen(false);
          }}
        >
          <div
            className="animate-sheet-up max-h-[88vh] w-full overflow-y-auto rounded-t-3xl border-t border-slate-200 bg-white px-4 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl dark:border-white/10 dark:bg-[#111318]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-slate-300 dark:bg-white/20" />
            {renderDossier(selected, true)}
          </div>
        </div>
      )}
    </div>
  );
};
