import React, { useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import { Building, Car, Plane, Scale, Utensils } from 'lucide-react';
import { LEDGER_DATA } from '../data/ledgerData';
import { SITE_VISUALS } from '../data/projectVisuals';
import { EChartBox } from '../components/EChartBox';
import { SectionVisualBanner } from '../components/SectionVisualBanner';
import { SourcePills } from '../components/SourcePills';
import { useTheme } from '../components/ThemeContext';
import { getChartTokens } from '../utils/chartTheme';
import { type CurrencyMode, formatMoneyBn } from '../utils/format';
import { haptics } from '../utils/haptics';

interface ExecutiveTravelTabProps {
  currencyMode: CurrencyMode;
  fxRate: number;
}

const COMPARE_PRESETS = [
  { id: 'travel33m', label: '33-Mo H.E. Travel Actual (₦6.86B)', bn: 6.86, source_ids: ['SRC-24', 'SRC-27', 'SRC-03'] },
  { id: 'catering33m', label: '33-Mo Catering & Meals (₦6.66B)', bn: 6.66, source_ids: ['SRC-24', 'SRC-27', 'SRC-03'] },
  { id: 'vehicles26', label: 'FY26 OHCS Vehicles Rev. (₦9.30B)', bn: 9.3, source_ids: ['SRC-03'] },
  { id: 'travel25', label: 'FY25 H.E. Travel Actual (₦2.61B)', bn: 2.607, source_ids: ['SRC-27'] },
  { id: 'overheads25', label: 'FY25 2202 Overheads (₦38.37B)', bn: 38.37, source_ids: ['SRC-27'] },
] as const;

export const ExecutiveTravelTab: React.FC<ExecutiveTravelTabProps> = ({
  currencyMode,
  fxRate,
}) => {
  const { isDark } = useTheme();
  const t = getChartTokens(isDark);
  const exec = LEDGER_DATA.executive_overheads;
  const [selectedPresetId, setSelectedPresetId] = useState<string>('travel33m');

  const activePreset = COMPARE_PRESETS.find((p) => p.id === selectedPresetId) ?? COMPARE_PRESETS[0];

  const conv = (bn: number) =>
    currencyMode === 'USD_M'
      ? Number(((bn * 1000) / fxRate).toFixed(2))
      : currencyMode === 'NGN_M'
        ? Math.round(bn * 1000)
        : Number(bn.toFixed(2));
  const unit = currencyMode === 'USD_M' ? '$M' : currencyMode === 'NGN_M' ? '₦M' : '₦B';

  const travelAndOverheadOption = useMemo<EChartsOption>(() => {
    const cats = ['FY24\nTravel', 'FY25\nTravel', '9M26\nTravel', 'FY24\nCatering', 'FY25\nCatering', '9M26\nCatering', 'FY26 OHCS\nVeh. Rev.'];
    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: t.tooltipBg, borderColor: t.tooltipBorder, textStyle: { color: t.tooltipText, fontSize: 12 } },
      legend: { top: 0, textStyle: { color: t.muted, fontSize: 11 } },
      grid: { left: 48, right: 16, top: 38, bottom: 42 },
      xAxis: { type: 'category', data: cats, axisLine: { lineStyle: { color: t.axisLine } }, axisLabel: { color: t.text, fontSize: 10, interval: 0 } },
      yAxis: { type: 'value', name: unit, nameTextStyle: { color: t.muted }, splitLine: { lineStyle: { color: t.gridLine } }, axisLabel: { color: t.muted } },
      series: [
        { name: 'Local Travel / Foodstuffs / OHCS Paid', type: 'bar', stack: 'ov', barMaxWidth: 34, itemStyle: { color: t.naijaGreen }, data: [conv(1.549), conv(1.909), conv(1.162), conv(1.861), conv(1.735), conv(1.543), conv(2.50)] },
        {
          name: 'Intl Travel / Refreshments / Unspent Rev.',
          type: 'bar',
          stack: 'ov',
          barMaxWidth: 34,
          itemStyle: { color: t.amber, borderRadius: [5, 5, 0, 0] },
          data: [conv(0.865), conv(0.698), conv(0.677), conv(0.414), conv(0.587), conv(0.518), conv(6.80)],
          label: {
            show: true,
            position: 'top',
            color: t.text,
            fontFamily: 'IBM Plex Mono',
            fontSize: 10,
            formatter: (params: unknown) => {
              const p = params as { dataIndex: number };
              const totals = [2.414, 2.607, 1.839, 2.276, 2.322, 2.061, 9.30];
              return `${conv(totals[p.dataIndex])}`;
            },
          },
        },
      ],
    };
  }, [currencyMode, fxRate, isDark]);

  const executionVelocityOption = useMemo<EChartsOption>(() => {
    const rows = [
      { name: 'FY25 H.E. Travel (₦2.61B/₦2.67B)', pct: 97.6, color: t.rose },
      { name: 'FY24 H.E. Travel (₦2.41B/₦2.48B)', pct: 97.5, color: '#fb7185' },
      { name: 'FY25 Personnel (₦63.74B)', pct: 93.5, color: t.sky },
      { name: 'FY25 2202 Overheads (₦38.37B)', pct: 83.1, color: t.amber },
      { name: 'FY24 Capital Actuals', pct: 76.2, color: t.naijaGreen },
      { name: 'FY25 Capital Actuals', pct: 64.1, color: '#10b981' },
      { name: 'FY26 Q3 Capital Actuals', pct: 34.6, color: '#eab308' },
    ];
    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: t.tooltipBg, borderColor: t.tooltipBorder, textStyle: { color: t.tooltipText, fontSize: 12 } },
      grid: { left: 8, right: 46, top: 12, bottom: 24, containLabel: true },
      xAxis: { type: 'value', max: 115, splitLine: { lineStyle: { color: t.gridLine } }, axisLabel: { color: t.muted, formatter: '{value}%' } },
      yAxis: { type: 'category', inverse: true, data: rows.map((r) => r.name), axisLine: { lineStyle: { color: t.axisLine } }, axisLabel: { color: t.text, fontSize: 10 } },
      series: [
        {
          type: 'bar',
          barMaxWidth: 18,
          data: rows.map((r) => ({ value: r.pct, itemStyle: { color: r.color, borderRadius: [0, 4, 4, 0] } })),
          label: { show: true, position: 'right', color: t.text, fontFamily: 'IBM Plex Mono', fontSize: 10.5, formatter: '{c}%' },
          markLine: { symbol: 'none', lineStyle: { color: t.muted, type: 'dashed' }, data: [{ xAxis: 100, label: { formatter: '100%', color: t.muted, fontSize: 10 } }] },
        },
      ],
    };
  }, [isDark]);

  const cardIcons = [Plane, Utensils, Car, Building];

  return (
    <div className="animate-tab-in space-y-6">
      <SectionVisualBanner
        image={SITE_VISUALS.executiveOverheadsBg}
        alt="Illustrative Northern Nigerian civic government plaza and official avenue"
        eyebrow="Primary BPR Table 9 Executive Audit (FY24–9M 2026)"
        title="Government House Overheads vs. Social Delivery"
        subtitle="Direct Table 9 extractions from primary BPR PDFs: ₦6.86B H.E. official travel (33 mos), ₦6.66B catering/refreshments (4.4× RUWASSA water capital), ₦9.30B FY26 OHCS vehicles revised budget, and corrected ₦38.37B FY25 2202 Overheads."
        icon={<Plane className="h-3.5 w-3.5" />}
        metricLabel="33-Mo H.E. Travel Actual"
        metricValue={formatMoneyBn(6.86, currencyMode, fxRate)}
        sourceIds={['SRC-24', 'SRC-27', 'SRC-03']}
        accentColor="amber"
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/75 px-4 py-3 text-xs text-slate-700 dark:border-white/[0.1] dark:bg-[#161922] dark:text-slate-100">
        <div className="max-w-4xl leading-relaxed">
          <strong className="text-[#006b3f] dark:text-emerald-300">Statutory NCOA Classification:</strong> {exec.ncoa_context}
        </div>
        <SourcePills ids={['SRC-03', 'SRC-22', 'SRC-05', 'SRC-04']} compact />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {exec.summary_cards.map((card, idx) => {
          const Icon = cardIcons[idx % cardIcons.length];
          return (
            <div key={card.id} className="civic-card flex flex-col justify-between rounded-2xl p-4">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-bold text-slate-800 dark:text-slate-100">{card.title}</span>
                  <Icon className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                </div>
                <div className="font-mono-num mt-2 text-lg font-extrabold text-slate-900 dark:text-white">{card.actual_headline}</div>
                <div className="font-mono-num mt-0.5 text-xs font-bold text-amber-700 dark:text-amber-300">{card.budget_headline}</div>
                <p className="mt-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">{card.breakdown}</p>
              </div>
              <div className="mt-3 border-t border-emerald-100 pt-2 dark:border-white/[0.08]">
                <SourcePills ids={card.source_ids} compact />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="civic-card rounded-2xl p-4 sm:p-5 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-editorial text-lg font-bold text-slate-900 dark:text-white">
                Executive Travel, Catering, Vehicles &amp; Government Lodges (2024–2026)
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                Audited BPR actuals and approved allocations across local/foreign trips, catering, vehicles &amp; Abuja/state lodges.
              </p>
            </div>
            <SourcePills ids={['SRC-22', 'SRC-05']} compact />
          </div>
          <div className="mt-3"><EChartBox option={travelAndOverheadOption} height={300} /></div>
        </div>

        <div className="civic-card rounded-2xl p-4 sm:p-5 lg:col-span-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-editorial text-lg font-bold text-slate-900 dark:text-white">
                Execution Speed: Overheads vs. Capital
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                H.E. official travel executed at 97.5%–97.6% while FY25 capital hit 64.1% and 9M26 capital stood at 34.6%.
              </p>
            </div>
            <SourcePills ids={['SRC-04', 'SRC-22', 'SRC-24']} compact />
          </div>
          <div className="mt-3"><EChartBox option={executionVelocityOption} height={300} /></div>
        </div>
      </div>

      {/* Interactive Budgetary Opportunity-Cost Converter */}
      <div className="civic-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-[#008751] dark:text-emerald-400" />
              <h3 className="font-editorial text-lg font-bold text-slate-900 dark:text-white">
                Factual Opportunity-Cost Converter (Tap Any Line Item)
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              See the exact arithmetic equivalent of verified travel/overhead figures in Katsina&apos;s own disclosed public-service unit costs.
            </p>
          </div>
          <SourcePills ids={activePreset.source_ids} compact />
        </div>

        <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-1">
          {COMPARE_PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => { haptics.tap(); setSelectedPresetId(p.id); }}
              className={`touch-press shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                selectedPresetId === p.id
                  ? 'bg-[#008751] text-white shadow-xs'
                  : 'border border-emerald-200 bg-emerald-50 text-slate-700 dark:border-white/[0.1] dark:bg-[#161922] dark:text-slate-300'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
          {exec.opportunity_cost_benchmarks.map((b) => {
            const qty = activePreset.bn / b.unit_bn;
            return (
              <div key={b.unit_name} className="rounded-xl border border-emerald-100 bg-[#f7fbf8] p-3.5 dark:border-white/[0.08] dark:bg-[#161922]">
                <div className="font-mono-num text-2xl font-extrabold text-[#006b3f] dark:text-emerald-300">
                  {qty >= 10 ? Math.round(qty).toLocaleString() : qty.toFixed(1)}×
                </div>
                <div className="mt-1 text-xs font-semibold text-slate-800 dark:text-slate-100">{b.unit_name}</div>
                <div className="mt-2"><SourcePills ids={[b.source_id]} compact /></div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Audited Line-Item Table */}
      <div className="civic-card overflow-hidden rounded-2xl">
        <div className="border-b border-emerald-100 px-5 py-4 dark:border-white/[0.08]">
          <h3 className="font-editorial text-lg font-bold text-slate-900 dark:text-white">
            Complete Audited Travel, Catering, Vehicles &amp; Overheads Ledger (2024–2026)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-emerald-50 text-[10.5px] uppercase tracking-wider text-emerald-950 dark:bg-[#161922] dark:text-emerald-300">
              <tr>
                <th className="px-4 py-3">Period</th>
                <th className="px-3 py-3">Category</th>
                <th className="px-3 py-3">Audited Line Item</th>
                <th className="px-3 py-3 text-right">Budgeted</th>
                <th className="px-3 py-3 text-right">Actual Spent</th>
                <th className="px-3 py-3">Notes &amp; Sources</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-100 text-slate-800 dark:divide-white/[0.07] dark:text-slate-100">
              {exec.line_items.map((item) => (
                <tr key={item.id} className="hover:bg-emerald-50/50 dark:hover:bg-white/[0.05]">
                  <td className="font-mono-num px-4 py-3 text-slate-600 dark:text-slate-400">{item.period}</td>
                  <td className="px-3 py-3"><span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900 dark:bg-white/[0.07] dark:text-slate-300">{item.category}</span></td>
                  <td className="px-3 py-3 font-bold text-slate-900 dark:text-white">{item.line_item}</td>
                  <td className="font-mono-num px-3 py-3 text-right">{item.budget_bn !== null ? formatMoneyBn(item.budget_bn, currencyMode, fxRate) : '—'}</td>
                  <td className="font-mono-num px-3 py-3 text-right font-bold text-amber-700 dark:text-amber-300">{item.actual_bn !== null ? formatMoneyBn(item.actual_bn, currencyMode, fxRate) : 'Pending'}</td>
                  <td className="px-3 py-3">
                    <div className="text-[11px] text-slate-600 dark:text-slate-400">{item.note}</div>
                    <div className="mt-1.5"><SourcePills ids={item.source_ids} compact /></div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
