import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Building2,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Droplets,
  ExternalLink,
  FileSearch,
  GraduationCap,
  HelpCircle,
  HeartPulse,
  Info,
  Layers,
  MapPin,
  Route,
  Scale,
  School,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { LEDGER_DATA } from '../data/ledgerData';
import { getSectorVisual, SITE_VISUALS } from '../data/projectVisuals';
import { SectionVisualBanner } from '../components/SectionVisualBanner';
import { LegalProtectionBanner } from '../components/LegalProtectionBanner';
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

const EVIDENCE_STATUSES = [
  'All',
  'Cost Discrepancy Identified',
  'Disputed',
  'Unverified',
  'Partially Verified',
  'Verified',
] as const;

const statusBadgeStyle = (status: string) => {
  switch (status) {
    case 'Verified':
      return 'bg-emerald-100 text-emerald-900 ring-1 ring-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/35';
    case 'Partially Verified':
      return 'bg-sky-100 text-sky-900 ring-1 ring-sky-300 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/35';
    case 'Disputed':
      return 'bg-violet-100 text-violet-900 ring-1 ring-violet-300 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-500/35';
    case 'Cost Discrepancy Identified':
      return 'bg-rose-100 text-rose-900 ring-1 ring-rose-300 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/40';
    case 'Unverified':
    default:
      return 'bg-amber-100 text-amber-900 ring-1 ring-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/40';
  }
};

const statusIcon = (status: string) => {
  switch (status) {
    case 'Verified':
      return <CheckCircle2 className="h-3 w-3" />;
    case 'Cost Discrepancy Identified':
      return <Scale className="h-3 w-3" />;
    case 'Disputed':
      return <ShieldAlert className="h-3 w-3" />;
    case 'Unverified':
      return <HelpCircle className="h-3 w-3" />;
    default:
      return <Info className="h-3 w-3" />;
  }
};

const oppIcon = (key: string) => {
  switch (key) {
    case 'classrooms_3blk':
      return <School className="h-4 w-4 text-sky-600 dark:text-sky-400" />;
    case 'phc_upgrade':
      return <HeartPulse className="h-4 w-4 text-rose-600 dark:text-rose-400" />;
    case 'std_road_km':
      return <Route className="h-4 w-4 text-amber-600 dark:text-amber-400" />;
    case 'solar_borehole':
      return <Droplets className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />;
    case 'bursaries':
    default:
      return <GraduationCap className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />;
  }
};

