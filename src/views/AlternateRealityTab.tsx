import React, { useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import {
  ArrowRight,
  BatteryCharging,
  CalendarRange,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Droplets,
  GraduationCap,
  HeartPulse,
  Languages,
  Layers,
  Route,
  Scale,
  Sparkles,
  Sun,
  Tractor,
  Zap,
} from 'lucide-react';
import {
  ALT_REALITY_SCENARIOS,
  ALT_REALITY_SECTORS,
  ALT_REALITY_TIMELINE,
  EFFICIENCY_DIVIDEND_BN,
  EFFICIENCY_DIVIDEND_EQUIVALENTS,
  type AltRealityScenarioId,
  type AltRealitySector,
} from '../data/alternateRealityData';
import { ALT_REALITY_VISUALS } from '../data/projectVisuals';
import { EChartBox } from '../components/EChartBox';
import { FearItselfTagline } from '../components/FearItselfTagline';
import { LegalProtectionBanner } from '../components/LegalProtectionBanner';
import { SourcePills } from '../components/SourcePills';
import { useTheme } from '../components/ThemeContext';
import { getChartTokens } from '../utils/chartTheme';
import { type CurrencyMode, formatMoneyBn } from '../utils/format';
import { haptics } from '../utils/haptics';
import { trackEvent } from '../utils/tracker';

interface AlternateRealityTabProps {
  currencyMode: CurrencyMode;
  fxRate: number;
  onNavigateTab: (tab: string) => void;
}

const sectorIcon = (id: AltRealitySector['id']) => {
  switch (id) {
    case 'solar':
      return <Sun className="h-4 w-4" />;
    case 'health':
      return <HeartPulse className="h-4 w-4" />;
    case 'education':
      return <GraduationCap className="h-4 w-4" />;
    case 'water':
      return <Droplets className="h-4 w-4" />;
    case 'roads':
      return <Route className="h-4 w-4" />;
    case 'agro':
    default:
      return <Tractor className="h-4 w-4" />;
  }
};

export const AlternateRealityTab: React.FC<AlternateRealityTabProps> = ({
  currencyMode,
  fxRate,
  onNavigateTab,
}) => {
  const { isDark } = useTheme();
  const t = getChartTokens(isDark);
  const [lang, setLang] = useState<'en' | 'ha'>('en');
  const [scenarioId, setScenarioId] = useState<AltRealityScenarioId>('state_capex');
  const [activeYearIdx, setActiveYearIdx] = useState<number>(2); // Default to Year 3 (2025–2026 full 361-ward coverage)
  const [sectorFilter, setSectorFilter] = useState<'all' | AltRealitySector['id']>('all');
  const [expandedCosts, setExpandedCosts] = useState<Record<string, boolean>>({
    solar: true,
    health: false,
    education: false,
    water: false,
    roads: false,
    agro: false,
  });

  const isHa = lang === 'ha';
  const scenario = ALT_REALITY_SCENARIOS[scenarioId];
  const includeLga = scenarioId === 'state_plus_lga';

  const sectorAmounts = useMemo(
    () =>
      ALT_REALITY_SECTORS.map((s) => ({
        ...s,
        effectiveBn: Number((s.allocationBn + (includeLga ? s.lgaBonusBn : 0)).toFixed(2)),
      })),
    [includeLga]
  );

  const allocationChartOption = useMemo<EChartsOption>(() => {
    const sorted = [...sectorAmounts].sort((a, b) => b.effectiveBn - a.effectiveBn);
    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: t.tooltipBg,
        borderColor: t.tooltipBorder,
        textStyle: { color: t.tooltipText, fontSize: 12 },
        formatter: (params: unknown) => {
          const arr = params as Array<{ dataIndex: number }>;
          const item = sorted[arr[0]?.dataIndex ?? 0];
          if (!item) return '';
          const pct = ((item.effectiveBn / scenario.totalBn) * 100).toFixed(1);
          return `<div style="max-width:260px">
            <strong>${item.shortTitle}</strong><br/>
            Allocation: <strong>${formatMoneyBn(item.effectiveBn, currencyMode, fxRate)}</strong> (${pct}%)<br/>
            <span style="opacity:0.85;font-size:11px">${item.headlineDeliverable}</span>
          </div>`;
        },
      },
      grid: { left: 8, right: 76, top: 10, bottom: 20, containLabel: true },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: t.gridLine } },
        axisLabel: {
          color: t.muted,
          fontSize: 10,
          formatter: (v: number) => `₦${v}B`,
        },
      },
      yAxis: {
        type: 'category',
        inverse: true,
        data: sorted.map((s) => s.shortTitle),
        axisLine: { lineStyle: { color: t.axisLine } },
        axisLabel: { color: t.text, fontSize: 11, fontWeight: 600 },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 24,
          data: sorted.map((s) => ({
            value: s.effectiveBn,
            itemStyle: { color: s.colorHex, borderRadius: [0, 6, 6, 0] },
          })),
          label: {
            show: true,
            position: 'right',
            color: t.text,
            fontFamily: 'IBM Plex Mono',
            fontSize: 10.5,
            fontWeight: 700,
            formatter: (params: unknown) => {
              const p = params as { dataIndex: number };
              const item = sorted[p.dataIndex];
              if (!item) return '';
              const pct = Math.round((item.effectiveBn / scenario.totalBn) * 100);
              return `₦${item.effectiveBn.toFixed(0)}B (${pct}%)`;
            },
          },
        },
      ],
    };
  }, [sectorAmounts, scenario.totalBn, currencyMode, fxRate, isDark]);

  const visibleSectors =
    sectorFilter === 'all'
      ? sectorAmounts
      : sectorAmounts.filter((s) => s.id === sectorFilter);

  const activeTimelineStep = ALT_REALITY_TIMELINE[activeYearIdx];
  const cumulativeTimelineBn = ALT_REALITY_TIMELINE.slice(0, activeYearIdx + 1).reduce(
    (sum, s) => sum + s.capitalDeployedBn,
    0
  );
  const timelineMultiplier = includeLga ? scenario.totalBn / 892.49 : 1;

  const toggleSectorCost = (id: string) => {
    haptics.tap();
    setExpandedCosts((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="animate-tab-in space-y-6">
      {/* HERO BANNER — ALTERNATE REALITY KATSINA */}
      <section className="relative overflow-hidden rounded-3xl border border-emerald-400/30 bg-slate-950 text-white shadow-xl">
        <img
          src={ALT_REALITY_VISUALS.solar}
          alt="Illustrative Alternate Reality Katsina solar-powered community landscape"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#041811]/95 via-[#071915]/88 to-[#09121a]/75" />

        <div className="relative z-10 space-y-4 p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/15 px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider text-amber-200">
                <Compass className="h-3.5 w-3.5" />
                <span>Alternate Reality Katsina · 2023 → 2027</span>
              </span>
              <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-200">
                Illustrative Civic Model · Sourced 2024–2026 Market Rates
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                haptics.tap();
                setLang((prev) => (prev === 'en' ? 'ha' : 'en'));
              }}
              className="touch-press inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-sm hover:bg-white/20"
            >
              <Languages className="h-3.5 w-3.5" />
              <span>{isHa ? 'Read in English' : 'Karanta da Hausa'}</span>
            </button>
          </div>

          <div className="max-w-3xl space-y-2">
            <h1 className="font-editorial text-2xl leading-tight font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl">
              {isHa
                ? 'Katsina a Duniyar Shugabanci Mai Gaskiya: Abin da Kuɗin da Aka Riga Aka Kashe Zai Iya Ginawa'
                : 'What If the Exact Same Money Were Spent Under Transparent, Open-Tender Leadership?'}
            </h1>
            <p className="text-xs leading-relaxed text-emerald-50/90 sm:text-sm">
              {isHa
                ? 'Ba tare da ƙarin bashi ko taɓa albashin ma’aikata ba, ga yadda ainihin Tiriliyan ₦0.89 (₦892.49B) na kuɗin ayyuka da Jihar Katsina ta kashe a FY24–Q3 2026 za su iya samar da tashoshin wutar sola 722 a dukkan gundumomi 361, asibitoci 395, sabbin ajujuwa 12,000, rijiyoyin sola 3,610, da titunan noma kilomita 220.'
                : 'Without borrowing one extra naira or touching salaries, pensions, or debt service, this evidence-based simulation spreads Katsina State’s EXACT verified FY24–Q3 2026 capital cash (₦892.49B) using sourced Nigerian market rates — showing how community solar mini-grids, healthcare, classrooms, water, roads, and agro-hubs could transform all 361 wards.'}
            </p>
          </div>

          {/* Interactive Budget Envelope Mode Switcher */}
          <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
            {(['state_capex', 'state_plus_lga'] as AltRealityScenarioId[]).map((id) => {
              const sc = ALT_REALITY_SCENARIOS[id];
              const active = scenarioId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    haptics.select();
                    setScenarioId(id);
                    trackEvent('project_inspect', 'alternate', `Scenario: ${id}`);
                  }}
                  className={`touch-press rounded-2xl border p-3.5 text-left transition ${
                    active
                      ? 'border-amber-400 bg-white/15 ring-2 ring-amber-400/40 backdrop-blur-md'
                      : 'border-white/15 bg-black/35 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      {sc.badge}
                    </span>
                    <span className="font-mono-num rounded-md bg-emerald-500/25 px-2 py-0.5 text-xs font-extrabold text-emerald-200">
                      {formatMoneyBn(sc.totalBn, currencyMode, fxRate)}
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-bold text-white sm:text-[13px]">{sc.label}</div>
                  <p className="mt-1 text-[11px] leading-snug text-slate-200/80">{sc.subtitle}</p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* EXPLICIT ILLUSTRATIVE SCENARIO & COURT-PROTECTIVE OSINT NOTICE */}
      <LegalProtectionBanner
        variant="compact"
        contextNote="Illustrative Economic Planning Scenario: All Alternate Reality Katsina figures use verified BPR capital totals (₦892.49B State / ₦555.66B Net LGA FAAC) paired with sourced 2024–2026 Nigerian market benchmarks (REA/NEP, UBEC, Prioni, Katsina BPRs). This model illustrates transparent public-investment possibilities and makes zero allegations of theft, fraud, or criminal wrongdoing."
      />

      {/* TOP 4 TRANSFORMATION HEADLINE METRICS */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="civic-card rounded-2xl border-t-2 border-t-amber-500 p-3.5 sm:p-4">
          <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
            <span>Ward Solar Mini-Grids</span>
            <Zap className="h-4 w-4" />
          </div>
          <div className="font-mono-num mt-1.5 text-2xl font-black text-slate-950 dark:text-white">
            {includeLga ? '972' : '722'} <span className="text-xs font-bold text-slate-500">Grids</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
            {includeLga ? '~2.7 per ward + 30 MW agro-parks' : '2 × 100 kWp per ward (all 361 wards) + 395 solar clinics'}
          </p>
        </div>

        <div className="civic-card rounded-2xl border-t-2 border-t-teal-500 p-3.5 sm:p-4">
          <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
            <span>Health Facilities</span>
            <HeartPulse className="h-4 w-4" />
          </div>
          <div className="font-mono-num mt-1.5 text-2xl font-black text-slate-950 dark:text-white">
            398 <span className="text-xs font-bold text-slate-500">Centres</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
            361 Model Ward PHCs + 34 General Hospitals + 3 Zonal Centres + 102 ambulances
          </p>
        </div>

        <div className="civic-card rounded-2xl border-t-2 border-t-indigo-500 p-3.5 sm:p-4">
          <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
            <span>New Classrooms</span>
            <GraduationCap className="h-4 w-4" />
          </div>
          <div className="font-mono-num mt-1.5 text-2xl font-black text-slate-950 dark:text-white">
            {includeLga ? '17,040' : '12,000'}
          </div>
          <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
            {includeLga ? '5,680 UBEC blocks + 34 STEM hubs + 300k bursaries' : '4,000 UBEC 3-room blocks + 34 STEM hubs + 300k bursaries/yr'}
          </p>
        </div>

        <div className="civic-card rounded-2xl border-t-2 border-t-sky-500 p-3.5 sm:p-4">
          <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
            <span>Solar Water Stations</span>
            <Droplets className="h-4 w-4" />
          </div>
          <div className="font-mono-num mt-1.5 text-2xl font-black text-slate-950 dark:text-white">
            {includeLga ? '5,610' : '3,610'}
          </div>
          <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
            {includeLga ? '15+ solar boreholes/ward + Zobe Phase 1B finished' : '10 solar boreholes/ward + Zobe Phase 1B & urban reticulation'}
          </p>
        </div>
      </section>

      {/* BUDGET SPREAD CHART + EFFICIENCY DIVIDEND CALLOUT */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="civic-card rounded-2xl p-4 sm:p-5 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[#006b3f] dark:text-emerald-400">
                <Layers className="h-3.5 w-3.5" />
                <span>Realistic Capital Spread · 100% Reconciled to Kobo</span>
              </div>
              <h2 className="font-editorial mt-0.5 text-lg font-bold text-slate-950 dark:text-white">
                How {formatMoneyBn(scenario.totalBn, currencyMode, fxRate)} Transforms All 6 Core Sectors
              </h2>
            </div>
            <SourcePills ids={['SRC-03', 'SRC-27', 'SRC-24', 'SRC-28']} compact />
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Every sector below sums to the exact verified capital envelope (
            <strong className="font-mono-num text-slate-900 dark:text-white">
              {formatMoneyBn(scenario.totalBn, currencyMode, fxRate)}
            </strong>
            ). Energy &amp; Community Solar receives the #1 share (24.7%) because reliable power unlocks hospitals, water pumps, schools, and agro-industry simultaneously.
          </p>
          <div className="mt-3">
            <EChartBox option={allocationChartOption} height={240} />
          </div>
        </div>

        {/* Efficiency Dividend Mini-Card */}
        <div className="civic-card flex flex-col justify-between rounded-2xl border-l-4 border-l-amber-500 p-4 sm:p-5 lg:col-span-5">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/12 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              <Scale className="h-3.5 w-3.5" />
              <span>Even Small Reforms Deliver Massive Impact</span>
            </div>
            <h3 className="font-editorial text-lg font-bold text-slate-950 dark:text-white">
              What Just {formatMoneyBn(EFFICIENCY_DIVIDEND_BN, currencyMode, fxRate)} in Procurement &amp; Overhead Savings Buys Alone
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Even <strong>without restructuring the entire capital budget</strong>, simply closing the{' '}
              <strong>₦12.56B</strong> quantified cost discrepancies flagged across 6 projects and trimming{' '}
              <strong>₦8.00B</strong> in executive travel, catering &amp; vehicle overheads unlocks{' '}
              <strong>₦20.56B</strong> — enough to fund <em>any ONE</em> of these outright:
            </p>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {EFFICIENCY_DIVIDEND_EQUIVALENTS.map((eq) => (
                <div
                  key={eq.label}
                  className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-2.5 dark:border-amber-500/20 dark:bg-amber-950/20"
                >
                  <div className="font-mono-num text-sm font-black text-amber-900 dark:text-amber-200">
                    {eq.count}
                  </div>
                  <div className="text-[11px] font-bold text-slate-800 dark:text-slate-100">{eq.label}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">{eq.unit}</div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              haptics.select();
              onNavigateTab('projects');
            }}
            className="touch-press mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 dark:bg-white/10 dark:hover:bg-white/15"
          >
            <span>Inspect the ₦12.56B Flagged Cost Analyses</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      {/* INTERACTIVE 4-YEAR ALTERNATE REALITY TIMELINE (2023 -> 2027) */}
      <section className="civic-card overflow-hidden rounded-3xl p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#006b3f] dark:text-emerald-300">
              <CalendarRange className="h-3.5 w-3.5" />
              <span>Interactive 4-Year Transformation Timeline</span>
            </div>
            <h2 className="font-editorial mt-1 text-xl font-bold text-slate-950 dark:text-white">
              {isHa
                ? 'Taswirar Shekaru 4 (2023 → 2027): Yadda Katsina Za Ta Sauya Shekara Bayan Shekara'
                : '2023 → 2027 Alternate Reality Timeline: Year-by-Year Transformation'}
            </h2>
          </div>
          <div className="font-mono-num rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-[#006b3f] dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
            Cumulative Deployed by {activeTimelineStep.year.split('·')[0].trim()}:{' '}
            {formatMoneyBn(cumulativeTimelineBn * timelineMultiplier, currencyMode, fxRate)}
          </div>
        </div>

        {/* Year Selector Tabs */}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {ALT_REALITY_TIMELINE.map((step, idx) => {
            const active = activeYearIdx === idx;
            const reached = idx <= activeYearIdx;
            return (
              <button
                key={step.year}
                type="button"
                onClick={() => {
                  haptics.select();
                  setActiveYearIdx(idx);
                }}
                className={`touch-press relative rounded-2xl border p-3 text-left transition ${
                  active
                    ? 'border-[#008751] bg-[#008751] text-white shadow-md shadow-emerald-900/20'
                    : reached
                      ? 'border-emerald-300 bg-emerald-50/75 text-slate-900 dark:border-emerald-500/35 dark:bg-emerald-500/10 dark:text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300 dark:border-white/10 dark:bg-[#141720] dark:text-slate-300'
                }`}
              >
                <div
                  className={`font-mono-num text-[10px] font-extrabold uppercase tracking-wider ${
                    active ? 'text-amber-300' : 'text-[#008751] dark:text-emerald-400'
                  }`}
                >
                  {step.year}
                </div>
                <div className="mt-0.5 text-xs font-bold leading-snug">{step.phase}</div>
                <div
                  className={`font-mono-num mt-1 text-[10.5px] font-semibold ${
                    active ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  +{formatMoneyBn(step.capitalDeployedBn * timelineMultiplier, currencyMode, fxRate)}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Year Detail Panel */}
        <div className="mt-4 rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/80 via-white to-amber-50/40 p-4 sm:p-5 dark:border-white/10 dark:from-[#121917] dark:via-[#12151e] dark:to-[#181611]">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-editorial text-lg font-bold text-slate-950 dark:text-white">
                {isHa ? activeTimelineStep.titleHa : activeTimelineStep.titleEn}
              </h3>
              <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {isHa ? activeTimelineStep.summaryHa : activeTimelineStep.summaryEn}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/12 px-3 py-1 text-[11px] font-bold text-amber-900 dark:text-amber-200">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>{activeTimelineStep.governanceShift}</span>
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {activeTimelineStep.milestones.map((m, i) => (
              <div
                key={i}
                className="flex items-start gap-2 rounded-xl border border-emerald-200/70 bg-white/90 p-3 text-xs leading-relaxed text-slate-800 dark:border-white/[0.08] dark:bg-[#151822] dark:text-slate-200"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#008751] dark:text-emerald-400" />
                <span>{m}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTOR FILTER PILLS */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-xl font-bold text-slate-950 dark:text-white">
              {isHa
                ? 'Cikakken Taswirar Sassa 6 (Hoto, Kwatanci & Lissafin Kasuwa)'
                : '6-Sector Transformation Blueprint — Audited Reality vs. Alternate Reality'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Inspect every photorealistic civic visualization, compare against current audited records, and expand transparent line-item unit costs.
            </p>
          </div>

          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => {
                haptics.tap();
                setSectorFilter('all');
              }}
              className={`touch-press shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                sectorFilter === 'all'
                  ? 'bg-[#008751] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50 dark:border-white/10 dark:bg-[#151821] dark:text-slate-300'
              }`}
            >
              All 6 Sectors
            </button>
            {ALT_REALITY_SECTORS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  haptics.tap();
                  setSectorFilter(s.id);
                }}
                className={`touch-press inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  sectorFilter === s.id
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50 dark:border-white/10 dark:bg-[#151821] dark:text-slate-300'
                }`}
              >
                {sectorIcon(s.id)}
                <span>{s.shortTitle}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 6 FULL VISUAL SECTOR TRANSFORMATION CARDS */}
        <div className="grid grid-cols-1 gap-6">
          {visibleSectors.map((sector, idx) => {
            const pctShare = ((sector.effectiveBn / scenario.totalBn) * 100).toFixed(1);
            const isCostOpen = !!expandedCosts[sector.id];
            return (
              <article
                key={sector.id}
                className="civic-card overflow-hidden rounded-3xl border border-slate-200/90 dark:border-white/[0.09]"
              >
                {/* Top Full-Bleed Visual Banner */}
                <div className="grid grid-cols-1 lg:grid-cols-12">
                  <div className="relative min-h-[240px] sm:min-h-[280px] lg:col-span-5">
                    <img
                      src={sector.image}
                      alt={sector.imageAlt}
                      loading={idx === 0 ? 'eager' : 'lazy'}
                      className="h-full w-full object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent" />
                    <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-black/70 px-2.5 py-1 text-[10.5px] font-bold text-white backdrop-blur-sm">
                        {sectorIcon(sector.id)}
                        <span>{sector.shortTitle}</span>
                      </span>
                      <span className="rounded-lg bg-amber-400/90 px-2 py-1 font-mono-num text-[10px] font-extrabold text-slate-950">
                        {pctShare}% of Capital
                      </span>
                    </div>
                    <div className="absolute right-3 bottom-3 left-3">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                        Illustrative Civic Concept Visual · Alternate Reality Katsina
                      </div>
                      <div className="mt-0.5 text-sm font-extrabold text-white">
                        {sector.headlineDeliverable}
                      </div>
                    </div>
                  </div>

                  {/* Right Content Column */}
                  <div className="flex flex-col justify-between space-y-4 p-4 sm:p-6 lg:col-span-7">
                    <div>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="font-editorial text-xl font-bold text-slate-950 dark:text-white">
                            {isHa ? sector.titleHa : sector.titleEn}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            {isHa ? sector.taglineHa : sector.taglineEn}
                          </p>
                        </div>

                        <div className="shrink-0 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2 text-right dark:border-emerald-500/30 dark:bg-emerald-500/12">
                          <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#006b3f] dark:text-emerald-300">
                            Modeled Allocation
                          </div>
                          <div className="font-mono-num text-xl font-black text-slate-950 dark:text-white">
                            {formatMoneyBn(sector.effectiveBn, currencyMode, fxRate)}
                          </div>
                          {includeLga && (
                            <div className="font-mono-num text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                              incl. +₦{sector.lgaBonusBn.toFixed(2)}B LGA share
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Special 3-Tier Decentralized Solar Power Architecture Strip on Solar Sector */}
                      {sector.id === 'solar' && (
                        <div className="mt-3.5 grid grid-cols-1 gap-2 rounded-2xl border border-amber-300/60 bg-amber-50/75 p-3 sm:grid-cols-3 dark:border-amber-500/25 dark:bg-amber-950/20">
                          <div className="flex items-start gap-2">
                            <BatteryCharging className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                            <div>
                              <div className="text-[11px] font-extrabold text-amber-950 dark:text-amber-200">
                                Tier 1: Ward Mini-Grids
                              </div>
                              <div className="text-[10.5px] text-slate-700 dark:text-slate-300">
                                722 × 100 kWp hybrid solar + LiFePO4 battery grids (72.2 MWp) across all 361 wards
                              </div>
                            </div>
                          </div>
                          <div className="flex items-start gap-2">
                            <HeartPulse className="mt-0.5 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
                            <div>
                              <div className="text-[11px] font-extrabold text-amber-950 dark:text-amber-200">
                                Tier 2: 24/7 Health Microgrids
                              </div>
                              <div className="text-[10.5px] text-slate-700 dark:text-slate-300">
                                Dedicated solar-battery arrays on all 34 General Hospitals &amp; 361 Ward PHCs
                              </div>
                            </div>
                          </div>
                          <div className="flex items-start gap-2">
                            <Zap className="mt-0.5 h-4 w-4 shrink-0 text-[#008751] dark:text-emerald-400" />
                            <div>
                              <div className="text-[11px] font-extrabold text-amber-950 dark:text-amber-200">
                                Tier 3: 30 MW Agro-Parks
                              </div>
                              <div className="text-[10.5px] text-slate-700 dark:text-slate-300">
                                3 × 10 MW industrial solar parks in Katsina, Funtua &amp; Daura for mills &amp; SMEs
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Side-by-Side: Audited Reality vs. Alternate Reality */}
                      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                        <div className="rounded-2xl border border-slate-200 bg-slate-50/90 p-3.5 text-xs dark:border-white/[0.08] dark:bg-[#141720]">
                          <div className="font-bold text-slate-800 dark:text-amber-300">
                            {sector.currentAuditedReality.label}
                          </div>
                          <ul className="mt-2 list-disc space-y-1.5 pl-4 text-[11.5px] leading-relaxed text-slate-600 dark:text-slate-300">
                            {sector.currentAuditedReality.points.map((pt, i) => (
                              <li key={i}>{pt}</li>
                            ))}
                          </ul>
                        </div>

                        <div className="rounded-2xl border border-emerald-300/70 bg-emerald-50/75 p-3.5 text-xs dark:border-emerald-500/25 dark:bg-emerald-950/20">
                          <div className="font-bold text-[#006b3f] dark:text-emerald-300">
                            {sector.alternateRealityImpact.label}
                          </div>
                          <ul className="mt-2 list-disc space-y-1.5 pl-4 text-[11.5px] leading-relaxed text-slate-800 dark:text-emerald-50/90">
                            {sector.alternateRealityImpact.points.map((pt, i) => (
                              <li key={i}>{pt}</li>
                            ))}
                          </ul>
                          {includeLga && (
                            <div className="mt-2.5 rounded-xl border border-amber-400/40 bg-amber-400/15 px-2.5 py-1.5 text-[11px] font-bold text-amber-950 dark:text-amber-200">
                              +40% LGA FAAC Bonus: {sector.lgaBonusDeliverable}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Footer Controls: Expand Unit-Cost Breakdown + Sources */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3 dark:border-white/[0.08]">
                      <button
                        type="button"
                        onClick={() => toggleSectorCost(sector.id)}
                        className="touch-press inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-[#006b3f] hover:border-[#008751] dark:border-emerald-500/30 dark:bg-emerald-500/12 dark:text-emerald-300"
                      >
                        {isCostOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        <span>
                          {isCostOpen ? 'Hide' : 'Inspect'} Transparent Cost Math ({sector.lineItems.length} Line Items · ₦
                          {sector.allocationBn.toFixed(2)}B)
                        </span>
                      </button>

                      <SourcePills ids={sector.sourceIds} compact />
                    </div>
                  </div>
                </div>

                {/* Expandable Sourced Line-Item Cost Table */}
                {isCostOpen && (
                  <div className="border-t border-slate-200/90 bg-slate-50/75 p-4 sm:px-6 dark:border-white/[0.08] dark:bg-[#0e1118]">
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        Transparent Unit-Cost Breakdown (Base State Capex: ₦{sector.allocationBn.toFixed(2)}B)
                      </span>
                      <span className="font-mono-num text-[10.5px] text-slate-500 dark:text-slate-400">
                        All rates anchored to 2024–2026 Nigerian market &amp; Katsina BPR benchmarks
                      </span>
                    </div>
                    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-white/[0.08] dark:bg-[#131722]">
                      <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-100/80 text-[10.5px] uppercase tracking-wider text-slate-600 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-slate-400">
                            <th className="px-3.5 py-2.5 font-bold">Deliverable</th>
                            <th className="px-3.5 py-2.5 font-bold">Scale</th>
                            <th className="px-3.5 py-2.5 font-bold">Unit Rate</th>
                            <th className="px-3.5 py-2.5 text-right font-bold">Total</th>
                            <th className="px-3.5 py-2.5 font-bold">Sourced Market Basis</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                          {sector.lineItems.map((li, i) => (
                            <tr key={i} className="align-top">
                              <td className="px-3.5 py-2.5 font-semibold text-slate-900 dark:text-white">
                                {li.item}
                              </td>
                              <td className="font-mono-num px-3.5 py-2.5 text-[11px] text-slate-700 dark:text-slate-300">
                                {li.quantity}
                              </td>
                              <td className="font-mono-num px-3.5 py-2.5 text-[11px] text-emerald-800 dark:text-emerald-300">
                                {li.unitCost}
                              </td>
                              <td className="font-mono-num px-3.5 py-2.5 text-right font-extrabold text-slate-950 dark:text-white">
                                {formatMoneyBn(li.amountBn, currencyMode, fxRate)}
                              </td>
                              <td className="px-3.5 py-2.5 text-[11px] leading-snug text-slate-600 dark:text-slate-400">
                                {li.basis}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* CLOSING CIVIC COURAGE BROADCAST CARD */}
      <FearItselfTagline variant="hero" />
    </div>
  );
};
