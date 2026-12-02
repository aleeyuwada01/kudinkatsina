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
  Info,
  Languages,
  Layers,
  Radio,
  Route,
  Scale,
  Shield,
  Sparkles,
  Sun,
  Tractor,
  Users,
  Zap,
} from 'lucide-react';
import {
  ALT_REALITY_SCENARIOS,
  ALT_REALITY_SECTORS,
  ALT_REALITY_TIMELINE,
  REALLOCATION_SLICE_BN,
  REALLOCATION_SLICE_EQUIVALENTS,
  type AltRealityScenarioId,
  type AltRealitySector,
} from '../data/alternateRealityData';
import { ALT_REALITY_VISUALS } from '../data/projectVisuals';
import { EChartBox } from '../components/EChartBox';
import { FearItselfTagline } from '../components/FearItselfTagline';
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
    case 'security':
      return <Shield className="h-4.5 w-4.5" />;
    case 'solar':
      return <Sun className="h-4.5 w-4.5" />;
    case 'health':
      return <HeartPulse className="h-4.5 w-4.5" />;
    case 'education':
      return <GraduationCap className="h-4.5 w-4.5" />;
    case 'water':
      return <Droplets className="h-4.5 w-4.5" />;
    case 'roads':
      return <Route className="h-4.5 w-4.5" />;
    case 'agro':
    default:
      return <Tractor className="h-4.5 w-4.5" />;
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
  const [activeYearIdx, setActiveYearIdx] = useState<number>(2);
  const [sectorFilter, setSectorFilter] = useState<'all' | AltRealitySector['id']>('all');
  const [expandedCosts, setExpandedCosts] = useState<Record<string, boolean>>({
    security: true,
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
        textStyle: { color: t.tooltipText, fontSize: 13 },
        formatter: (params: unknown) => {
          const arr = params as Array<{ dataIndex: number }>;
          const item = sorted[arr[0]?.dataIndex ?? 0];
          if (!item) return '';
          const pct = ((item.effectiveBn / scenario.totalBn) * 100).toFixed(1);
          return `<div style="max-width:290px">
            <strong>${item.shortTitle}</strong><br/>
            Modeled Allocation: <strong>${formatMoneyBn(item.effectiveBn, currencyMode, fxRate)}</strong> (${pct}%)<br/>
            <span style="opacity:0.85;font-size:12px">${item.headlineDeliverable}</span>
          </div>`;
        },
      },
      grid: { left: 8, right: 92, top: 10, bottom: 20, containLabel: true },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: t.gridLine } },
        axisLabel: {
          color: t.muted,
          fontSize: 11,
          formatter: (v: number) => `₦${v}B`,
        },
      },
      yAxis: {
        type: 'category',
        inverse: true,
        data: sorted.map((s) => s.shortTitle),
        axisLine: { lineStyle: { color: t.axisLine } },
        axisLabel: { color: t.text, fontSize: 12, fontWeight: 700 },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 26,
          data: sorted.map((s) => ({
            value: s.effectiveBn,
            itemStyle: { color: s.colorHex, borderRadius: [0, 7, 7, 0] },
          })),
          label: {
            show: true,
            position: 'right',
            color: t.text,
            fontFamily: 'IBM Plex Mono',
            fontSize: 11.5,
            fontWeight: 700,
            formatter: (params: unknown) => {
              const p = params as { dataIndex: number };
              const item = sorted[p.dataIndex];
              if (!item) return '';
              const pct = ((item.effectiveBn / scenario.totalBn) * 100).toFixed(1);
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
    <div className="animate-tab-in space-y-7">
      {/* MONUMENTAL HERO BANNER — NON-PARTISAN ALTERNATIVE ALLOCATION MODEL */}
      <section className="relative overflow-hidden rounded-3xl border-2 border-emerald-400/35 bg-slate-950 text-white shadow-2xl">
        <img
          src={ALT_REALITY_VISUALS.solar}
          alt="Illustrative Katsina community solar and development scenario landscape"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#041811]/95 via-[#071915]/85 to-[#09121a]/70" />

        <div className="relative z-10 space-y-5 p-6 sm:p-8 lg:p-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/50 bg-amber-400/20 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-200">
                <Compass className="h-4 w-4" />
                <span>Alternate Reality Katsina · 2023 → 2027</span>
              </span>
              <span className="rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-200">
                Non-Partisan Policy Scenario · 2024–2026 Market Rates
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                haptics.tap();
                setLang((prev) => (prev === 'en' ? 'ha' : 'en'));
              }}
              className="touch-press inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/12 px-4 py-2 text-xs font-bold text-white backdrop-blur-sm hover:bg-white/20 sm:text-sm"
            >
              <Languages className="h-4 w-4" />
              <span>{isHa ? 'Read in English' : 'Karanta da Hausa'}</span>
            </button>
          </div>

          <div className="max-w-4xl space-y-3">
            <h1 className="font-editorial text-3xl leading-[1.12] font-black tracking-tight text-white sm:text-4xl lg:text-[42px]">
              {isHa
                ? 'Tsarin Raba Kasafin Ayyuka: Yadda ₦892.49B Zai Iya Taimaka wa Sassa 7 na Katsina'
                : 'Alternative Capital Allocation Model: Spreading ₦892.49B Across 7 Core Katsina Sectors'}
            </h1>
            <p className="text-sm leading-relaxed text-emerald-50/95 sm:text-base lg:text-[17px]">
              {isHa
                ? 'Wannan misali ne na tsarin kasafin kuɗi maras son kai wanda ke nuna yadda za a iya raba ainihin ₦892.49B na kuɗin ayyukan Jihar Katsina (FY24–Q3 2026) bisa farashin kasuwa a fannoni 7: Tsaron Al’umma (₦120B), Wutar Sola mai inganci (awa 12–16/rana), Asibitoci, Makarantu, Ruwan Sha, Tituna da Sarrafa Amfanin Gona.'
                : 'A non-partisan civic budget exercise illustrating one realistic way to allocate Katsina State’s verified FY24–Q3 2026 capital cash envelope (₦892.49B) using sourced Nigerian market benchmarks across 7 sectors: Frontline Security (₦120B), realistic 12–16 hr/day Community Solar, Healthcare, Education, Water, Roads, and Agro-MSMEs.'}
            </p>
          </div>

          {/* Interactive Budget Envelope Mode Switcher */}
          <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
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
                  className={`touch-press rounded-2xl border-2 p-4 text-left transition sm:p-5 ${
                    active
                      ? 'border-amber-400 bg-white/15 ring-2 ring-amber-400/40 backdrop-blur-md'
                      : 'border-white/20 bg-black/40 hover:bg-white/10'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                      {sc.badge}
                    </span>
                    <span className="font-mono-num rounded-lg bg-emerald-500/30 px-2.5 py-1 text-base font-black text-emerald-100 sm:text-lg">
                      {formatMoneyBn(sc.totalBn, currencyMode, fxRate)}
                    </span>
                  </div>
                  <div className="mt-1.5 text-sm font-extrabold text-white sm:text-base">{sc.label}</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-200/90 sm:text-[13px]">{sc.subtitle}</p>
                </button>
              );
            })}
          </div>

          {/* Explicit Non-Partisan Scope & Real-World Trade-Offs Note */}
          <div className="flex items-start gap-2.5 rounded-2xl border border-white/15 bg-black/45 px-4 py-3 text-xs leading-relaxed text-slate-200/95">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <span>
              <strong className="text-white">
                {isHa ? 'Bayanin Daidaito da Tsaka-Tsaki:' : 'Neutrality & Real-World Trade-Offs:'}
              </strong>{' '}
              {isHa
                ? 'Wannan lissafi misali ne na ilimin tattalin arziki kawai, ba suka ba ne ga wani shugaba. A zahiri, kowace gwamnati tana fuskantar tsofaffin kwangiloli, tsadar kaya, ƙa’idojin gwamnatin tarayya (kamar umurnin sojoji da wutar NEPA), da matsalolin gaggawa.'
                : 'This scenario is an illustrative public-finance model, not a partisan critique of any administration. Every real-world state budget navigates legacy multi-year contracts, inflation, FX shifts, emergency shocks, and federal constitutional boundaries (such as national grid transmission and armed-forces command).'}
            </span>
          </div>
        </div>
      </section>

      {/* TOP 5 TRANSFORMATION HEADLINE METRICS (INCLUDING DEDICATED SECURITY) */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="civic-card rounded-2xl border-t-4 border-t-rose-500 p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-300">
            <span>Frontline Security</span>
            <Shield className="h-5 w-5" />
          </div>
          <div className="font-mono-num mt-2 text-2xl font-black text-slate-950 sm:text-3xl dark:text-white">
            {formatMoneyBn(includeLga ? 148 : 120, currencyMode, fxRate)}
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            85 outposts, 20 APCs, 180 pickups, 60 comms masts &amp; 4,500 KSCWC cover
          </p>
        </div>

        <div className="civic-card rounded-2xl border-t-4 border-t-amber-500 p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
            <span>Ward Solar Grids</span>
            <Zap className="h-5 w-5" />
          </div>
          <div className="font-mono-num mt-2 text-2xl font-black text-slate-950 sm:text-3xl dark:text-white">
            {includeLga ? '700' : '520'} <span className="text-xs font-bold text-slate-500">Grids</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Realistic 12–16 hr/day metered service + 395 clinic backups &amp; 20 MWp agro-solar
          </p>
        </div>

        <div className="civic-card rounded-2xl border-t-4 border-t-teal-500 p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-300">
            <span>Health Facilities</span>
            <HeartPulse className="h-5 w-5" />
          </div>
          <div className="font-mono-num mt-2 text-2xl font-black text-slate-950 sm:text-3xl dark:text-white">
            398 <span className="text-xs font-bold text-slate-500">Centres</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            361 Ward PHCs + 34 General Hospitals + 3 Zonal Centres + 102 ambulances
          </p>
        </div>

        <div className="civic-card rounded-2xl border-t-4 border-t-indigo-500 p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
            <span>New Classrooms</span>
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="font-mono-num mt-2 text-2xl font-black text-slate-950 sm:text-3xl dark:text-white">
            {includeLga ? '15,360' : '10,800'}
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {includeLga ? '5,120 UBEC blocks + 34 STEM hubs + 275k bursaries' : '3,600 UBEC 3-room blocks + 34 STEM hubs + 275k bursaries/yr'}
          </p>
        </div>

        <div className="civic-card rounded-2xl border-t-4 border-t-sky-500 p-4 sm:p-5 sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-sky-700 dark:text-sky-300">
            <span>Solar Water</span>
            <Droplets className="h-5 w-5" />
          </div>
          <div className="font-mono-num mt-2 text-2xl font-black text-slate-950 sm:text-3xl dark:text-white">
            {includeLga ? '5,109' : '3,249'}
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {includeLga ? '14+ solar boreholes/ward + Zobe Phase 1B completed' : '9 solar boreholes/ward + Zobe Phase 1B & urban reticulation'}
          </p>
        </div>
      </section>

      {/* BUDGET SPREAD CHART + NEUTRAL ₦20B REALLOCATION SENSITIVITY CARD */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="civic-card rounded-3xl p-5 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#006b3f] dark:text-emerald-400">
                <Layers className="h-4 w-4" />
                <span>Balanced 7-Sector Capital Spread · 100% Reconciled</span>
              </div>
              <h2 className="font-editorial mt-1 text-xl font-extrabold text-slate-950 sm:text-2xl dark:text-white">
                How {formatMoneyBn(scenario.totalBn, currencyMode, fxRate)} Is Distributed Across All 7 Sectors
              </h2>
            </div>
            <SourcePills ids={['SRC-03', 'SRC-09', 'SRC-27', 'SRC-28']} compact />
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            All 7 sector allocations reconcile to the exact verified capital envelope (
            <strong className="font-mono-num text-slate-950 dark:text-white">
              {formatMoneyBn(scenario.totalBn, currencyMode, fxRate)}
            </strong>
            ), dedicating <strong>13.4% (₦120B)</strong> specifically to state-level security logistics, mobility, comms, and community watch welfare alongside power, education, roads, health, water, and agro-MSMEs.
          </p>
          <div className="mt-4">
            <EChartBox option={allocationChartOption} height={295} />
          </div>
        </div>

        {/* Neutral Reallocation Sensitivity Mini-Card */}
        <div className="civic-card flex flex-col justify-between rounded-3xl border-l-4 border-l-amber-500 p-5 sm:p-6 lg:col-span-5">
          <div className="space-y-3.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              <Scale className="h-4 w-4" />
              <span>Budget Sensitivity Benchmark</span>
            </div>
            <h3 className="font-editorial text-xl font-extrabold text-slate-950 sm:text-2xl dark:text-white">
              What Every {formatMoneyBn(REALLOCATION_SLICE_BN, currencyMode, fxRate)} (~2.2% of Capital) Can Fund
            </h3>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              To make large state figures tangible, a single <strong>2.2%</strong> allocation slice (
              <strong>₦20.00B</strong>) at 2024–2026 Nigerian market benchmarks funds <em>any ONE</em> of these concrete packages:
            </p>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {REALLOCATION_SLICE_EQUIVALENTS.map((eq) => (
                <div
                  key={eq.label}
                  className="rounded-xl border border-amber-200/80 bg-amber-50/75 p-3 dark:border-amber-500/20 dark:bg-amber-950/20"
                >
                  <div className="font-mono-num text-base font-black text-amber-900 dark:text-amber-200">
                    {eq.count}
                  </div>
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100">{eq.label}</div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400">{eq.unit}</div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              haptics.select();
              onNavigateTab('security');
            }}
            className="touch-press mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-extrabold text-white hover:bg-slate-800 dark:bg-white/10 dark:hover:bg-white/15"
          >
            <span>Explore Published Katsina Security Ledger</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* INTERACTIVE 4-YEAR SCENARIO TIMELINE (2023 -> 2027) */}
      <section className="civic-card overflow-hidden rounded-3xl p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-[#006b3f] dark:text-emerald-300">
              <CalendarRange className="h-4 w-4" />
              <span>Phased 4-Year Implementation Model</span>
            </div>
            <h2 className="font-editorial mt-1.5 text-2xl font-extrabold text-slate-950 sm:text-3xl dark:text-white">
              {isHa
                ? 'Taswirar Shekaru 4 (2023 → 2027): Yadda Za A Fara Da Tsaro, Ruwa da Sola'
                : '2023 → 2027 Phased Rollout: Sequencing Security, Power, Water & Social Capital'}
            </h2>
          </div>
          <div className="font-mono-num rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-sm font-extrabold text-[#006b3f] dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
            Cumulative Deployed ({activeTimelineStep.year.split('·')[0].trim()}):{' '}
            {formatMoneyBn(cumulativeTimelineBn * timelineMultiplier, currencyMode, fxRate)}
          </div>
        </div>

        {/* Year Selector Tabs */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
                className={`touch-press relative rounded-2xl border-2 p-4 text-left transition ${
                  active
                    ? 'border-[#008751] bg-[#008751] text-white shadow-lg shadow-emerald-900/20'
                    : reached
                      ? 'border-emerald-300 bg-emerald-50/75 text-slate-900 dark:border-emerald-500/35 dark:bg-emerald-500/10 dark:text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300 dark:border-white/10 dark:bg-[#141720] dark:text-slate-300'
                }`}
              >
                <div
                  className={`font-mono-num text-xs font-extrabold uppercase tracking-wider ${
                    active ? 'text-amber-300' : 'text-[#008751] dark:text-emerald-400'
                  }`}
                >
                  {step.year}
                </div>
                <div className="mt-1 text-sm font-extrabold leading-snug">{step.phase}</div>
                <div
                  className={`font-mono-num mt-1.5 text-xs font-bold ${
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
        <div className="mt-5 rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/80 via-white to-amber-50/40 p-5 sm:p-6 dark:border-white/10 dark:from-[#121917] dark:via-[#12151e] dark:to-[#181611]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="max-w-3xl">
              <h3 className="font-editorial text-xl font-extrabold text-slate-950 sm:text-2xl dark:text-white">
                {isHa ? activeTimelineStep.titleHa : activeTimelineStep.titleEn}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700 sm:text-base dark:text-slate-200">
                {isHa ? activeTimelineStep.summaryHa : activeTimelineStep.summaryEn}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/12 px-3.5 py-1.5 text-xs font-extrabold text-amber-900 dark:text-amber-200">
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>{activeTimelineStep.governanceShift}</span>
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
            {activeTimelineStep.milestones.map((m, i) => (
              <div
                key={i}
                className="flex items-start gap-2.5 rounded-xl border border-emerald-200/70 bg-white/90 p-3.5 text-sm leading-relaxed text-slate-800 dark:border-white/[0.08] dark:bg-[#151822] dark:text-slate-200"
              >
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#008751] dark:text-emerald-400" />
                <span>{m}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTOR FILTER PILLS + 7 VISUAL ALLOCATION CARDS */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-editorial text-2xl font-extrabold text-slate-950 sm:text-3xl dark:text-white">
              {isHa
                ? 'Cikakken Taswirar Sassa 7 (Tsaro, Sola, Kiwon Lafiya, Ilimi, Ruwa, Tituna & Noma)'
                : '7-Sector Allocation Blueprint — Baseline Context & Modeled Breakdown'}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Review published baseline context alongside sourced 2024–2026 Nigerian unit-cost calculations for each sector.
            </p>
          </div>

          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => {
                haptics.tap();
                setSectorFilter('all');
              }}
              className={`touch-press shrink-0 rounded-xl px-3.5 py-2 text-xs font-extrabold transition sm:text-sm ${
                sectorFilter === 'all'
                  ? 'bg-[#008751] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50 dark:border-white/10 dark:bg-[#151821] dark:text-slate-300'
              }`}
            >
              All 7 Sectors
            </button>
            {ALT_REALITY_SECTORS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  haptics.tap();
                  setSectorFilter(s.id);
                }}
                className={`touch-press inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition sm:text-sm ${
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

        {/* 7 FULL VISUAL SECTOR ALLOCATION CARDS */}
        <div className="grid grid-cols-1 gap-7">
          {visibleSectors.map((sector, idx) => {
            const pctShare = ((sector.effectiveBn / scenario.totalBn) * 100).toFixed(1);
            const isCostOpen = !!expandedCosts[sector.id];
            return (
              <article
                key={sector.id}
                className="civic-card overflow-hidden rounded-3xl border border-slate-200/90 shadow-md dark:border-white/[0.1]"
              >
                {/* Top Full-Bleed Visual Banner + Right Content */}
                <div className="grid grid-cols-1 lg:grid-cols-12">
                  <div className="relative min-h-[280px] sm:min-h-[340px] lg:col-span-5">
                    <img
                      src={sector.image}
                      alt={sector.imageAlt}
                      loading={idx === 0 ? 'eager' : 'lazy'}
                      className="h-full w-full object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/25 to-transparent" />
                    <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-xl bg-black/75 px-3 py-1.5 text-xs font-extrabold text-white backdrop-blur-sm">
                        {sectorIcon(sector.id)}
                        <span>{sector.shortTitle}</span>
                      </span>
                      <span className="rounded-xl bg-amber-400 px-2.5 py-1.5 font-mono-num text-xs font-black text-slate-950">
                        {pctShare}% of Capital
                      </span>
                    </div>
                    <div className="absolute right-4 bottom-4 left-4">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                        Illustrative Concept Visual · Policy Scenario
                      </div>
                      <div className="mt-1 text-base font-black text-white sm:text-lg">
                        {sector.headlineDeliverable}
                      </div>
                    </div>
                  </div>

                  {/* Right Content Column */}
                  <div className="flex flex-col justify-between space-y-5 p-5 sm:p-7 lg:col-span-7">
                    <div>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <h3 className="font-editorial text-2xl leading-tight font-extrabold text-slate-950 sm:text-[26px] dark:text-white">
                            {isHa ? sector.titleHa : sector.titleEn}
                          </h3>
                          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-[15px] dark:text-slate-300">
                            {isHa ? sector.taglineHa : sector.taglineEn}
                          </p>
                        </div>

                        <div className="shrink-0 rounded-2xl border-2 border-emerald-300 bg-emerald-50/90 px-4 py-2.5 text-right dark:border-emerald-500/35 dark:bg-emerald-500/12">
                          <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#006b3f] dark:text-emerald-300">
                            Modeled Allocation
                          </div>
                          <div className="font-mono-num text-2xl font-black text-slate-950 sm:text-3xl dark:text-white">
                            {formatMoneyBn(sector.effectiveBn, currencyMode, fxRate)}
                          </div>
                          {includeLga && (
                            <div className="font-mono-num text-xs font-bold text-amber-700 dark:text-amber-300">
                              incl. +₦{sector.lgaBonusBn.toFixed(2)}B LGA share
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Special 3-Layer Security Allocation Architecture Strip on Security Sector */}
                      {sector.id === 'security' && (
                        <div className="mt-4 space-y-2.5 rounded-2xl border border-rose-300/70 bg-rose-50/80 p-4 dark:border-rose-500/25 dark:bg-rose-950/25">
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div className="flex items-start gap-2.5">
                              <Shield className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                              <div>
                                <div className="text-xs font-black text-rose-950 dark:text-rose-200">
                                  Layer 1: Mobility &amp; Outposts (₦63B)
                                </div>
                                <div className="mt-0.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                                  20 APCs, 180 pickups, 1,500 bikes, 3 repair depots, 85 frontline outposts &amp; 160 safe schools
                                </div>
                              </div>
                            </div>
                            <div className="flex items-start gap-2.5">
                              <Radio className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                              <div>
                                <div className="text-xs font-black text-rose-950 dark:text-rose-200">
                                  Layer 2: Early-Warning Comms (₦21B)
                                </div>
                                <div className="mt-0.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                                  60 solar VHF/UHF &amp; emergency cellular masts in rural blind spots + recon drones &amp; 3 command rooms
                                </div>
                              </div>
                            </div>
                            <div className="flex items-start gap-2.5">
                              <Users className="mt-0.5 h-5 w-5 shrink-0 text-[#008751] dark:text-emerald-400" />
                              <div>
                                <div className="text-xs font-black text-rose-950 dark:text-rose-200">
                                  Layer 3: Welfare &amp; Joint Ops (₦36B)
                                </div>
                                <div className="mt-0.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                                  Biometric stipends, vests &amp; life insurance for 4,500 watch personnel + Police/Military joint logistics
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="border-t border-rose-200/80 pt-2 text-[11.5px] leading-relaxed text-rose-950/85 dark:border-rose-500/20 dark:text-rose-200/85">
                            <strong>Constitutional Scope:</strong> Because armed policing and military command are federal, state capital is modeled around logistics, communications, patrol sustainability, watch welfare, and joint-taskforce coordination.
                          </div>
                        </div>
                      )}

                      {/* Special 3-Tier Realistic Solar Architecture Strip on Solar Sector */}
                      {sector.id === 'solar' && (
                        <div className="mt-4 space-y-2.5 rounded-2xl border border-amber-300/70 bg-amber-50/80 p-4 dark:border-amber-500/25 dark:bg-amber-950/25">
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div className="flex items-start gap-2.5">
                              <BatteryCharging className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                              <div>
                                <div className="text-xs font-black text-amber-950 dark:text-amber-200">
                                  Tier 1: Ward Mini-Grids (12–16 hr/day)
                                </div>
                                <div className="mt-0.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                                  520 × 100 kWp hybrid solar + LiFePO4 grids (52 MWp) serving daytime mills &amp; evening lighting
                                </div>
                              </div>
                            </div>
                            <div className="flex items-start gap-2.5">
                              <HeartPulse className="mt-0.5 h-5 w-5 shrink-0 text-teal-600 dark:text-teal-400" />
                              <div>
                                <div className="text-xs font-black text-amber-950 dark:text-amber-200">
                                  Tier 2: Critical-Load Health Backup
                                </div>
                                <div className="mt-0.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                                  Solar-battery arrays for maternity, labs &amp; cold chains across 395 clinics (65–75% less diesel)
                                </div>
                              </div>
                            </div>
                            <div className="flex items-start gap-2.5">
                              <Zap className="mt-0.5 h-5 w-5 shrink-0 text-[#008751] dark:text-emerald-400" />
                              <div>
                                <div className="text-xs font-black text-amber-950 dark:text-amber-200">
                                  Tier 3: 20 MWp Daytime Agro-Solar
                                </div>
                                <div className="mt-0.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                                  3 zonal solar-hybrid parks (Katsina, Funtua, Daura) synced w/ grid for daytime processing + ₦6.5B O&amp;M
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="border-t border-amber-200/80 pt-2 text-[11.5px] leading-relaxed text-amber-950/85 dark:border-amber-500/20 dark:text-amber-200/85">
                            <strong>Engineering Reality Note:</strong> Off-grid mini-grids do not promise unlimited 24/7 power everywhere — reliable 12–16 hr/day service depends on private operator tariffs, Harmattan dust cleaning, 7–10 yr battery replacement reserves, and grid/generator backup for heavy loads.
                          </div>
                        </div>
                      )}

                      {/* Side-by-Side: Baseline Context vs. Modeled Scenario */}
                      <div className="mt-5 grid grid-cols-1 gap-3.5 md:grid-cols-2">
                        <div className="rounded-2xl border border-slate-200 bg-slate-50/90 p-4 dark:border-white/[0.08] dark:bg-[#141720]">
                          <div className="text-sm font-extrabold text-slate-900 dark:text-amber-300">
                            {sector.currentAuditedReality.label}
                          </div>
                          <ul className="mt-2.5 list-disc space-y-2 pl-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                            {sector.currentAuditedReality.points.map((pt, i) => (
                              <li key={i}>{pt}</li>
                            ))}
                          </ul>
                        </div>

                        <div className="rounded-2xl border-2 border-emerald-300/75 bg-emerald-50/80 p-4 dark:border-emerald-500/30 dark:bg-emerald-950/20">
                          <div className="text-sm font-extrabold text-[#006b3f] dark:text-emerald-300">
                            {sector.alternateRealityImpact.label}
                          </div>
                          <ul className="mt-2.5 list-disc space-y-2 pl-4 text-sm leading-relaxed text-slate-900 dark:text-emerald-50/95">
                            {sector.alternateRealityImpact.points.map((pt, i) => (
                              <li key={i}>{pt}</li>
                            ))}
                          </ul>
                          {includeLga && (
                            <div className="mt-3 rounded-xl border border-amber-400/45 bg-amber-400/20 px-3 py-2 text-xs font-extrabold text-amber-950 dark:text-amber-200">
                              +40% LGA FAAC Co-Investment: {sector.lgaBonusDeliverable}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Footer Controls: Expand Unit-Cost Breakdown + Sources */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-4 dark:border-white/[0.08]">
                      <button
                        type="button"
                        onClick={() => toggleSectorCost(sector.id)}
                        className="touch-press inline-flex items-center gap-2 rounded-xl border-2 border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-extrabold text-[#006b3f] hover:border-[#008751] sm:text-sm dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300"
                      >
                        {isCostOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        <span>
                          {isCostOpen ? 'Hide' : 'Inspect'} Unit-Cost Math ({sector.lineItems.length} Line Items · ₦
                          {sector.allocationBn.toFixed(2)}B)
                        </span>
                      </button>

                      <SourcePills ids={sector.sourceIds} compact />
                    </div>
                  </div>
                </div>

                {/* Expandable Sourced Line-Item Cost Table */}
                {isCostOpen && (
                  <div className="border-t border-slate-200/90 bg-slate-50/80 p-5 sm:px-7 dark:border-white/[0.08] dark:bg-[#0e1118]">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                        Sourced Unit-Cost Breakdown (Base State Capex: ₦{sector.allocationBn.toFixed(2)}B)
                      </span>
                      <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                        2024–2026 Nigerian market &amp; Katsina BPR benchmarks
                      </span>
                    </div>
                    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-white/[0.08] dark:bg-[#131722]">
                      <table className="w-full min-w-[660px] border-collapse text-left text-xs sm:text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-100/85 text-xs uppercase tracking-wider text-slate-600 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-slate-400">
                            <th className="px-4 py-3 font-bold">Deliverable</th>
                            <th className="px-4 py-3 font-bold">Scale</th>
                            <th className="px-4 py-3 font-bold">Unit Rate</th>
                            <th className="px-4 py-3 text-right font-bold">Total</th>
                            <th className="px-4 py-3 font-bold">Sourced Market Basis</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                          {sector.lineItems.map((li, i) => (
                            <tr key={i} className="align-top">
                              <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">
                                {li.item}
                              </td>
                              <td className="font-mono-num px-4 py-3 text-xs font-semibold text-slate-700 dark:text-slate-300">
                                {li.quantity}
                              </td>
                              <td className="font-mono-num px-4 py-3 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                                {li.unitCost}
                              </td>
                              <td className="font-mono-num px-4 py-3 text-right font-black text-slate-950 dark:text-white">
                                {formatMoneyBn(li.amountBn, currencyMode, fxRate)}
                              </td>
                              <td className="px-4 py-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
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