export const ProjectsTab: React.FC<ProjectsTabProps> = ({
  currencyMode,
  fxRate,
  initialSearch = '',
}) => {
  const [search, setSearch] = useState(initialSearch);
  const [sectorFilter, setSectorFilter] = useState('All');
  const [zoneFilter, setZoneFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'discrepancy_desc' | 'cost_desc' | 'questions_desc' | 'name'>('discrepancy_desc');
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);
  const [showOppAssumptions, setShowOppAssumptions] = useState(false);
  const [selected, setSelected] = useState<ProjectItem | null>(
    () => LEDGER_DATA.projects.find((p) => p.id === 'PRJ-05') ?? LEDGER_DATA.projects[0]
  );
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const audit = LEDGER_DATA.audit_reconciliation;

  const sourceMap = useMemo(() => {
    const map: Record<string, (typeof LEDGER_DATA.sources)[number]> = {};
    LEDGER_DATA.sources.forEach((s) => {
      map[s.id] = s;
    });
    return map;
  }, []);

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

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { All: LEDGER_DATA.projects.length };
    LEDGER_DATA.projects.forEach((p) => {
      counts[p.evidence_status] = (counts[p.evidence_status] ?? 0) + 1;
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
        if (statusFilter !== 'All' && p.evidence_status !== statusFilter) return false;
        if (q) {
          const hay = [
            p.id,
            p.name,
            p.sector,
            p.zone,
            p.contractor,
            p.evidence_status,
            p.figure_type,
            ...p.lgas,
            ...p.open_questions,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'discrepancy_desc') {
          const da = a.cost_analysis.potential_discrepancy_bn ?? -1;
          const db = b.cost_analysis.potential_discrepancy_bn ?? -1;
          if (db !== da) return db - da;
          return (b.disclosed_cost_bn ?? -1) - (a.disclosed_cost_bn ?? -1);
        }
        if (sortBy === 'cost_desc') return (b.disclosed_cost_bn ?? -1) - (a.disclosed_cost_bn ?? -1);
        if (sortBy === 'questions_desc') return b.open_questions.length - a.open_questions.length;
        return a.name.localeCompare(b.name);
      });
  }, [search, sectorFilter, zoneFilter, statusFilter, sortBy]);

  const filteredNetSum = filtered
    .filter((p) => !p.overlap_excluded)
    .reduce((acc, p) => acc + (p.disclosed_cost_bn ?? 0), 0);
  const filteredOverlapSum = filtered
    .filter((p) => p.overlap_excluded)
    .reduce((acc, p) => acc + (p.disclosed_cost_bn ?? 0), 0);

  const activeBannerImage =
    sectorFilter === 'All' ? SITE_VISUALS.roads : getSectorVisual(sectorFilter).image;
  const activeBannerAlt =
    sectorFilter === 'All'
      ? 'Illustrative Katsina public infrastructure projects visual'
      : getSectorVisual(sectorFilter).alt;

  const handleSelectProject = (p: ProjectItem) => {
    haptics.select();
    setSelected(p);
    setShowOppAssumptions(false);
    trackEvent('project_inspect', 'projects', `${p.id}: ${p.name.slice(0, 60)}`);
    if (typeof window !== 'undefined' && window.innerWidth < 1280) {
      setMobileSheetOpen(true);
    }
  };

  const renderDossier = (item: ProjectItem, isMobileSheet = false) => {
    const vis = getSectorVisual(item.sector);
    const ca = item.cost_analysis;
    const opp = item.opportunity_cost;

    // Bar scaling for Cost Analysis visual comparator
    const maxBarVal = Math.max(
      ca.claimed_cost_bn ?? 0,
      ca.highest_reasonable_bn ?? 0,
      ca.realistic_high_bn ?? 0,
      1
    );
    const pct = (v: number | null) =>
      v !== null ? Math.min(100, Math.max(4, Math.round((v / maxBarVal) * 100))) : 0;

    return (
      <div className={isMobileSheet ? 'space-y-4' : 'space-y-4'}>
        {/* Dossier Visual Header */}
        <div className="relative h-40 w-full overflow-hidden rounded-2xl">
          <img
            src={vis.image}
            alt={vis.alt}
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/45 to-slate-950/15" />

          <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 pr-12">
            <span className="font-mono-num rounded-md bg-white/95 px-2 py-0.5 text-[10.5px] font-bold text-slate-950 shadow-sm">
              {item.id}
            </span>
            <span className="rounded-md bg-black/65 px-2 py-0.5 text-[10.5px] font-semibold text-white backdrop-blur-sm">
              {item.sector}
            </span>
            <span className="rounded-md bg-emerald-500/85 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
              {item.figure_type}
            </span>
          </div>

          {isMobileSheet && (
            <button
              onClick={() => {
                haptics.tap();
                setMobileSheetOpen(false);
              }}
              aria-label="Close project audit dossier"
              className="touch-press absolute top-3 right-3 rounded-full bg-black/65 p-1.5 text-white backdrop-blur-md hover:bg-black/80"
            >
              <X className="h-4 w-4" />
            </button>
          )}

          <div className="absolute right-3 bottom-3 left-3">
            <h3 className="font-editorial text-base leading-snug font-bold text-white sm:text-lg">
              {item.name}
            </h3>
          </div>
        </div>

        {/* Evidence Classification & Overlap Quarantine Banner */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold ${statusBadgeStyle(item.evidence_status)}`}
          >
            {statusIcon(item.evidence_status)}
            {item.evidence_status}
          </span>
          {item.overlap_excluded && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-2.5 py-1 text-[11px] font-bold text-white">
              <Layers className="h-3 w-3" /> Overlap Excluded from Net Sum
            </span>
          )}
          <span className="rounded-lg bg-slate-100 px-2 py-1 text-[10.5px] font-semibold text-slate-700 dark:bg-white/[0.06] dark:text-slate-300">
            {item.year}
          </span>
        </div>

        {item.overlap_note && (
          <div className="rounded-xl border border-violet-300/80 bg-violet-50/90 p-3 text-[11.5px] leading-relaxed text-violet-950 dark:border-violet-500/35 dark:bg-violet-950/30 dark:text-violet-100">
            <div className="flex items-center gap-1.5 font-bold text-violet-800 dark:text-violet-300">
              <Layers className="h-3.5 w-3.5 shrink-0" /> Double-Counting Prevention Note
            </div>
            <p className="mt-1">{item.overlap_note}</p>
          </div>
        )}

        {/* Key Specs Grid */}
        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl bg-[#f5faf7] p-3 dark:bg-[#161922]">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Claimed {item.figure_type}
            </div>
            <div className="font-mono-num mt-0.5 text-base font-extrabold text-slate-900 dark:text-white">
              {item.disclosed_cost_bn !== null
                ? formatMoneyBn(item.disclosed_cost_bn, currencyMode, fxRate)
                : 'Cost Undisclosed'}
            </div>
          </div>
          <div className="rounded-xl bg-[#f5faf7] p-3 dark:bg-[#161922]">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Implied Unit Rate
            </div>
            <div className="font-mono-num mt-0.5 text-sm font-bold text-[#006b3f] dark:text-emerald-300">
              {item.implied_unit_cost_bn !== null
                ? `₦${item.implied_unit_cost_bn}B`
                : 'Not Itemized'}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400">{item.unit_label}</div>
          </div>
        </div>

        {/* Official Q3 2026 BPR Table 20 Cash Disbursement Verification */}
        {(item.bpr_2026_q3_budget_bn !== null || item.bpr_2026_q3_actual_bn !== null || item.bpr_2026_q3_note) && (
          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3 text-[11.5px] dark:border-emerald-500/25 dark:bg-emerald-950/20">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#006b3f] dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" /> Primary Q3 2026 BPR Treasury Check
              </span>
              {item.bpr_2026_q3_actual_bn !== null && (
                <span
                  className={`font-mono-num rounded-md px-2 py-0.5 text-[10.5px] font-bold ${
                    item.bpr_2026_q3_actual_bn === 0
                      ? 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300'
                      : 'bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200'
                  }`}
                >
                  9M 2026 Cash Paid: {formatMoneyBn(item.bpr_2026_q3_actual_bn, currencyMode, fxRate)}
                </span>
              )}
            </div>
            <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-200">
              {item.bpr_2026_q3_note}
            </p>
          </div>
        )}

        {/* ============================================================ */}
        {/* PART 3: EVIDENCE-BASED COST ANALYSIS PANEL                    */}
        {/* ============================================================ */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs dark:border-white/[0.1] dark:bg-[#141720]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
              <Calculator className="h-4 w-4 text-[#008751] dark:text-emerald-400" />
              Evidence-Based Market Cost Analysis
            </div>
            <SourcePills ids={ca.benchmark_source_ids} compact />
          </div>

          <div
            className={`mt-2 rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${
              ca.potential_discrepancy_bn !== null
                ? 'bg-rose-50 text-rose-900 ring-1 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-200 dark:ring-rose-500/35'
                : ca.has_defensible_benchmark
                  ? 'bg-emerald-50 text-emerald-900 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-200 dark:ring-emerald-500/35'
                  : 'bg-slate-100 text-slate-700 dark:bg-white/[0.06] dark:text-slate-300'
            }`}
          >
            {ca.discrepancy_label}
          </div>

          {/* Structured Cost Comparator Bars (Only When Defensible Benchmark Exists) */}
          {ca.has_defensible_benchmark && ca.claimed_cost_bn !== null && (
            <div className="mt-3 space-y-2.5 text-[11px]">
              {/* Claimed Cost */}
              <div>
                <div className="flex justify-between font-semibold">
                  <span className="text-slate-700 dark:text-slate-200">Government Claimed Cost</span>
                  <span className="font-mono-num font-extrabold text-slate-950 dark:text-white">
                    {formatMoneyBn(ca.claimed_cost_bn, currencyMode, fxRate)}
                  </span>
                </div>
                <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.07]">
                  <div
                    style={{ width: `${pct(ca.claimed_cost_bn)}%` }}
                    className={`h-full rounded-full ${
                      ca.potential_discrepancy_bn !== null ? 'bg-rose-500' : 'bg-[#008751]'
                    }`}
                  />
                </div>
              </div>

              {/* Realistic Market Range */}
              {ca.realistic_low_bn !== null && ca.realistic_high_bn !== null && (
                <div>
                  <div className="flex justify-between font-semibold">
                    <span className="text-slate-600 dark:text-slate-300">Estimated Realistic Range</span>
                    <span className="font-mono-num font-bold text-[#006b3f] dark:text-emerald-300">
                      {formatMoneyBn(ca.realistic_low_bn, currencyMode, fxRate)} –{' '}
                      {formatMoneyBn(ca.realistic_high_bn, currencyMode, fxRate)}
                    </span>
                  </div>
                  <div className="relative mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.07]">
                    <div
                      style={{
                        marginLeft: `${pct(ca.realistic_low_bn)}%`,
                        width: `${Math.max(4, pct(ca.realistic_high_bn) - pct(ca.realistic_low_bn))}%`,
                      }}
                      className="h-full rounded-full bg-emerald-500"
                    />
                  </div>
                </div>
              )}

              {/* Highest Reasonable Estimated Cost */}
              {ca.highest_reasonable_bn !== null && (
                <div>
                  <div className="flex justify-between font-semibold">
                    <span className="text-slate-600 dark:text-slate-300">
                      Highest Reasonable Cost Ceiling
                    </span>
                    <span className="font-mono-num font-bold text-sky-700 dark:text-sky-300">
                      {formatMoneyBn(ca.highest_reasonable_bn, currencyMode, fxRate)}
                    </span>
                  </div>
                  <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.07]">
                    <div
                      style={{ width: `${pct(ca.highest_reasonable_bn)}%` }}
                      className="h-full rounded-full bg-sky-500"
                    />
                  </div>
                </div>
              )}

              {/* Potential Cost Discrepancy Callout */}
              {ca.potential_discrepancy_bn !== null && (
                <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50/90 px-3 py-2 dark:border-rose-500/35 dark:bg-rose-950/35">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                      Estimated Potential Cost Discrepancy
                    </div>
                    <div className="text-[10.5px] text-rose-800/85 dark:text-rose-200/80">
                      Claimed Cost minus Generous Ceiling (BOQ verification required)
                    </div>
                  </div>
                  <div className="font-mono-num text-base font-black text-rose-700 dark:text-rose-300">
                    +{formatMoneyBn(ca.potential_discrepancy_bn, currencyMode, fxRate)}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Detailed Assumptions */}
          <div className="mt-3">
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Benchmark Assumptions &amp; Scope Basis
            </div>
            <ul className="mt-1.5 space-y-1 text-[11.5px] leading-relaxed text-slate-700 dark:text-slate-300">
              {ca.assumptions.map((a, idx) => (
                <li key={idx} className="flex gap-1.5">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#008751] dark:bg-emerald-400" />
                  <span>{a}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Market Comparables Table */}
          {ca.market_comparables.length > 0 && (
            <div className="mt-3">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Comparable Nigerian Market Prices &amp; Peer Benchmarks
              </div>
              <div className="mt-1.5 divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-slate-50/70 dark:divide-white/[0.06] dark:border-white/[0.08] dark:bg-[#191d28]">
                {ca.market_comparables.map((comp, idx) => (
                  <div key={idx} className="flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-2 text-[11px]">
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-slate-800 dark:text-slate-100">{comp.label}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">{comp.source}</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-num font-bold text-[#006b3f] dark:text-emerald-300">
                        {comp.rate}
                      </span>
                      <SourcePills ids={[comp.source_id]} compact />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Objective Explanation & Legal Distinction */}
          <p className="mt-3 text-[11.5px] leading-relaxed text-slate-700 dark:text-slate-300">
            {ca.assessment_explanation}
          </p>
          <div className="mt-2.5 flex items-start gap-1.5 rounded-lg bg-slate-100/90 px-2.5 py-1.5 text-[10.5px] font-semibold text-slate-700 dark:bg-white/[0.05] dark:text-slate-300">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#008751] dark:text-emerald-400" />
            <span>{ca.legal_distinction}</span>
          </div>
        </div>

        {/* ============================================================ */}
        {/* PART 4: WHAT ELSE THIS AMOUNT COULD HAVE ACHIEVED            */}
        {/* ============================================================ */}
        {opp && (
          <div className="rounded-2xl border border-amber-300/75 bg-gradient-to-br from-amber-50/90 via-white to-emerald-50/50 p-3.5 dark:border-amber-500/30 dark:from-amber-950/25 dark:via-[#141720] dark:to-emerald-950/20">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-950 dark:text-amber-200">
                <Sparkles className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                What Else {formatMoneyBn(opp.basis_amount_bn, currencyMode, fxRate)} Could Have Funded
              </div>
              <span className="rounded-md bg-amber-200/80 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-amber-950 dark:bg-amber-500/20 dark:text-amber-200">
                Illustrative Opportunity Cost
              </span>
            </div>

            <p className="mt-1 text-[11px] font-medium text-slate-700 dark:text-slate-300">
              {opp.basis_label}
            </p>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {opp.items.map((eq) => (
                <div
                  key={eq.key}
                  className="flex items-center gap-2.5 rounded-xl border border-amber-200/70 bg-white/90 p-2.5 dark:border-white/[0.08] dark:bg-[#191d28]"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-white/[0.06]">
                    {oppIcon(eq.key)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-mono-num text-sm font-black text-slate-950 dark:text-white">
                      {eq.quantity.toLocaleString()}
                    </div>
                    <div className="leading-snug text-[10.5px] font-semibold text-slate-700 dark:text-slate-200">
                      {eq.label}
                    </div>
                    <div className="text-[9.5px] text-slate-500 dark:text-slate-400">
                      at {eq.unit_cost_label} ({eq.source_id})
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                haptics.tap();
                setShowOppAssumptions((v) => !v);
              }}
              className="mt-2.5 inline-flex items-center gap-1 text-[10.5px] font-bold text-[#006b3f] hover:underline dark:text-emerald-400"
            >
              {showOppAssumptions ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              {showOppAssumptions ? 'Hide unit-cost assumptions & sources' : 'View sourced Katsina/Nigerian unit-cost assumptions'}
            </button>

            {showOppAssumptions && (
              <div className="mt-2 space-y-1.5 rounded-xl border border-slate-200/80 bg-white/80 p-2.5 text-[10.5px] text-slate-600 dark:border-white/[0.08] dark:bg-[#111318] dark:text-slate-300">
                {opp.items.map((eq) => (
                  <div key={eq.key} className="flex items-start justify-between gap-2">
                    <span>
                      <strong className="text-slate-800 dark:text-slate-100">{eq.label}:</strong>{' '}
                      {eq.assumption}
                    </span>
                    <SourcePills ids={[eq.source_id]} compact />
                  </div>
                ))}
              </div>
            )}

            <p className="mt-2.5 border-t border-amber-200/60 pt-2 text-[10px] leading-relaxed text-slate-600 italic dark:border-white/[0.08] dark:text-slate-400">
              {opp.disclaimer}
            </p>
          </div>
        )}

        {/* Metadata Block */}
        <div className="space-y-1.5 rounded-xl border border-emerald-100 bg-white/80 p-3 text-xs dark:border-white/[0.08] dark:bg-[#161922]">
          <div className="flex items-start gap-2">
            <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#008751] dark:text-emerald-400" />
            <span className="text-slate-700 dark:text-slate-200">
              <strong>Contractor:</strong> {item.contractor}
            </span>
          </div>
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#008751] dark:text-emerald-400" />
            <span className="text-slate-700 dark:text-slate-200">
              <strong>LGAs:</strong> {item.lgas.join(', ')} ({item.zone})
            </span>
          </div>
          <div className="flex items-start gap-2">
            <Layers className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#008751] dark:text-emerald-400" />
            <span className="text-slate-700 dark:text-slate-200">
              <strong>Funding &amp; Status:</strong> {item.funding_source} · {item.status}
            </span>
          </div>
        </div>

        {/* Official Rationale */}
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs leading-relaxed text-slate-700 dark:border-white/[0.1] dark:bg-[#161922] dark:text-slate-200">
          <div className="font-bold text-[#006b3f] dark:text-emerald-300">
            Official Project Rationale &amp; Scope
          </div>
          <p className="mt-1">{item.official_rationale}</p>
        </div>

        {/* Open Accountability Questions */}
        <div className="rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-xs leading-relaxed text-amber-950 dark:border-amber-800/50 dark:bg-amber-950/25 dark:text-amber-100">
          <div className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
            <AlertTriangle className="h-3.5 w-3.5" /> Open Audit &amp; Disclosure Questions ({item.open_questions.length})
          </div>
          <ul className="mt-1.5 list-disc space-y-1.5 pl-4">
            {item.open_questions.map((q, idx) => (
              <li key={idx}>{q}</li>
            ))}
          </ul>
        </div>

        {/* ============================================================ */}
        {/* PART 2: ACCESSIBLE PER-PROJECT EVIDENCE TRAIL                */}
        {/* ============================================================ */}
        <div className="rounded-2xl border border-emerald-100 bg-[#f7fbf8] p-3.5 dark:border-white/[0.08] dark:bg-[#161922]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
              <BookOpen className="h-3.5 w-3.5 text-[#008751] dark:text-emerald-400" />
              Traceable Evidence Trail ({item.evidence_trail.length})
            </div>
            <SourcePills ids={item.source_ids} compact />
          </div>

          <div className="mt-2.5 space-y-2.5">
            {item.evidence_trail.map((ev, idx) => {
              const src = sourceMap[ev.source_id];
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-emerald-200/70 bg-white p-2.5 text-[11px] dark:border-white/[0.08] dark:bg-[#111318]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono-num rounded bg-[#008751] px-1.5 py-0.5 text-[9.5px] font-bold text-white">
                        {ev.source_id}
                      </span>
                      {src && (
                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9.5px] font-semibold text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-300">
                          {src.evidence_tier}
                        </span>
                      )}
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {ev.role}
                      </span>
                    </div>
                    <span className="font-mono-num text-[9.5px] text-slate-500 dark:text-slate-400">
                      Pub: {ev.pub_date} · {ev.period}
                    </span>
                  </div>
                  <p className="mt-1.5 leading-relaxed text-slate-700 dark:text-slate-200">
                    {ev.exact_claim}
                  </p>
                  <div className="mt-1 text-[10px] text-amber-800 dark:text-amber-300/90">
                    <strong>Limitation:</strong> {ev.limitation}
                  </div>
                  {src && (
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => haptics.tap()}
                      className="mt-1.5 inline-flex items-center gap-1 text-[10.5px] font-bold text-[#008751] hover:underline dark:text-emerald-400"
                    >
                      Open Direct Source ({src.publisher}) <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="animate-tab-in space-y-5">
      {/* Dynamic Sector-Aware Editorial Visual Header */}
      <SectionVisualBanner
        image={activeBannerImage}
        alt={activeBannerAlt}
        eyebrow="Forensic Projects Flagging · Market Cost Analysis · Opportunity Cost"
        title={
          sectorFilter === 'All'
            ? 'Audited Projects Registry & Cost Analysis'
            : `${sectorFilter} — Audited Contracts & Cost Check`
        }
        subtitle={`De-duplicated net awards: ${formatMoneyBn(audit.disclosed_projects_net_bn, currencyMode, fxRate)} (₦${audit.disclosed_projects_overlap_excluded_bn}B overlaps quarantined). Inspect evidence-based market ceilings, Q3 2026 BPR cash paid, and illustrative opportunity costs.`}
        icon={<FileSearch className="h-3.5 w-3.5" />}
        metricLabel="Quantified Cost Discrepancies"
        metricValue={`${formatMoneyBn(audit.cost_discrepancy_total_bn, currencyMode, fxRate)} (${audit.cost_discrepancy_projects_count} flagged)`}
        sourceIds={['SRC-12', 'SRC-16', 'SRC-03', 'SRC-28']}
        accentColor="emerald"
      />

      {/* Top Forensic Reconciliation KPI Bar (4 Cards) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="civic-card rounded-2xl p-3.5">
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Net De-Duplicated Awards
          </div>
          <div className="font-mono-num mt-1 text-xl font-black text-slate-950 dark:text-white">
            {formatMoneyBn(audit.disclosed_projects_net_bn, currencyMode, fxRate)}
          </div>
          <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
            Excludes <strong>{formatMoneyBn(audit.disclosed_projects_overlap_excluded_bn, currencyMode, fxRate)}</strong> quarantined overlaps (PRJ-02, PRJ-13, PRJ-16). Multi-year awards ≠ annual BPR cash.
          </p>
        </div>

        <div className="civic-card rounded-2xl border-rose-200/80 p-3.5 dark:border-rose-500/25">
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
            Cost Discrepancies Quantified
          </div>
          <div className="font-mono-num mt-1 text-xl font-black text-rose-700 dark:text-rose-300">
            {formatMoneyBn(audit.cost_discrepancy_total_bn, currencyMode, fxRate)}
          </div>
          <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
            Across <strong>{audit.cost_discrepancy_projects_count} projects</strong> exceeding generous Nigerian market ceilings (BOQs unpublished).
          </p>
        </div>

        <div className="civic-card rounded-2xl border-emerald-200/80 p-3.5 dark:border-emerald-500/25">
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#006b3f] dark:text-emerald-300">
            Cleared / Benchmark-Consistent
          </div>
          <div className="font-mono-num mt-1 text-xl font-black text-[#006b3f] dark:text-emerald-300">
            {statusCounts['Verified'] ?? 0} Verified · 2 Cleared
          </div>
          <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
            PRJ-04 (Sabuwa ₦0.67B/km), PRJ-09 (₦0.53B/km), PRJ-14, PRJ-17 (dry-season), PRJ-19 &amp; PRJ-22 cleared of overpricing.
          </p>
        </div>

        <div className="civic-card rounded-2xl border-amber-200/80 p-3.5 dark:border-amber-500/25">
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
            e-Procurement Disclosure Score
          </div>
          <div className="font-mono-num mt-1 text-xl font-black text-amber-800 dark:text-amber-300">
            5 / 11 (BudgIT Q2 2026)
          </div>
          <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
            BudgIT SFTL Q2 2026: <em>&ldquo;No contracts were available on the e-Procurement portal.&rdquo;</em>
          </p>
        </div>
      </div>

      {/* Court-Defensible Legal & Methodological Distinction Banner */}
      <LegalProtectionBanner
        variant="compact"
        contextNote="All project figures, road costs, and procurement records below are compiled strictly via Open-Source Intelligence (OSINT) from Katsina BPRs, official announcements, and independent civic/media platforms. KudinKatsina cannot independently verify unpublished internal BOQs or bank vouchers and makes ZERO allegations of fraud, theft, or corruption — every Cost Discrepancy flag is a good-faith market benchmark inquiry (Sec. 39 CFRN · FOI Act 2011)."
      />

      <div className="rounded-2xl border border-emerald-200/90 bg-emerald-50/75 px-4 py-3 text-[11.5px] leading-relaxed text-slate-700 dark:border-white/[0.1] dark:bg-[#141720] dark:text-slate-300">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-bold text-[#006b3f] dark:text-emerald-300">
            <ShieldCheck className="h-4 w-4" /> Evidence Classification Standard &amp; Legal Distinction
          </span>
          <SourcePills ids={['SRC-02', 'SRC-16', 'SRC-28', 'SRC-29']} compact />
        </div>
        <p className="mt-1">
          Every project is classified transparently into <strong>Verified</strong>,{' '}
          <strong>Partially Verified</strong>, <strong>Disputed</strong>,{' '}
          <strong>Unverified</strong>, or <strong>Cost Discrepancy Identified</strong>. We strictly distinguish{' '}
          <em>apparent cost discrepancies</em> (above sourced market benchmarks),{' '}
          <em>unsupported expenditure</em>, and <em>procurement disclosure gaps</em> from{' '}
          <em>proven wrongdoing</em> (which only courts can adjudicate). Where technical BOQs are insufficient to compute a defensible cost ceiling, no overpricing figure is invented.
        </p>
      </div>

      {/* 5-Tier Evidence Classification Filter Bar */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {EVIDENCE_STATUSES.map((st) => {
          const active = statusFilter === st;
          return (
            <button
              key={st}
              onClick={() => {
                haptics.tap();
                setStatusFilter(st);
              }}
              className={`touch-press inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                active
                  ? 'bg-[#008751] text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50 dark:border-white/[0.1] dark:bg-[#161922] dark:text-slate-200'
              }`}
            >
              {st !== 'All' && statusIcon(st)}
              <span>{st}</span>
              <span
                className={`font-mono-num rounded-md px-1.5 py-0.5 text-[10px] ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600 dark:bg-white/[0.08] dark:text-slate-300'
                }`}
              >
                {statusCounts[st] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Visual Sector Filter Carousel */}
      <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
        {sectors.map((sec) => {
          const active = sectorFilter === sec;
          const thumb = sec === 'All' ? SITE_VISUALS.katsinaHero : getSectorVisual(sec).image;
          return (
            <button
              key={sec}
              onClick={() => {
                haptics.tap();
                setSectorFilter(sec);
              }}
              className={`touch-press group relative flex shrink-0 items-center gap-2.5 overflow-hidden rounded-2xl border p-1.5 pr-3.5 text-left transition ${
                active
                  ? 'border-[#008751] bg-[#008751] text-white shadow-md'
                  : 'border-emerald-200/80 bg-white text-slate-800 hover:border-[#008751]/50 dark:border-white/[0.1] dark:bg-[#161922] dark:text-slate-200'
              }`}
            >
              <img
                src={thumb}
                alt={sec}
                className="h-9 w-9 shrink-0 rounded-xl object-cover ring-1 ring-black/10"
                loading="lazy"
              />
              <div>
                <div className="text-[11.5px] leading-tight font-bold whitespace-nowrap">{sec}</div>
                <div
                  className={`font-mono-num text-[10px] ${
                    active ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {sectorCounts[sec] ?? 0} project{(sectorCounts[sec] ?? 0) === 1 ? '' : 's'}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Search + Sort + Zone Bar */}
      <div className="civic-card rounded-2xl p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search project, road, tractor, contractor, LGA (e.g. Funtua, Zobe, Mashi, Mothercat)..."
              className="w-full rounded-xl border border-emerald-200 bg-white py-2.5 pr-9 pl-10 text-xs text-slate-900 outline-none focus:border-[#008751] dark:border-white/[0.1] dark:bg-[#161922] dark:text-slate-100"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            onClick={() => {
              haptics.tap();
              setShowFiltersMobile((v) => !v);
            }}
            className="touch-press inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-950 sm:hidden dark:border-white/[0.1] dark:bg-[#161922] dark:text-slate-200"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Zone &amp; Sort</span>
          </button>

          <div
            className={`${showFiltersMobile ? 'grid' : 'hidden'} grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center`}
          >
            <select
              value={zoneFilter}
              onChange={(e) => {
                haptics.tap();
                setZoneFilter(e.target.value);
              }}
              aria-label="Filter by senatorial zone"
              className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 dark:border-white/[0.1] dark:bg-[#161922] dark:text-slate-100"
            >
              {zones.map((z) => (
                <option key={z} value={z}>
                  Zone: {z}
                </option>
              ))}
            </select>
            <select
              value={sortBy}
              onChange={(e) => {
                haptics.tap();
                setSortBy(e.target.value as 'discrepancy_desc' | 'cost_desc' | 'questions_desc' | 'name');
              }}
              aria-label="Sort projects"
              className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 dark:border-white/[0.1] dark:bg-[#161922] dark:text-slate-100"
            >
              <option value="discrepancy_desc">Sort: Highest Cost Discrepancy</option>
              <option value="cost_desc">Sort: Highest Claimed Value</option>
              <option value="questions_desc">Sort: Most Audit Questions</option>
              <option value="name">Sort: A → Z</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-emerald-100 pt-2.5 text-xs dark:border-white/[0.08]">
          <div className="text-slate-600 dark:text-slate-400">
            Showing <strong className="text-slate-900 dark:text-white">{filtered.length}</strong> of{' '}
            {LEDGER_DATA.projects.length} audited projects · Net non-overlapping sum:{' '}
            <strong className="font-mono-num text-[#006b3f] dark:text-emerald-300">
              {formatMoneyBn(filteredNetSum, currencyMode, fxRate)}
            </strong>
            {filteredOverlapSum > 0 && (
              <span className="ml-1.5 text-[11px] text-violet-700 dark:text-violet-300">
                (+{formatMoneyBn(filteredOverlapSum, currencyMode, fxRate)} quarantined overlaps)
              </span>
            )}
          </div>
          <SourcePills ids={['SRC-12', 'SRC-13', 'SRC-14', 'SRC-15', 'SRC-03']} compact />
        </div>
      </div>

      {/* Main Responsive Split: Visual Project Cards + Sticky Desktop Dossier */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:col-span-7">
          {filtered.map((p) => {
            const isSel = selected?.id === p.id;
            const vis = getSectorVisual(p.sector);
            const disc = p.cost_analysis.potential_discrepancy_bn;

            return (
              <div
                key={p.id}
                onClick={() => handleSelectProject(p)}
                className={`civic-card civic-card-interactive group cursor-pointer overflow-hidden rounded-2xl transition ${
                  isSel ? 'ring-2 ring-[#008751] dark:ring-emerald-400' : ''
                }`}
              >
                {/* Visual Strip */}
                <div className="relative h-28 w-full overflow-hidden">
                  <img
                    src={vis.image}
                    alt={vis.alt}
                    className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />

                  <div className="absolute top-2.5 left-2.5 flex flex-wrap items-center gap-1">
                    <span className="font-mono-num rounded-md bg-white/95 px-1.5 py-0.5 text-[10px] font-bold text-slate-950 shadow-sm">
                      {p.id}
                    </span>
                    <span className="rounded-md bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                      {p.figure_type}
                    </span>
                  </div>

                  {p.overlap_excluded && (
                    <span className="absolute top-2.5 right-2.5 rounded-md bg-violet-600/95 px-1.5 py-0.5 text-[9.5px] font-bold text-white shadow-sm">
                      Overlap Excl.
                    </span>
                  )}

                  <div className="absolute right-2.5 bottom-2 left-2.5 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono-num text-base leading-tight font-extrabold text-white">
                        {p.disclosed_cost_bn !== null
                          ? formatMoneyBn(p.disclosed_cost_bn, currencyMode, fxRate)
                          : 'Cost Undisclosed'}
                      </div>
                      <div className="truncate text-[10px] font-medium text-emerald-200">
                        {p.implied_unit_cost_bn !== null
                          ? `₦${p.implied_unit_cost_bn}B · ${p.unit_label}`
                          : p.unit_label}
                      </div>
                    </div>
                    {disc !== null && (
                      <span className="font-mono-num shrink-0 rounded-md bg-rose-600/95 px-2 py-0.5 text-[10px] font-extrabold text-white shadow-sm">
                        +{formatMoneyBn(disc, currencyMode, fxRate)} gap
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold ${statusBadgeStyle(p.evidence_status)}`}
                    >
                      {statusIcon(p.evidence_status)}
                      {p.evidence_status}
                    </span>
                    {p.bpr_2026_q3_actual_bn !== null && (
                      <span
                        className={`font-mono-num rounded-md px-1.5 py-0.5 text-[9.5px] font-bold ${
                          p.bpr_2026_q3_actual_bn === 0
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300'
                            : 'bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-300'
                        }`}
                      >
                        9M26 BPR: {formatMoneyBn(p.bpr_2026_q3_actual_bn, currencyMode, fxRate)}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2 line-clamp-2 text-[13.5px] leading-snug font-bold text-slate-900 dark:text-white">
                    {p.name}
                  </h3>

                  <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10.5px] text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-[#008751] dark:text-emerald-400" />
                      {p.zone}
                    </span>
                    <span className="truncate">{p.status}</span>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-emerald-100 pt-2.5 text-[11px] dark:border-white/[0.08]">
                    <span className="font-semibold text-amber-800 dark:text-amber-300">
                      {p.opportunity_cost ? 'Cost Analysis + Opportunity Cost' : `${p.open_questions.length} audit note${p.open_questions.length === 1 ? '' : 's'}`}
                    </span>
                    <span className="inline-flex items-center gap-0.5 font-bold text-[#008751] dark:text-emerald-400">
                      Inspect Audit <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}

          {filtered.length === 0 && (
            <div className="civic-card col-span-full rounded-2xl p-8 text-center text-sm text-slate-500">
              No projects match your filters. Try resetting the evidence tier, sector, or search query.
            </div>
          )}
        </div>

        {/* Desktop Sticky Project Forensic Audit Dossier */}
        <div className="hidden xl:col-span-5 xl:block">
          {selected && (
            <div className="civic-card sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl p-5">
              {renderDossier(selected, false)}
            </div>
          )}
        </div>
      </div>

      {/* Mobile / Tablet Bottom Sheet Dossier */}
      {mobileSheetOpen && selected && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/60 backdrop-blur-xs xl:hidden"
          onClick={() => {
            haptics.tap();
            setMobileSheetOpen(false);
          }}
        >
          <div
            className="animate-sheet-up max-h-[90vh] w-full overflow-y-auto rounded-t-3xl border-t border-emerald-200 bg-white p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl dark:border-white/[0.1] dark:bg-[#111318]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-emerald-200 dark:bg-white/[0.15]" />
            {renderDossier(selected, true)}
          </div>
        </div>
      )}
    </div>
  );
};
