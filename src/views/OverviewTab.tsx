import React, { useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Coins,
  HelpCircle,
  Landmark,
  Plane,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { LEDGER_DATA } from '../data/ledgerData';
import { SITE_VISUALS } from '../data/projectVisuals';
import { EChartBox } from '../components/EChartBox';
import { SectionVisualBanner } from '../components/SectionVisualBanner';
import { SourcePills } from '../components/SourcePills';
import { AnimatedMoneyFlow } from '../components/AnimatedMoneyFlow';
import { TreemapInspectorPanel, type TreemapSelection } from '../components/TreemapInspectorPanel';
import { useTheme } from '../components/ThemeContext';
import { getChartTokens } from '../utils/chartTheme';
import { type CurrencyMode, formatMoneyBn } from '../utils/format';
import { haptics } from '../utils/haptics';

interface OverviewTabProps {
  currencyMode: CurrencyMode;
  fxRate: number;
  onNavigateTab: (tab: string) => void;
}

type SankeyPeriod = 'cumulative' | '2025' | '2024';

export const OverviewTab: React.FC<OverviewTabProps> = ({
  currencyMode,
  fxRate,
  onNavigateTab,
}) => {
  const { isDark } = useTheme();
  const t = getChartTokens(isDark);
  const [sankeyPeriod, setSankeyPeriod] = useState<SankeyPeriod>('cumulative');
  const [treemapSelection, setTreemapSelection] = useState<TreemapSelection>({
    type: 'project',
    project: LEDGER_DATA.projects[0],
  });
  const k = LEDGER_DATA.summary_kpis;

  const conv = (bn: number) =>
    currencyMode === 'USD_M'
      ? Number(((bn * 1000) / fxRate).toFixed(1))
      : currencyMode === 'NGN_M'
        ? Math.round(bn * 1000)
        : Number(bn.toFixed(2));
  const unit = currencyMode === 'USD_M' ? '$M' : currencyMode === 'NGN_M' ? '₦M' : '₦B';

  const sankeyOption = useMemo<EChartsOption>(() => {
    const unitSuffix = currencyMode === 'USD_M' ? 'M USD' : currencyMode === 'NGN_M' ? 'M ₦' : 'B ₦';

    let nodes: { name: string; itemStyle?: { color: string } }[] = [];
    let links: { source: string; target: string; value: number }[] = [];

    if (sankeyPeriod === 'cumulative') {
      nodes = [
        { name: 'State Gross FAAC (Post-Inaug)', itemStyle: { color: '#008751' } },
        { name: 'State IGR (BPR Actual)', itemStyle: { color: '#0d9488' } },
        { name: 'Grants & Cap Receipts', itemStyle: { color: '#0284c7' } },
        { name: '34-LGA Net FAAC', itemStyle: { color: '#7c3aed' } },
        { name: 'State Treasury (New Rev)', itemStyle: { color: '#005c37' } },
        { name: '34 LGA Joint Pool (Net)', itemStyle: { color: '#6d28d9' } },
        { name: 'State Capital Cash (BPR)', itemStyle: { color: '#10b981' } },
        { name: 'Recurrent & Debt Cash', itemStyle: { color: '#64748b' } },
        { name: 'Cash Bal & Carryover Var (?)', itemStyle: { color: '#d97706' } },
        { name: 'Unverified LGA Spend (0/34)', itemStyle: { color: '#9333ea' } },
      ];
      links = [
        { source: 'State Gross FAAC (Post-Inaug)', target: 'State Treasury (New Rev)', value: conv(960.03) },
        { source: 'State IGR (BPR Actual)', target: 'State Treasury (New Rev)', value: conv(138.17) },
        { source: 'Grants & Cap Receipts', target: 'State Treasury (New Rev)', value: conv(435.92) },
        { source: '34-LGA Net FAAC', target: '34 LGA Joint Pool (Net)', value: conv(555.66) },
        { source: 'State Treasury (New Rev)', target: 'State Capital Cash (BPR)', value: conv(913.28) },
        { source: 'State Treasury (New Rev)', target: 'Recurrent & Debt Cash', value: conv(410.53) },
        { source: 'State Treasury (New Rev)', target: 'Cash Bal & Carryover Var (?)', value: conv(210.31) },
        { source: '34 LGA Joint Pool (Net)', target: 'Unverified LGA Spend (0/34)', value: conv(555.66) },
      ];
    } else if (sankeyPeriod === '2025') {
      nodes = [
        { name: 'State FAAC + BPR IGR (2025)', itemStyle: { color: '#008751' } },
        { name: 'Opening Balance (2025)', itemStyle: { color: '#0d9488' } },
        { name: 'Capital Receipts (2025)', itemStyle: { color: '#0284c7' } },
        { name: '34-LGA FAAC (2025 Exact)', itemStyle: { color: '#7c3aed' } },
        { name: 'State Treasury (2025)', itemStyle: { color: '#005c37' } },
        { name: '34 LGA Pool (2025)', itemStyle: { color: '#6d28d9' } },
        { name: 'Capital Actuals (64.1%)', itemStyle: { color: '#10b981' } },
        { name: 'Personnel (93.5%)', itemStyle: { color: '#64748b' } },
        { name: 'Overheads 2202 (83.1%)', itemStyle: { color: '#94a3b8' } },
        { name: 'Debt Serv (₦19.6B) & Other', itemStyle: { color: '#dc2626' } },
        { name: 'FY25 Closing Cash Bal', itemStyle: { color: '#d97706' } },
        { name: 'Unverified LGA Spend (0/34)', itemStyle: { color: '#9333ea' } },
      ];
      links = [
        { source: 'State FAAC + BPR IGR (2025)', target: 'State Treasury (2025)', value: conv(362.08) },
        { source: 'Opening Balance (2025)', target: 'State Treasury (2025)', value: conv(39.11) },
        { source: 'Capital Receipts (2025)', target: 'State Treasury (2025)', value: conv(166.09) },
        { source: '34-LGA FAAC (2025 Exact)', target: '34 LGA Pool (2025)', value: conv(208.60) },
        { source: 'State Treasury (2025)', target: 'Capital Actuals (64.1%)', value: conv(342.56) },
        { source: 'State Treasury (2025)', target: 'Personnel (93.5%)', value: conv(63.74) },
        { source: 'State Treasury (2025)', target: 'Overheads 2202 (83.1%)', value: conv(38.37) },
        { source: 'State Treasury (2025)', target: 'Debt Serv (₦19.6B) & Other', value: conv(37.74) },
        { source: 'State Treasury (2025)', target: 'FY25 Closing Cash Bal', value: conv(84.87) },
        { source: '34 LGA Pool (2025)', target: 'Unverified LGA Spend (0/34)', value: conv(208.60) },
      ];
    } else {
      nodes = [
        { name: 'State Gross FAAC (2024)', itemStyle: { color: '#008751' } },
        { name: 'State IGR (2024 BPR)', itemStyle: { color: '#0d9488' } },
        { name: 'Grants & Cap Receipts (2024)', itemStyle: { color: '#0284c7' } },
        { name: 'Opening Balance (2024)', itemStyle: { color: '#14b8a6' } },
        { name: '34-LGA FAAC (2024 Gross)', itemStyle: { color: '#7c3aed' } },
        { name: 'State Treasury (2024)', itemStyle: { color: '#005c37' } },
        { name: '34 LGA Pool (2024)', itemStyle: { color: '#6d28d9' } },
        { name: 'Capital Actuals (76.2%)', itemStyle: { color: '#10b981' } },
        { name: 'Recurrent Actuals (2024)', itemStyle: { color: '#64748b' } },
        { name: '2025 Opening Bal', itemStyle: { color: '#0284c7' } },
        { name: 'Carryover Var (₦84.74B ?)', itemStyle: { color: '#d97706' } },
        { name: 'LGA FAAC Deductions', itemStyle: { color: '#dc2626' } },
        { name: 'Unverified LGA Net (0/34)', itemStyle: { color: '#9333ea' } },
      ];
      links = [
        { source: 'State Gross FAAC (2024)', target: 'State Treasury (2024)', value: conv(341.55) },
        { source: 'State IGR (2024 BPR)', target: 'State Treasury (2024)', value: conv(32.31) },
        { source: 'Grants & Cap Receipts (2024)', target: 'State Treasury (2024)', value: conv(139.86) },
        { source: 'Opening Balance (2024)', target: 'State Treasury (2024)', value: conv(15.61) },
        { source: '34-LGA FAAC (2024 Gross)', target: '34 LGA Pool (2024)', value: conv(155.19) },
        { source: 'State Treasury (2024)', target: 'Capital Actuals (76.2%)', value: conv(304.44) },
        { source: 'State Treasury (2024)', target: 'Recurrent Actuals (2024)', value: conv(101.04) },
        { source: 'State Treasury (2024)', target: '2025 Opening Bal', value: conv(39.11) },
        { source: 'State Treasury (2024)', target: 'Carryover Var (₦84.74B ?)', value: conv(84.74) },
        { source: '34 LGA Pool (2024)', target: 'LGA FAAC Deductions', value: conv(18.50) },
        { source: '34 LGA Pool (2024)', target: 'Unverified LGA Net (0/34)', value: conv(136.69) },
      ];
    }

    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        backgroundColor: t.tooltipBg,
        borderColor: t.tooltipBorder,
        textStyle: { color: t.tooltipText, fontSize: 12 },
        formatter: (params: unknown) => {
          const p = params as { dataType?: string; name?: string; value?: number; data?: { source: string; target: string; value: number } };
          if (p.dataType === 'edge' && p.data) {
            return `<div style="font-weight:700">${p.data.source} → ${p.data.target}</div><div class="font-mono mt-1" style="color:#008751">${p.data.value.toLocaleString()} ${unitSuffix}</div>`;
          }
          return `<div style="font-weight:700">${p.name}</div><div class="font-mono mt-1" style="color:#008751">${(p.value ?? 0).toLocaleString()} ${unitSuffix}</div>`;
        },
      },
      series: [
        {
          type: 'sankey',
          layout: 'none',
          emphasis: { focus: 'adjacency' },
          nodeAlign: 'justify',
          nodeGap: 12,
          nodeWidth: 14,
          left: 8,
          right: '24%',
          top: 12,
          bottom: 12,
          data: nodes,
          links,
          lineStyle: { color: 'gradient', curveness: 0.45, opacity: isDark ? 0.45 : 0.35 },
          label: { color: t.text, fontSize: 10.5, fontWeight: 600, overflow: 'truncate' },
        },
      ],
    };
  }, [sankeyPeriod, currencyMode, fxRate, isDark]);

  const treemapOption = useMemo<EChartsOption>(() => {
    const sectorGroups: Record<string, { name: string; value: number; projectId: string; nodeType: 'project' }[]> = {};
    LEDGER_DATA.projects.forEach((p) => {
      if (!p.disclosed_cost_bn || p.overlap_excluded) return;
      if (!sectorGroups[p.sector]) sectorGroups[p.sector] = [];
      sectorGroups[p.sector].push({
        name: p.name,
        value: conv(p.disclosed_cost_bn),
        projectId: p.id,
        nodeType: 'project',
      });
    });

    const palette: Record<string, string> = {
      'Works & Roads': '#0284c7',
      'Agriculture & Food Security': '#008751',
      'Security & Home Affairs': '#dc2626',
      'Water & Sanitation': '#0891b2',
      'Grassroots & LGA Dev': '#7c3aed',
      'Social Protection & Relief': '#d97706',
      'Economy & Energy': '#4f46e5',
      Health: '#059669',
    };

    const treeData = [
      ...Object.entries(sectorGroups).map(([sector, children]) => ({
        name: sector,
        sectorName: sector,
        nodeType: 'sector' as const,
        itemStyle: { color: palette[sector] ?? '#334155', borderColor: isDark ? '#04100b' : '#ffffff', borderWidth: 2 },
        children,
      })),
      {
        name: 'Other BPR Capital Lines (Cash ≠ Multi-Yr Awards)',
        nodeType: 'gap' as const,
        itemStyle: { color: '#b45309', borderColor: isDark ? '#04100b' : '#ffffff', borderWidth: 2 },
        value: conv(Math.max(0, k.state_capital_actual_2023_2026q3_bn - k.disclosed_projects_sum_bn)),
      },
    ];

    return {
      backgroundColor: 'transparent',
      tooltip: {
        backgroundColor: t.tooltipBg,
        borderColor: t.tooltipBorder,
        textStyle: { color: t.tooltipText, fontSize: 12 },
        formatter: (params: unknown) => {
          const p = params as { name: string; value: number; data?: { nodeType?: string } };
          const hint =
            p.data?.nodeType === 'project'
              ? 'Click to open full project breakdown & charts ↓'
              : p.data?.nodeType === 'gap'
                ? 'Click to inspect the Unitemized Capital Gap ↓'
                : 'Click to zoom into sector projects';
          const roundedVal = currencyMode === 'NGN_M' ? Math.round(p.value ?? 0) : Number((p.value ?? 0).toFixed(2));
          return `<div style="font-weight:700">${p.name}</div>
            <div class="font-mono mt-1" style="color:#10b981">${roundedVal.toLocaleString()} ${unit}</div>
            <div style="font-size:10.5px;opacity:0.8;margin-top:3px">${hint}</div>`;
        },
      },
      series: [
        {
          type: 'treemap',
          roam: false,
          nodeClick: 'zoomToNode',
          breadcrumb: {
            show: true,
            itemStyle: { color: isDark ? '#0b2a1d' : '#008751', borderColor: 'transparent', textStyle: { color: '#ffffff', fontSize: 11 } },
          },
          label: {
            show: true,
            formatter: (params: unknown) => {
              const p = params as { name: string; value?: number };
              const v = currencyMode === 'NGN_M' ? Math.round(p.value ?? 0) : Number((p.value ?? 0).toFixed(2));
              return `${p.name}\n${v.toLocaleString()} ${unit}`;
            },
            fontSize: 10,
            color: '#ffffff',
            fontWeight: 600,
          },
          upperLabel: {
            show: true,
            height: 22,
            color: '#ffffff',
            fontSize: 11,
            fontWeight: 'bold',
            formatter: (params: unknown) => {
              const p = params as { name: string; value?: number };
              const v = currencyMode === 'NGN_M' ? Math.round(p.value ?? 0) : Number((p.value ?? 0).toFixed(2));
              return `${p.name} · ${v.toLocaleString()} ${unit}`;
            },
          },
          levels: [
            { itemStyle: { borderColor: isDark ? '#04100b' : '#ffffff', borderWidth: 3, gapWidth: 3 } },
            { itemStyle: { borderColor: isDark ? '#071c13' : '#f3f7f4', borderWidth: 1.5, gapWidth: 1.5 } },
          ],
          data: treeData,
        },
      ],
    };
  }, [currencyMode, fxRate, isDark, k.state_capital_actual_2023_2026q3_bn, k.disclosed_projects_sum_bn]);

  const handleTreemapClick = (params: unknown) => {
    const p = params as { data?: { nodeType?: string; projectId?: string; sectorName?: string } };
    const node = p?.data;
    if (!node) return;
    if (node.nodeType === 'project' && node.projectId) {
      const found = LEDGER_DATA.projects.find((item) => item.id === node.projectId);
      if (found) {
        haptics.select();
        setTreemapSelection({ type: 'project', project: found });
      }
    } else if (node.nodeType === 'gap') {
      haptics.select();
      setTreemapSelection({ type: 'gap' });
    } else if (node.nodeType === 'sector' && node.sectorName) {
      haptics.tap();
      setTreemapSelection({ type: 'sector', sector: node.sectorName });
    }
  };

  return (
    <div className="animate-tab-in space-y-5">
      <SectionVisualBanner
        image={SITE_VISUALS.katsinaHero}
        alt="Illustrative Katsina State civic skyline and Gobarau Minaret at golden hour"
        eyebrow="Interactive Public Money Flow & Treemap"
        title="Follow Every Naira Across Katsina State"
        subtitle="Trace ₦2.09T in de-duplicated post-inauguration public inflows (excl. Opening Balances) against ₦1.25T verified FY24–Q3 26 State cash expenditure (₦1.32T post-inaug) and ₦555.66B unverified 34-LGA FAAC."
        icon={<TrendingUp className="h-3.5 w-3.5" />}
        metricLabel="Verified State Cash Exp (FY24–Q3 26)"
        metricValue={formatMoneyBn(k.verified_state_exp_fy24_q326_bn, currencyMode, fxRate)}
        sourceIds={['SRC-03', 'SRC-27', 'SRC-24']}
        accentColor="emerald"
      />

      {/* Quick Plain-English Shortcut Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#008751]/25 bg-emerald-50/80 px-4 py-3 text-xs text-emerald-950 dark:border-white/[0.12] dark:bg-[#161922] dark:text-slate-100">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 shrink-0 text-[#008751] dark:text-emerald-400" />
          <span>
            <strong>Want the simple, jargon-free version first?</strong> Tap the <strong>Plain English Guide</strong> or click any <span className="font-mono-num rounded bg-[#008751] px-1.5 py-0.5 text-[10px] font-bold text-white">SRC-XX</span> pill to verify sources.
          </span>
        </div>
        <button
          onClick={() => {
            haptics.select();
            onNavigateTab('simple');
          }}
          className="touch-press rounded-xl bg-[#008751] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#006b3f]"
        >
          Open Plain English Guide →
        </button>
      </div>

      {/* Animated Live Money Flow River */}
      <AnimatedMoneyFlow />

      {/* Hero KPI Strip — 6 Rich Source-Cited Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div className="civic-card civic-card-interactive flex flex-col justify-between rounded-2xl p-4">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span>Combined Inflow</span>
              <Landmark className="h-4 w-4 text-[#008751] dark:text-emerald-400" />
            </div>
            <div className="font-mono-num mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-white">
              {formatMoneyBn(k.combined_inflow_envelope_bn, currencyMode, fxRate)}
            </div>
            <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
              State {formatMoneyBn(k.state_revenue_2023_2026q3_bn, currencyMode, fxRate)} + 34 LGAs {formatMoneyBn(k.lga_faac_jun2023_jul2026_bn, currencyMode, fxRate)}
            </p>
          </div>
          <div className="mt-2.5 border-t border-emerald-100 pt-2 dark:border-white/[0.08]">
            <SourcePills ids={['SRC-03', 'SRC-25', 'SRC-21']} compact />
          </div>
        </div>

        <div
          onClick={() => { haptics.tap(); onNavigateTab('fiscal'); }}
          className="civic-card civic-card-interactive flex cursor-pointer flex-col justify-between rounded-2xl p-4"
        >
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span>State Capital Actuals</span>
              <TrendingUp className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            </div>
            <div className="font-mono-num mt-1.5 text-2xl font-extrabold text-[#006b3f] dark:text-emerald-300">
              {formatMoneyBn(k.state_capital_actual_2023_2026q3_bn, currencyMode, fxRate)}
            </div>
            <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-400">
              {formatMoneyBn(k.state_capital_actual_2024_2026q3_bn, currencyMode, fxRate)} FY24–9M 26 <ArrowUpRight className="h-3 w-3" />
            </p>
          </div>
          <div className="mt-2.5 border-t border-emerald-100 pt-2 dark:border-white/[0.08]">
            <SourcePills ids={['SRC-03', 'SRC-04']} compact />
          </div>
        </div>

        <div
          onClick={() => { haptics.tap(); onNavigateTab('security'); }}
          className="civic-card civic-card-interactive flex cursor-pointer flex-col justify-between rounded-2xl p-4"
        >
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span>Security Spend</span>
              <ShieldAlert className="h-4 w-4 text-rose-600 dark:text-rose-400" />
            </div>
            <div className="font-mono-num mt-1.5 text-2xl font-extrabold text-rose-700 dark:text-rose-300">
              {formatMoneyBn(k.security_cumulative_bn, currencyMode, fxRate)}
            </div>
            <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-400">
              State + 34 LGAs · 8 frontline <ArrowUpRight className="h-3 w-3" />
            </p>
          </div>
          <div className="mt-2.5 border-t border-emerald-100 pt-2 dark:border-white/[0.08]">
            <SourcePills ids={['SRC-09', 'SRC-10']} compact />
          </div>
        </div>

        <div
          onClick={() => { haptics.tap(); onNavigateTab('travels'); }}
          className="civic-card civic-card-interactive flex cursor-pointer flex-col justify-between rounded-2xl p-4"
        >
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span>Gov. Travel &amp; Lodges</span>
              <Plane className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="font-mono-num mt-1.5 text-2xl font-extrabold text-amber-700 dark:text-amber-300">
              {formatMoneyBn(k.gov_travel_2026_budget_bn, currencyMode, fxRate)}
            </div>
            <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-400">
              33m H.E. travel: ₦6.86B · OHCS veh: ₦9.30B <ArrowUpRight className="h-3 w-3" />
            </p>
          </div>
          <div className="mt-2.5 border-t border-emerald-100 pt-2 dark:border-white/[0.08]">
            <SourcePills ids={['SRC-22', 'SRC-05']} compact />
          </div>
        </div>

        <div
          onClick={() => { haptics.tap(); onNavigateTab('projects'); }}
          className="civic-card civic-card-interactive flex cursor-pointer flex-col justify-between rounded-2xl p-4"
        >
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span>Named Projects</span>
              <Coins className="h-4 w-4 text-[#008751] dark:text-emerald-400" />
            </div>
            <div className="font-mono-num mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-white">
              {formatMoneyBn(k.disclosed_projects_sum_bn, currencyMode, fxRate)}
            </div>
            <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-400">
              {k.tracked_projects_count} programs tracked <ArrowUpRight className="h-3 w-3" />
            </p>
          </div>
          <div className="mt-2.5 border-t border-emerald-100 pt-2 dark:border-white/[0.08]">
            <SourcePills ids={['SRC-12', 'SRC-13', 'SRC-14']} compact />
          </div>
        </div>

        <div
          onClick={() => { haptics.tap(); onNavigateTab('transparency'); }}
          className="civic-card civic-card-interactive flex cursor-pointer flex-col justify-between rounded-2xl p-4"
        >
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span>Open Questions (?)</span>
              <HelpCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="font-mono-num mt-1.5 text-2xl font-extrabold text-amber-700 dark:text-amber-300">
              {k.open_questions_count} <span className="text-xs font-normal text-slate-500">flags</span>
            </div>
            <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-400">
              BudgIT e-Proc: <strong>{k.budgit_eprocurement_score}</strong> <ArrowUpRight className="h-3 w-3" />
            </p>
          </div>
          <div className="mt-2.5 border-t border-emerald-100 pt-2 dark:border-white/[0.08]">
            <SourcePills ids={['SRC-02', 'SRC-11']} compact />
          </div>
        </div>
      </div>

      {/* Follow the Money Sankey */}
      <div className="civic-card rounded-2xl p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-editorial text-xl font-bold text-slate-900 dark:text-white">
              Follow the Money: Inflows → Treasury Pools → Verified vs. Unitemized Outflows
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              Tap or hover any band to trace Naira/USD flows across State TSA and 34 Local Governments.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-emerald-200 bg-emerald-50 p-1 text-xs dark:border-white/[0.1] dark:bg-[#161922]">
              {(
                [
                  ['cumulative', 'Cumulative'],
                  ['2025', 'FY 2025'],
                  ['2024', 'FY 2024'],
                ] as const
              ).map(([val, lbl]) => (
                <button
                  key={val}
                  onClick={() => { haptics.tap(); setSankeyPeriod(val); }}
                  className={`rounded-lg px-2.5 py-1 font-semibold ${sankeyPeriod === val ? 'bg-[#008751] text-white' : 'text-slate-600 dark:text-slate-300'}`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <SourcePills ids={['SRC-03', 'SRC-25', 'SRC-21']} compact />
          </div>
        </div>
        <EChartBox option={sankeyOption} height={390} />
      </div>

      {/* Interactive Zoomable Capital Treemap + Detailed Clicked-Project Inspector */}
      <div className="civic-card rounded-2xl p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-editorial text-xl font-bold text-slate-900 dark:text-white">
              Zoomable Capital Map: Click Any Project, Sector, or Gap Block for Full Visual Breakdown
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              Proportional area view comparing <strong>₦275.27B</strong> in de-duplicated flagship contract announcements (excl. ₦77.94B overlapping awards) against Katsina&apos;s <strong>₦913.28B</strong> post-inauguration State capital cash actuals (₦892.49B FY24–Q3 26). Click any block to inspect unit-cost benchmarks, BPR checks, open questions, and direct sources.
            </p>
          </div>
          <SourcePills ids={['SRC-03', 'SRC-12', 'SRC-13', 'SRC-14', 'SRC-09']} compact />
        </div>

        {/* Quick Clickable Highlight Chips for Mobile/Desktop Instant Inspection */}
        <div className="no-scrollbar mb-3 flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => { haptics.select(); setTreemapSelection({ type: 'gap' }); }}
            className={`touch-press shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
              treemapSelection?.type === 'gap'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'border border-amber-500/35 bg-amber-500/12 text-amber-800 dark:text-amber-300'
            }`}
          >
            ? Inspect Unitemized Gap
          </button>
          {LEDGER_DATA.projects.filter((p) => p.disclosed_cost_bn !== null).slice(0, 8).map((p) => {
            const isSel = treemapSelection?.type === 'project' && treemapSelection.project.id === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => { haptics.select(); setTreemapSelection({ type: 'project', project: p }); }}
                className={`touch-press shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  isSel
                    ? 'bg-[#008751] text-white shadow-xs'
                    : 'border border-emerald-200 bg-emerald-50/70 text-slate-700 hover:border-[#008751] dark:border-white/[0.09] dark:bg-[#161922] dark:text-slate-300'
                }`}
              >
                {p.name.split('(')[0].trim().slice(0, 24)}
              </button>
            );
          })}
        </div>

        <EChartBox option={treemapOption} height={365} onChartClick={handleTreemapClick} />

        <TreemapInspectorPanel
          selection={treemapSelection}
          currencyMode={currencyMode}
          fxRate={fxRate}
          onSelect={setTreemapSelection}
          onNavigateTab={onNavigateTab}
        />
      </div>

      {/* Balanced Side-by-Side Evidence Cards */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="civic-card rounded-2xl border-emerald-200 p-5 dark:border-white/[0.1]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#008751] dark:text-emerald-300">
            <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4" /> Documented Fiscal &amp; Delivery Gains</span>
            <SourcePills ids={['SRC-06', 'SRC-08', 'SRC-18', 'SRC-02']} compact />
          </div>
          <ul className="mt-3 list-disc space-y-2 pl-4 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
            <li><strong>IGR Growth (with BPR vs. NBS Variance):</strong> BPR Independent Revenue climbed from ₦32.31B (FY24) to <strong>₦46.60B</strong> (FY25) and ₦43.82B (9M26); NBS reported ₦64.29B consolidated FY25 IGR (₦17.69B reconciliation gap).</li>
            <li><strong>Domestic Debt &amp; Payroll:</strong> Federal DMO confirmed domestic debt fell to <strong>₦14.11B</strong> (Dec 2025, SRC-08); biometric audit removed <strong>3,488 ghost workers</strong> (&gt;₦500M saved).</li>
            <li><strong>Timely Statutory PDFs &amp; Ward Grants:</strong> BudgIT SFTL Q2 2026 scored Katsina <strong>16/16</strong> on BIR timeliness and <strong>13/15</strong> on Citizens&apos; Budget; ₦7.61B 361-ward CDP &amp; ₦5.71B KT-CARES launched.</li>
          </ul>
        </div>

        <div className="civic-card rounded-2xl border-amber-200 p-5 dark:border-amber-800/50">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
            <span className="flex items-center gap-1.5"><AlertTriangle className="h-4 w-4" /> Documented Gaps &amp; Open Questions (?)</span>
            <SourcePills ids={['SRC-02', 'SRC-03', 'SRC-27', 'SRC-24']} compact />
          </div>
          <ul className="mt-3 list-disc space-y-2 pl-4 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
            <li><strong>Open Contracting &amp; Carryover Gaps:</strong> BudgIT SFTL Q2 2026 scores Katsina <strong>44/54 (81%)</strong> with <strong>5/11 e-Procurement</strong> (<em>&ldquo;no contracts were available&rdquo;</em>); Closing→Opening cash carryover variances total <strong>₦143.97B</strong> across FY24–26.</li>
            <li><strong>Overheads vs. Social Capital:</strong> 33-mo H.E. travel reached <strong>₦6.86B</strong> and catering/meals hit <strong>₦6.66B</strong> (4.4× RUWASSA rural water capital ₦1.52B), while 9M 2026 debt service (₦24.24B) = 55.3% of BPR IGR.</li>
            <li><strong>34-LGA &amp; Cost Discrepancy Audits:</strong> ₦555.66B Net 34-LGA FAAC has 0/34 LGA BPRs online; ₦36.87B security spend lacks receipts; 6 flagged projects show <strong>₦12.56B</strong> in quantified cost discrepancies above market ceilings.</li>
          </ul>
        </div>
      </div>
    </div>
  );
};
