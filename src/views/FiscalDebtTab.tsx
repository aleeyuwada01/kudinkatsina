import React, { useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import { AlertCircle, ArrowDownRight, ArrowUpRight, Calendar, Download, Scale } from 'lucide-react';
import { LEDGER_DATA } from '../data/ledgerData';
import { SITE_VISUALS } from '../data/projectVisuals';
import { EChartBox } from '../components/EChartBox';
import { SectionVisualBanner } from '../components/SectionVisualBanner';
import { SourcePills } from '../components/SourcePills';
import { useTheme } from '../components/ThemeContext';
import { getChartTokens } from '../utils/chartTheme';
import { type CurrencyMode, formatMoneyBn } from '../utils/format';
import { haptics } from '../utils/haptics';

interface FiscalDebtTabProps {
  currencyMode: CurrencyMode;
  fxRate: number;
}

export const FiscalDebtTab: React.FC<FiscalDebtTabProps> = ({ currencyMode, fxRate }) => {
  const { isDark } = useTheme();
  const t = getChartTokens(isDark);
  const [faacYear, setFaacYear] = useState<'all' | '2024' | '2025' | '2026'>('2025');

  const conv = (bn: number) =>
    currencyMode === 'USD_M'
      ? Number(((bn * 1000) / fxRate).toFixed(1))
      : currencyMode === 'NGN_M'
        ? Math.round(bn * 1000)
        : Number(bn.toFixed(2));
  const unit = currencyMode === 'USD_M' ? '$M' : currencyMode === 'NGN_M' ? '₦M' : '₦B';

  // Exact 31-month State FAAC vs 34-LGA FAAC Comparison
  const filteredMonthlyState = useMemo(() => {
    if (faacYear === 'all') return LEDGER_DATA.state_monthly_faac;
    return LEDGER_DATA.state_monthly_faac.filter((m) => String(m.year) === faacYear);
  }, [faacYear]);

  const filteredMonthlyLga = useMemo(() => {
    if (faacYear === 'all') return LEDGER_DATA.lga_monthly_series;
    return LEDGER_DATA.lga_monthly_series.filter((m) => String(m.year) === faacYear);
  }, [faacYear]);

  const monthlyFederalFaacOption = useMemo<EChartsOption>(() => {
    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: t.tooltipBg,
        borderColor: t.tooltipBorder,
        textStyle: { color: t.tooltipText, fontSize: 12 },
      },
      legend: { top: 0, textStyle: { color: t.muted, fontSize: 11 } },
      grid: { left: 52, right: 18, top: 38, bottom: 44 },
      xAxis: {
        type: 'category',
        data: filteredMonthlyState.map((m) => m.label),
        axisLine: { lineStyle: { color: t.axisLine } },
        axisLabel: { color: t.text, fontSize: 10, rotate: faacYear === 'all' ? 45 : 0 },
      },
      yAxis: {
        type: 'value',
        name: unit,
        nameTextStyle: { color: t.muted },
        splitLine: { lineStyle: { color: t.gridLine } },
        axisLabel: { color: t.muted },
      },
      series: [
        {
          name: 'Katsina State Govt FAAC (Net)',
          type: 'bar',
          barMaxWidth: 20,
          itemStyle: { color: t.naijaGreen, borderRadius: [4, 4, 0, 0] },
          data: filteredMonthlyState.map((m) => conv(m.net_bn)),
        },
        {
          name: '34 Local Govts FAAC Combined',
          type: 'bar',
          barMaxWidth: 20,
          itemStyle: { color: t.sky, borderRadius: [4, 4, 0, 0] },
          data: filteredMonthlyLga.map((m) => conv(m.net_bn)),
        },
        {
          name: 'Combined Monthly Abuja Inflow',
          type: 'line',
          smooth: true,
          symbolSize: 6,
          itemStyle: { color: t.amber },
          lineStyle: { width: 2.5, color: t.amber },
          data: filteredMonthlyState.map((m, idx) =>
            conv(m.net_bn + (filteredMonthlyLga[idx]?.net_bn ?? 0))
          ),
        },
      ],
    };
  }, [filteredMonthlyState, filteredMonthlyLga, faacYear, currencyMode, fxRate, isDark]);

  const sectorOption = useMemo<EChartsOption>(() => {
    const sectors = LEDGER_DATA.sector_allocations.slice(0, 6);
    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: t.tooltipBg, borderColor: t.tooltipBorder, textStyle: { color: t.tooltipText, fontSize: 12 } },
      legend: { top: 0, textStyle: { color: t.muted, fontSize: 11 } },
      grid: { left: 52, right: 16, top: 38, bottom: 52 },
      xAxis: {
        type: 'category',
        data: sectors.map((s) => s.sector.replace(' & ', '\n& ')),
        axisLine: { lineStyle: { color: t.axisLine } },
        axisLabel: { color: t.text, fontSize: 10, interval: 0 },
      },
      yAxis: { type: 'value', name: unit, nameTextStyle: { color: t.muted }, splitLine: { lineStyle: { color: t.gridLine } }, axisLabel: { color: t.muted } },
      series: [
        { name: '2024 Approved', type: 'bar', itemStyle: { color: '#64748b', borderRadius: [3, 3, 0, 0] }, data: sectors.map((s) => conv(s.y2024)) },
        { name: '2025 Approved', type: 'bar', itemStyle: { color: t.sky, borderRadius: [3, 3, 0, 0] }, data: sectors.map((s) => conv(s.y2025)) },
        { name: '2026 Approved', type: 'bar', itemStyle: { color: t.naijaGreen, borderRadius: [3, 3, 0, 0] }, data: sectors.map((s) => conv(s.y2026)) },
      ],
    };
  }, [currencyMode, fxRate, isDark]);

  const priorityComparisonOption = useMemo<EChartsOption>(() => {
    const items = [
      { name: '9M 2026 Debt Servicing', value: conv(24.24), color: t.rose },
      { name: 'FY 2025 Debt Servicing', value: conv(19.61), color: '#fb7185' },
      { name: 'FY 2024 Debt Servicing', value: conv(18.16), color: '#f43f5e' },
      { name: 'FY26 OHCS Vehicles (Rev.)', value: conv(9.30), color: t.amber },
      { name: '33-Mo H.E. Travel Actual', value: conv(6.86), color: '#d97706' },
      { name: '33-Mo Catering & Meals', value: conv(6.66), color: '#eab308' },
      { name: '10M 2025 SUBEB (Actual)', value: conv(6.20), color: t.sky },
      { name: '10M 2025 Primary Health', value: conv(4.60), color: t.naijaGreen },
      { name: '33-Mo RUWASSA Water Cap', value: conv(1.52), color: '#0ea5e9' },
    ];

    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: t.tooltipBg, borderColor: t.tooltipBorder, textStyle: { color: t.tooltipText, fontSize: 12 } },
      grid: { left: 8, right: 56, top: 12, bottom: 24, containLabel: true },
      xAxis: { type: 'value', name: unit, nameTextStyle: { color: t.muted }, splitLine: { lineStyle: { color: t.gridLine } }, axisLabel: { color: t.muted } },
      yAxis: { type: 'category', inverse: true, data: items.map((i) => i.name), axisLine: { lineStyle: { color: t.axisLine } }, axisLabel: { color: t.text, fontSize: 10.5 } },
      series: [
        {
          type: 'bar',
          barMaxWidth: 18,
          data: items.map((i) => ({ value: i.value, itemStyle: { color: i.color, borderRadius: [0, 4, 4, 0] } })),
          label: { show: true, position: 'right', color: t.text, fontSize: 10.5, fontFamily: 'IBM Plex Mono', formatter: `{c} ${unit}` },
        },
      ],
    };
  }, [currencyMode, fxRate, isDark]);

  return (
    <div className="animate-tab-in space-y-6">
      <SectionVisualBanner
        image={SITE_VISUALS.grassroots}
        alt="Illustrative Katsina ward civic square and modern community market stalls"
        eyebrow="Annual Budgets, Monthly FAAC & Debt Service"
        title="FY 2023 – FY 2026 Budgets & Monthly Abuja FAAC"
        subtitle="Compare approved Capital vs. Recurrent targets against actual budget execution, 31-month FAAC disbursements, and 2025–2026 debt servicing."
        icon={<Scale className="h-3.5 w-3.5" />}
        metricLabel="State + LGA Inflows"
        metricValue={formatMoneyBn(LEDGER_DATA.summary_kpis.combined_inflow_envelope_bn, currencyMode, fxRate)}
        sourceIds={['SRC-03', 'SRC-01', 'SRC-04']}
        accentColor="sky"
      />

      {/* SECTION 1: EACH YEAR'S BUDGET (2023, 2024, 2025, 2026) VISUAL CARDS */}
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-editorial text-xl font-bold text-slate-900 dark:text-white">
              Each Year&apos;s Katsina State Budget (FY 2023 → FY 2026)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Compare every approved budget&apos;s Capital vs. Recurrent split against actual revenue and execution performance.
            </p>
          </div>
          <SourcePills ids={['SRC-03', 'SRC-01', 'SRC-04']} compact />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {LEDGER_DATA.fiscal_years.map((fy) => {
            const capPctPlan = Math.round((fy.approved_capital / fy.revised_budget) * 100);
            const recPctPlan = 100 - capPctPlan;
            return (
              <div key={fy.year} className="civic-card flex flex-col justify-between rounded-2xl p-4">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono-num rounded-lg bg-[#008751] px-2.5 py-0.5 text-xs font-bold text-white">
                      {fy.year}
                    </span>
                    <span className="font-mono-num text-[11px] font-bold text-[#006b3f] dark:text-emerald-300">
                      Cap Exec: {fy.capital_execution_pct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="mt-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
                    {fy.budget_theme}
                  </div>
                  <div className="font-mono-num mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
                    {formatMoneyBn(fy.revised_budget, currencyMode, fxRate)}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Initial: {formatMoneyBn(fy.approved_budget, currencyMode, fxRate)}
                  </div>

                  {/* Capital vs Recurrent visual bar */}
                  <div className="mt-3">
                    <div className="mb-1 flex justify-between text-[10px] font-semibold">
                      <span className="text-[#008751] dark:text-emerald-300">Capital {capPctPlan}%</span>
                      <span className="text-slate-500 dark:text-slate-400">Recurrent {recPctPlan}%</span>
                    </div>
                    <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#161922]">
                      <div style={{ width: `${capPctPlan}%` }} className="bg-[#008751] dark:bg-emerald-500" />
                      <div style={{ width: `${recPctPlan}%` }} className="bg-slate-400 dark:bg-slate-600" />
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-[#f5faf7] p-2.5 text-[11px] dark:bg-[#161922]">
                    <div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Actual Rev</div>
                      <div className="font-mono-num font-bold text-slate-900 dark:text-white">
                        {formatMoneyBn(fy.total_state_revenue_actual, currencyMode, fxRate)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Actual Capital</div>
                      <div className="font-mono-num font-bold text-[#006b3f] dark:text-emerald-300">
                        {formatMoneyBn(fy.actual_capital_exp, currencyMode, fxRate)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">State IGR</div>
                      <div className="font-mono-num font-bold text-teal-700 dark:text-cyan-300">
                        {formatMoneyBn(fy.state_igr_actual, currencyMode, fxRate)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">34-LGA FAAC</div>
                      <div className="font-mono-num font-bold text-sky-700 dark:text-sky-300">
                        {formatMoneyBn(fy.lga_faac_inflow, currencyMode, fxRate)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-3 border-t border-emerald-100 pt-2.5 dark:border-white/[0.08]">
                  <SourcePills ids={fy.source_ids.slice(0, 3)} compact />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 2: MONTHLY FEDERAL GOVERNMENT ALLOCATIONS (FAAC) — STATE + 34 LGAs */}
      <div className="civic-card rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-[#008751] dark:text-emerald-400" />
              <h2 className="font-editorial text-xl font-bold text-slate-900 dark:text-white">
                Monthly Federal Government Allocations (FAAC): State Govt vs. 34 LGAs (Jan 2024 – Jul 2026)
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              State FAAC: <strong>₦341.55B</strong> BPR-calibrated gross (2024; Q4 exact ₦96.43B), <strong>₦203.25B</strong> OAGF Net (2025), <strong>₦135.78B</strong> Net (Jan–Jul 2026) alongside 34-LGA monthly totals (<strong>₦136.69B</strong> Net 2024; <strong>₦208.60B</strong> 2025; <strong>₦141.96B</strong> 7M 2026).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-emerald-200 bg-emerald-50 p-1 text-xs dark:border-white/[0.1] dark:bg-[#161922]">
              {(
                [
                  ['2024', '2024'],
                  ['2025', '2025'],
                  ['2026', '2026 YTD'],
                  ['all', 'All 31m'],
                ] as const
              ).map(([yr, lbl]) => (
                <button
                  key={yr}
                  onClick={() => {
                    haptics.tap();
                    setFaacYear(yr);
                  }}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                    faacYear === yr
                      ? 'bg-[#008751] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <a
              href="/data/state_monthly_faac_2024_2026.csv"
              download
              onClick={() => haptics.success()}
              className="touch-press inline-flex items-center gap-1 rounded-xl bg-[#008751] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#006b3f]"
            >
              <Download className="h-3.5 w-3.5" /> Monthly FAAC CSV
            </a>
            <SourcePills ids={['SRC-25', 'SRC-21', 'SRC-07']} compact />
          </div>
        </div>

        <EChartBox option={monthlyFederalFaacOption} height={330} />

        {/* Exact Monthly Federal FAAC Table (Responsive horizontal scroll + crisp numbers) */}
        <div className="mt-4 overflow-x-auto rounded-xl border border-emerald-100 dark:border-white/[0.08]">
          <table className="w-full text-left text-xs">
            <thead className="bg-emerald-50 text-[10.5px] uppercase tracking-wider text-emerald-950 dark:bg-[#161922] dark:text-emerald-300">
              <tr>
                <th className="px-3.5 py-2.5">Month</th>
                <th className="px-3 py-2.5 text-right">State Statutory</th>
                <th className="px-3 py-2.5 text-right">State VAT</th>
                <th className="px-3 py-2.5 text-right">State Gross</th>
                <th className="px-3 py-2.5 text-right">Deductions</th>
                <th className="px-3 py-2.5 text-right">State Net FAAC</th>
                <th className="px-3 py-2.5 text-right">34 LGAs FAAC</th>
                <th className="px-3 py-2.5 text-right">Combined Abuja</th>
                <th className="px-3 py-2.5">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-100 text-slate-800 dark:divide-white/[0.07] dark:text-slate-100">
              {filteredMonthlyState.map((m, idx) => {
                const lgaM = filteredMonthlyLga[idx];
                const combined = m.net_bn + (lgaM?.net_bn ?? 0);
                return (
                  <tr key={m.month} className="hover:bg-emerald-50/60 dark:hover:bg-white/[0.05]">
                    <td className="font-mono-num px-3.5 py-2 font-bold text-slate-900 dark:text-white">{m.label}</td>
                    <td className="font-mono-num px-3 py-2 text-right">{m.statutory_bn !== null ? formatMoneyBn(m.statutory_bn, currencyMode, fxRate) : '—'}</td>
                    <td className="font-mono-num px-3 py-2 text-right text-teal-700 dark:text-cyan-300">{m.vat_bn !== null ? formatMoneyBn(m.vat_bn, currencyMode, fxRate) : '—'}</td>
                    <td className="font-mono-num px-3 py-2 text-right">{m.gross_bn !== null ? formatMoneyBn(m.gross_bn, currencyMode, fxRate) : '—'}</td>
                    <td className="font-mono-num px-3 py-2 text-right text-rose-600 dark:text-rose-400">{m.deductions_bn !== null ? `-${formatMoneyBn(m.deductions_bn, currencyMode, fxRate)}` : '—'}</td>
                    <td className="font-mono-num px-3 py-2 text-right font-bold text-[#006b3f] dark:text-emerald-300">{formatMoneyBn(m.net_bn, currencyMode, fxRate)}</td>
                    <td className="font-mono-num px-3 py-2 text-right font-semibold text-sky-700 dark:text-sky-300">{lgaM ? formatMoneyBn(lgaM.net_bn, currencyMode, fxRate) : '—'}</td>
                    <td className="font-mono-num px-3 py-2 text-right font-bold text-slate-900 dark:text-white">{formatMoneyBn(combined, currencyMode, fxRate)}</td>
                    <td className="px-3 py-2">
                      <SourcePills ids={[m.source_id, ...(lgaM ? [lgaM.source_id] : [])]} compact />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* SECTION 3: SECTOR ALLOCATIONS & DEBT SCRUTINY */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="civic-card rounded-2xl p-5 lg:col-span-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-editorial text-lg font-bold text-slate-900 dark:text-white">
                Top 6 Priority Sectors: Approved Budgets (2024 → 2026)
              </h3>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                Education leads at ₦156.3B in 2026, followed by Works (₦117.1B) and Agriculture (₦78.6B).
              </p>
            </div>
            <SourcePills ids={['SRC-03', 'SRC-04']} compact />
          </div>
          <div className="mt-3">
            <EChartBox option={sectorOption} height={310} />
          </div>
        </div>

        <div className="civic-card rounded-2xl p-5 lg:col-span-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-editorial text-lg font-bold text-slate-900 dark:text-white">
                BPR Priority Check: Debt &amp; Overheads vs. Social Actuals
              </h3>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                Audited directly from Katsina BPRs by SolaceBase &amp; WikkiTimes.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <SourcePills ids={['SRC-04', 'SRC-05', 'SRC-22']} compact />
              <Scale className="h-4 w-4 text-rose-600 dark:text-rose-400" />
            </div>
          </div>
          <div className="mt-3">
            <EChartBox option={priorityComparisonOption} height={310} />
          </div>
        </div>
      </div>

      {/* Debt Dynamics Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="civic-card rounded-2xl border-emerald-200 p-4 dark:border-white/[0.1]">
          <div className="flex items-center justify-between text-xs font-bold text-[#008751] dark:text-emerald-300">
            <span>Domestic Debt Cut (~77%)</span>
            <ArrowDownRight className="h-4 w-4" />
          </div>
          <div className="font-mono-num mt-1.5 text-xl font-extrabold text-slate-900 dark:text-white">
            {formatMoneyBn(62, currencyMode, fxRate)} → {formatMoneyBn(14.11, currencyMode, fxRate)}
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Legacy domestic facilities &amp; Sukuk bonds paid down through end-2025.
          </p>
          <div className="mt-2.5"><SourcePills ids={['SRC-08']} compact /></div>
        </div>

        <div className="civic-card rounded-2xl border-rose-200 p-4 dark:border-rose-800/50">
          <div className="flex items-center justify-between text-xs font-bold text-rose-700 dark:text-rose-300">
            <span>9M 2026 Debt Service = 55.3% of IGR</span>
            <ArrowUpRight className="h-4 w-4" />
          </div>
          <div className="font-mono-num mt-1.5 text-xl font-extrabold text-slate-900 dark:text-white">
            {formatMoneyBn(24.24, currencyMode, fxRate)}
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            FX devaluation lifted combined debt stock to ~₦156.3B (2024 DSA-DMS) and servicing absorbed over half of ₦43.82B 9M 2026 IGR.
          </p>
          <div className="mt-2.5"><SourcePills ids={['SRC-04', 'SRC-08']} compact /></div>
        </div>

        <div className="civic-card rounded-2xl border-amber-200 p-4 dark:border-amber-800/50">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            Two-Year Closing→Opening Carryover Variance (?)
          </div>
          <div className="font-mono-num mt-1.5 text-xl font-extrabold text-amber-700 dark:text-amber-300">
            {formatMoneyBn(143.97, currencyMode, fxRate)} variance
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            FY24 closing (₦123.85B) vs. FY25 opening (₦39.11B) = <strong>₦84.74B</strong>; FY25 closing (₦84.87B) vs. FY26 opening (₦25.64B) = <strong>₦59.22B</strong>. Requires audited cashflow notes.
          </p>
          <div className="mt-2.5"><SourcePills ids={['SRC-24', 'SRC-27', 'SRC-03']} compact /></div>
        </div>
      </div>
    </div>
  );
};
