import React, { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  HelpCircle,
  MapPin,
  Scale,
  X,
} from 'lucide-react';
import { LEDGER_DATA } from '../data/ledgerData';
import { EChartBox } from './EChartBox';
import { SourcePills } from './SourcePills';
import { useTheme } from './ThemeContext';
import { getChartTokens } from '../utils/chartTheme';
import { type CurrencyMode, formatMoneyBn } from '../utils/format';
import { haptics } from '../utils/haptics';

type ProjectItem = (typeof LEDGER_DATA.projects)[number];

export type TreemapSelection =
  | { type: 'project'; project: ProjectItem }
  | { type: 'gap' }
  | { type: 'sector'; sector: string }
  | null;

interface TreemapInspectorPanelProps {
  selection: TreemapSelection;
  currencyMode: CurrencyMode;
  fxRate: number;
  onSelect: (sel: TreemapSelection) => void;
  onNavigateTab: (tab: string) => void;
}

export const TreemapInspectorPanel: React.FC<TreemapInspectorPanelProps> = ({
  selection,
  currencyMode,
  fxRate,
  onSelect,
  onNavigateTab,
}) => {
  const { isDark } = useTheme();
  const t = getChartTokens(isDark);
  const k = LEDGER_DATA.summary_kpis;

  const conv = (bn: number) =>
    currencyMode === 'USD_M'
      ? Number(((bn * 1000) / fxRate).toFixed(2))
      : currencyMode === 'NGN_M'
        ? Math.round(bn * 1000)
        : Number(bn.toFixed(2));
  const unit = currencyMode === 'USD_M' ? '$M' : currencyMode === 'NGN_M' ? '₦M' : '₦B';

  const projectPeerChartOption = useMemo<EChartsOption | null>(() => {
    if (!selection || selection.type !== 'project') return null;
    const p = selection.project;

    // If this is a road project with verified km, compare its ₦B/km against peers + Nigerian benchmarks!
    if (p.unit === 'km' && p.implied_unit_cost_bn !== null) {
      const roadPeers = LEDGER_DATA.projects
        .filter((x) => x.unit === 'km' && x.implied_unit_cost_bn !== null)
        .sort((a, b) => (b.implied_unit_cost_bn ?? 0) - (a.implied_unit_cost_bn ?? 0));

      return {
        backgroundColor: 'transparent',
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          backgroundColor: t.tooltipBg,
          borderColor: t.tooltipBorder,
          textStyle: { color: t.tooltipText, fontSize: 12 },
        },
        grid: { left: 8, right: 48, top: 24, bottom: 24, containLabel: true },
        xAxis: {
          type: 'value',
          name: '₦B/km',
          max: 2.8,
          nameTextStyle: { color: t.muted, fontSize: 10 },
          splitLine: { lineStyle: { color: t.gridLine } },
          axisLabel: { color: t.muted, fontSize: 10 },
        },
        yAxis: {
          type: 'category',
          inverse: true,
          data: roadPeers.map((r) => r.name.replace(' Dual Carriageway', '').replace(' Road', '').slice(0, 22)),
          axisLine: { lineStyle: { color: t.axisLine } },
          axisLabel: { color: t.text, fontSize: 10 },
        },
        series: [
          {
            type: 'bar',
            barMaxWidth: 16,
            data: roadPeers.map((r) => ({
              value: r.implied_unit_cost_bn,
              itemStyle: {
                color: r.id === p.id ? t.naijaBright : isDark ? 'rgba(148,184,164,0.28)' : '#cbd5e1',
                borderRadius: [0, 4, 4, 0],
                borderColor: r.id === p.id ? '#ffffff' : 'transparent',
                borderWidth: r.id === p.id ? 1 : 0,
              },
            })),
            label: { show: true, position: 'right', color: t.text, fontFamily: 'IBM Plex Mono', fontSize: 10, formatter: '₦{c}B' },
            markLine: {
              symbol: 'none',
              lineStyle: { type: 'dashed', width: 1.6 },
              data: [
                { xAxis: 0.5, lineStyle: { color: t.naijaGreen }, label: { formatter: 'State Ref ₦0.5B', color: t.naijaGreen, fontSize: 9.5 } },
                { xAxis: 1.15, lineStyle: { color: t.amber }, label: { formatter: 'Dual Ref ₦1.15B', color: t.amber, fontSize: 9.5, position: 'insideEndTop' } },
              ],
            },
          },
        ],
      };
    }

    // Otherwise compare cost against same-sector peers (or top 6 overall if sector has 1-2 items)
    let peers = LEDGER_DATA.projects.filter((x) => x.sector === p.sector && x.disclosed_cost_bn !== null);
    if (peers.length < 3) {
      const topOthers = LEDGER_DATA.projects
        .filter((x) => x.disclosed_cost_bn !== null && x.id !== p.id)
        .sort((a, b) => (b.disclosed_cost_bn ?? 0) - (a.disclosed_cost_bn ?? 0))
        .slice(0, 5);
      peers = [p, ...topOthers];
    }
    peers = [...peers].sort((a, b) => (b.disclosed_cost_bn ?? 0) - (a.disclosed_cost_bn ?? 0)).slice(0, 7);

    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: t.tooltipBg,
        borderColor: t.tooltipBorder,
        textStyle: { color: t.tooltipText, fontSize: 12 },
      },
      grid: { left: 8, right: 50, top: 14, bottom: 26, containLabel: true },
      xAxis: {
        type: 'value',
        name: unit,
        nameTextStyle: { color: t.muted, fontSize: 10 },
        splitLine: { lineStyle: { color: t.gridLine } },
        axisLabel: { color: t.muted, fontSize: 10 },
      },
      yAxis: {
        type: 'category',
        inverse: true,
        data: peers.map((r) => r.name.slice(0, 24)),
        axisLine: { lineStyle: { color: t.axisLine } },
        axisLabel: { color: t.text, fontSize: 10 },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 16,
          data: peers.map((r) => ({
            value: conv(r.disclosed_cost_bn ?? 0),
            itemStyle: {
              color: r.id === p.id ? t.naijaBright : isDark ? 'rgba(148,184,164,0.28)' : '#cbd5e1',
              borderRadius: [0, 4, 4, 0],
            },
          })),
          label: { show: true, position: 'right', color: t.text, fontFamily: 'IBM Plex Mono', fontSize: 10, formatter: `{c} ${unit}` },
        },
      ],
    };
  }, [selection, currencyMode, fxRate, isDark]);

  const projectShareDonutOption = useMemo<EChartsOption | null>(() => {
    if (!selection || selection.type !== 'project') return null;
    const p = selection.project;
    const cost = p.disclosed_cost_bn ?? 0;
    const sectorTotal = LEDGER_DATA.projects
      .filter((x) => x.sector === p.sector && x.disclosed_cost_bn !== null)
      .reduce((acc, x) => acc + (x.disclosed_cost_bn ?? 0), 0);
    const otherInSector = Math.max(0, sectorTotal - cost);
    const restOfCap = Math.max(0, k.state_capital_actual_2023_2026q3_bn - sectorTotal);

    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        backgroundColor: t.tooltipBg,
        borderColor: t.tooltipBorder,
        textStyle: { color: t.tooltipText, fontSize: 12 },
        formatter: `{b}: <strong>{c} ${unit}</strong> ({d}%)`,
      },
      legend: { bottom: 0, textStyle: { color: t.muted, fontSize: 10 } },
      series: [
        {
          type: 'pie',
          radius: ['46%', '72%'],
          center: ['50%', '43%'],
          label: { show: false },
          data: [
            { value: conv(cost), name: 'This Project (Multi-Yr Award)', itemStyle: { color: t.naijaBright } },
            { value: conv(otherInSector), name: `Other ${p.sector} Net Awards`, itemStyle: { color: t.sky } },
            { value: conv(restOfCap), name: 'Rest of ₦913.3B Post-Inaug Cap', itemStyle: { color: isDark ? '#18382a' : '#e2eee7' } },
          ],
        },
      ],
    };
  }, [selection, currencyMode, fxRate, isDark, k.state_capital_actual_2023_2026q3_bn]);

  const gapBreakdownChartOption = useMemo<EChartsOption | null>(() => {
    if (!selection || selection.type !== 'gap') return null;
    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: t.tooltipBg,
        borderColor: t.tooltipBorder,
        textStyle: { color: t.tooltipText, fontSize: 12 },
      },
      grid: { left: 52, right: 16, top: 24, bottom: 28 },
      xAxis: {
        type: 'category',
        data: LEDGER_DATA.fiscal_years.map((y) => y.year),
        axisLine: { lineStyle: { color: t.axisLine } },
        axisLabel: { color: t.text, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        name: unit,
        nameTextStyle: { color: t.muted, fontSize: 10 },
        splitLine: { lineStyle: { color: t.gridLine } },
        axisLabel: { color: t.muted, fontSize: 10 },
      },
      series: [
        {
          name: 'Verified State Capital Actual',
          type: 'bar',
          barMaxWidth: 38,
          data: LEDGER_DATA.fiscal_years.map((y) => ({
            value: conv(y.actual_capital_exp),
            itemStyle: { color: t.amber, borderRadius: [5, 5, 0, 0] },
          })),
          label: { show: true, position: 'top', color: t.text, fontFamily: 'IBM Plex Mono', fontSize: 10.5, formatter: `{c} ${unit}` },
        },
      ],
    };
  }, [selection, currencyMode, fxRate, isDark]);

  if (!selection) return null;

  // 1. UNITEMIZED CAPITAL GAP INSPECTOR
  if (selection.type === 'gap') {
    const undisclosedProjects = LEDGER_DATA.projects.filter((p) => p.disclosed_cost_bn === null);

    return (
      <div className="animate-tab-in mt-4 rounded-2xl border-2 border-amber-500/45 bg-amber-50/75 p-4 sm:p-5 dark:border-amber-500/40 dark:bg-amber-950/20">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-bold text-white">
                <HelpCircle className="h-3 w-3" /> PUBLIC DISCLOSURE GAP (?)
              </span>
              <SourcePills ids={['SRC-03', 'SRC-02', 'SRC-04']} compact />
            </div>
            <h3 className="font-editorial mt-2 text-xl font-bold text-slate-900 dark:text-white">
              Other Capital Cash Lines Outside Tracked Flagship Awards (BPR Cash ≠ Multi-Year Awards)
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-amber-100/85">
              Katsina&apos;s primary Budget Performance Reports record <strong>{formatMoneyBn(k.state_capital_actual_2024_2026q3_bn, currencyMode, fxRate)}</strong> in verified FY24–Q3 2026 cash capital expenditure (<strong>{formatMoneyBn(k.state_capital_actual_2023_2026q3_bn, currencyMode, fxRate)}</strong> post-inauguration including H2 2023), while our 26 de-duplicated flagship contract announcements sum to <strong>{formatMoneyBn(k.disclosed_projects_sum_bn, currencyMode, fxRate)}</strong> (after quarantining ₦77.94B in overlapping awards). <strong>Methodological rule:</strong> multi-year contract award values cannot be subtracted naively from annual cash BPR disbursements — Q3 2026 BPR Table 20 does publish project-level capital lines, but Katsina&apos;s e-Procurement portal still scores <strong>5/11</strong> (BudgIT Q2 2026: <em>&ldquo;no contracts were available&rdquo;</em>), leaving contractor names and BOQs unpublished.
            </p>
          </div>
          <button
            type="button"
            onClick={() => { haptics.tap(); onSelect(null); }}
            className="touch-press rounded-xl border border-amber-300 bg-white/80 p-1.5 text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200"
            aria-label="Close inspector"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-xl border border-amber-200/80 bg-white/85 p-3.5 lg:col-span-7 dark:border-amber-800/40 dark:bg-[#14171f]">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Post-Inauguration State Capital Cash Actuals by Fiscal Year (₦913.28B Total · ₦892.49B FY24–Q3 26)
            </div>
            {gapBreakdownChartOption && <EChartBox option={gapBreakdownChartOption} height={210} />}
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-amber-200/80 bg-white/85 p-3.5 lg:col-span-5 dark:border-amber-800/40 dark:bg-[#14171f]">
            <div>
              <div className="text-xs font-bold text-amber-800 dark:text-amber-300">
                4 Major Named Programs Whose Costs Are Undisclosed Inside This Gap:
              </div>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                {undisclosedProjects.map((u) => (
                  <li key={u.id}>
                    <button
                      type="button"
                      onClick={() => { haptics.select(); onSelect({ type: 'project', project: u }); }}
                      className="flex w-full items-center justify-between rounded-lg bg-amber-50/90 px-2.5 py-1.5 text-left font-semibold hover:bg-amber-100 dark:bg-[#161922] dark:hover:bg-white/[0.08]"
                    >
                      <span className="truncate">{u.name}</span>
                      <ArrowRight className="ml-2 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-300" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => { haptics.select(); onNavigateTab('benchmarks'); }}
              className="touch-press mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-3 py-2 text-xs font-bold text-white hover:bg-amber-700"
            >
              Stress-Test This Gap in Cost Simulator <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. SECTOR DRILL-DOWN PICKER
  if (selection.type === 'sector') {
    const sectorProjects = LEDGER_DATA.projects.filter((p) => p.sector === selection.sector);
    const sectorSum = sectorProjects.reduce((acc, p) => acc + (p.disclosed_cost_bn ?? 0), 0);

    return (
      <div className="animate-tab-in mt-4 rounded-2xl border border-[#008751]/40 bg-emerald-50/70 p-4 dark:border-emerald-500/35 dark:bg-[#161922]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="rounded-md bg-[#008751] px-2 py-0.5 text-[10px] font-bold text-white">SECTOR ZOOM</span>
            <h3 className="font-editorial mt-1 text-lg font-bold text-slate-900 dark:text-white">
              {selection.sector} — {sectorProjects.length} Tracked Programs ({formatMoneyBn(sectorSum, currencyMode, fxRate)} disclosed)
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Tap any project card below (or click its box in the zoomed treemap above) for full cost visualization &amp; audit details:
            </p>
          </div>
          <button
            type="button"
            onClick={() => { haptics.tap(); onSelect(null); }}
            className="rounded-xl border border-emerald-200 bg-white p-1.5 text-slate-600 dark:border-white/[0.1] dark:bg-[#161922] dark:text-slate-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {sectorProjects.map((proj) => (
            <button
              key={proj.id}
              type="button"
              onClick={() => { haptics.select(); onSelect({ type: 'project', project: proj }); }}
              className="touch-press flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-white p-3 text-left hover:border-[#008751] dark:border-white/[0.09] dark:bg-[#161922] dark:hover:border-emerald-400"
            >
              <div className="min-w-0">
                <div className="font-mono-num text-[10px] text-slate-500 dark:text-slate-400">{proj.id} · {proj.verification}</div>
                <div className="truncate text-xs font-bold text-slate-900 dark:text-white">{proj.name}</div>
              </div>
              <div className="font-mono-num shrink-0 text-xs font-extrabold text-[#006b3f] dark:text-emerald-300">
                {formatMoneyBn(proj.disclosed_cost_bn, currencyMode, fxRate)}
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 3. DETAILED PROJECT DOSSIER WITH DUAL CUSTOM VISUALIZATIONS
  const p = selection.project;
  const costBn = p.disclosed_cost_bn ?? 0;
  const pctOfStateCap = costBn > 0 ? ((costBn / k.state_capital_actual_2023_2026q3_bn) * 100).toFixed(2) : '0.00';
  const sectorPeers = LEDGER_DATA.projects.filter((x) => x.sector === p.sector);
  const cdpWardEquiv = costBn > 0 ? Math.round(costBn / 0.01) : 0; // ₦10M per ward
  const hospPerimeterEquiv = costBn > 0 ? Math.round(costBn / 0.0502) : 0; // ₦50.2M per hospital

  const verifBadge =
    p.evidence_status === 'Verified'
      ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-300'
      : p.evidence_status === 'Partially Verified'
        ? 'bg-sky-100 text-sky-900 dark:bg-sky-500/20 dark:text-sky-300'
        : p.evidence_status === 'Cost Discrepancy Identified' || p.evidence_status === 'Disputed'
          ? 'bg-rose-100 text-rose-900 dark:bg-rose-500/20 dark:text-rose-300'
          : 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300';

  return (
    <div className="animate-tab-in mt-4 rounded-2xl border-2 border-[#008751]/45 bg-emerald-50/60 p-4 sm:p-5 dark:border-emerald-500/40 dark:bg-[#14171f]">
      {/* Top Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
            <span className="font-mono-num rounded-md bg-[#008751] px-2 py-0.5 font-bold text-white">{p.id}</span>
            <span className="rounded-md bg-emerald-100 px-2 py-0.5 font-bold text-emerald-900 dark:bg-white/[0.07] dark:text-slate-300">{p.sector}</span>
            <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-bold ${verifBadge}`}>
              {p.evidence_status === 'Verified' ? <CheckCircle2 className="h-3 w-3" /> : p.evidence_status === 'Unverified' ? <HelpCircle className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
              {p.evidence_status}
            </span>
            <SourcePills ids={p.source_ids} compact />
          </div>
          <h3 className="font-editorial mt-2 text-xl font-bold text-slate-900 sm:text-2xl dark:text-white">
            {p.name}
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-[#008751] dark:text-emerald-400" /> {p.zone} ({p.lgas.join(', ')})</span>
            <span className="inline-flex items-center gap-1"><Building2 className="h-3.5 w-3.5 text-[#008751] dark:text-emerald-400" /> {p.contractor}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => { haptics.tap(); onSelect(null); }}
          className="touch-press rounded-xl border border-emerald-200 bg-white p-1.5 text-slate-700 hover:bg-emerald-100 dark:border-white/[0.12] dark:bg-[#161922] dark:text-slate-300"
          aria-label="Close project detail"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* 4 Key Project Metrics */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-xl border border-emerald-200/80 bg-white p-3 dark:border-white/[0.09] dark:bg-[#181c26]">
          <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">Disclosed Cost</div>
          <div className="font-mono-num mt-0.5 text-lg font-extrabold text-[#006b3f] dark:text-emerald-300">
            {formatMoneyBn(p.disclosed_cost_bn, currencyMode, fxRate)}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">{p.year} · {p.status}</div>
        </div>

        <div className="rounded-xl border border-emerald-200/80 bg-white p-3 dark:border-white/[0.09] dark:bg-[#181c26]">
          <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">Implied Unit Rate</div>
          <div className="font-mono-num mt-0.5 text-lg font-extrabold text-slate-900 dark:text-white">
            {p.implied_unit_cost_bn !== null ? formatMoneyBn(p.implied_unit_cost_bn, currencyMode, fxRate) : 'Undisclosed'}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">{p.unit_label}</div>
        </div>

        <div className="rounded-xl border border-emerald-200/80 bg-white p-3 dark:border-white/[0.09] dark:bg-[#181c26]">
          <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">vs. ₦913.3B Cap Cash</div>
          <div className="font-mono-num mt-0.5 text-lg font-extrabold text-sky-700 dark:text-sky-300">
            {costBn > 0 ? `${pctOfStateCap}%` : 'N/A'}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">{p.figure_type} · {p.funding_source}</div>
        </div>

        <div className="rounded-xl border border-emerald-200/80 bg-white p-3 dark:border-white/[0.09] dark:bg-[#181c26]">
          <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
            <Scale className="h-3 w-3 text-[#008751]" /> Scale Context
          </div>
          <div className="font-mono-num mt-0.5 text-sm font-extrabold text-slate-900 dark:text-white">
            {costBn > 0 ? `${cdpWardEquiv.toLocaleString()} Ward CDP grants` : 'Cost Undisclosed'}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">
            {costBn > 0 ? `≈ ${hospPerimeterEquiv.toLocaleString()} hospital perimeters` : 'Requires OCDS BOQ'}
          </div>
        </div>
      </div>

      {/* Dual Visualizations for the Clicked Project */}
      {costBn > 0 && (
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-xl border border-emerald-200/80 bg-white p-3.5 lg:col-span-7 dark:border-white/[0.09] dark:bg-[#181c26]">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
              {p.unit === 'km' && p.implied_unit_cost_bn !== null
                ? 'Unit Cost Benchmark: This Road (Green) vs. All Katsina Roads & State Ref (₦B/km)'
                : `Peer Cost Comparison: This Project (Green) vs. ${p.sector} & Top Contracts`}
            </div>
            {projectPeerChartOption && <EChartBox option={projectPeerChartOption} height={220} />}
          </div>

          <div className="rounded-xl border border-emerald-200/80 bg-white p-3.5 lg:col-span-5 dark:border-white/[0.09] dark:bg-[#181c26]">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Footprint Inside Sector &amp; Total State Capital Actuals
            </div>
            {projectShareDonutOption && <EChartBox option={projectShareDonutOption} height={220} />}
          </div>
        </div>
      )}

      {/* Official Rationale vs Documented Open Questions */}
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-emerald-200 bg-white p-3.5 text-xs dark:border-white/[0.09] dark:bg-[#181c26]">
          <div className="font-bold text-[#006b3f] dark:text-emerald-300">Official Rationale &amp; Scope</div>
          <p className="mt-1.5 leading-relaxed text-slate-700 dark:text-slate-200">{p.official_rationale}</p>
        </div>

        <div className="rounded-xl border border-amber-300/80 bg-amber-50 p-3.5 text-xs dark:border-amber-500/35 dark:bg-amber-950/25">
          <div className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
            <HelpCircle className="h-3.5 w-3.5" /> Open Verification Questions ({p.open_questions.length})
          </div>
          <ul className="mt-1.5 space-y-1.5 leading-relaxed text-amber-950 dark:text-amber-100/90">
            {p.open_questions.map((q, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <span className="font-mono-num mt-0.5 rounded bg-amber-500/25 px-1 text-[10px] font-bold text-amber-900 dark:text-amber-200">
                  ?{idx + 1}
                </span>
                <span>{q}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Sibling Quick Switcher + Full Registry CTA */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-emerald-200/80 pt-3 dark:border-white/[0.09]">
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
          <span className="shrink-0 text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
            Other {p.sector}:
          </span>
          {sectorPeers.map((sp) => (
            <button
              key={sp.id}
              type="button"
              onClick={() => { haptics.tap(); onSelect({ type: 'project', project: sp }); }}
              className={`touch-press shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                sp.id === p.id
                  ? 'bg-[#008751] text-white'
                  : 'border border-emerald-200 bg-white text-slate-700 hover:border-[#008751] dark:border-white/[0.09] dark:bg-[#181c26] dark:text-slate-300'
              }`}
            >
              {sp.name.slice(0, 22)}{sp.name.length > 22 ? '…' : ''}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => { haptics.select(); onNavigateTab('projects'); }}
          className="touch-press inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#008751] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#006b3f]"
        >
          View All 26 Projects <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
