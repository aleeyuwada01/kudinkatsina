import React, { useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import { Calculator, Info, RotateCcw, Route, Sliders } from 'lucide-react';
import { LEDGER_DATA } from '../data/ledgerData';
import { SITE_VISUALS } from '../data/projectVisuals';
import { EChartBox } from '../components/EChartBox';
import { SectionVisualBanner } from '../components/SectionVisualBanner';
import { SourcePills } from '../components/SourcePills';
import { useTheme } from '../components/ThemeContext';
import { getChartTokens } from '../utils/chartTheme';
import { type CurrencyMode, formatMoneyBn } from '../utils/format';
import { haptics } from '../utils/haptics';

interface BenchmarkTabProps {
  currencyMode: CurrencyMode;
  fxRate: number;
}

export const BenchmarkTab: React.FC<BenchmarkTabProps> = ({ currencyMode, fxRate }) => {
  const { isDark } = useTheme();
  const t = getChartTokens(isDark);
  const defaults = LEDGER_DATA.cost_benchmarks.high_cost_simulator_defaults;
  const [values, setValues] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    defaults.forEach((d) => {
      init[d.id] = d.unit_cost_bn;
    });
    return init;
  });

  const [roadRefLine, setRoadRefLine] = useState(1.15);

  const applyPreset = (mode: 'mid' | 'high' | 'max') => {
    haptics.success();
    const next: Record<string, number> = {};
    defaults.forEach((d) => {
      if (mode === 'mid') next[d.id] = d.unit_cost_bn;
      else if (mode === 'high') next[d.id] = Number(((d.unit_cost_bn + d.max_bn) / 2).toFixed(2));
      else next[d.id] = d.max_bn;
    });
    setValues(next);
  };

  const roadProjects = useMemo(
    () =>
      LEDGER_DATA.projects
        .filter((p) => p.unit === 'km' && p.implied_unit_cost_bn !== null)
        .sort((a, b) => (b.implied_unit_cost_bn ?? 0) - (a.implied_unit_cost_bn ?? 0)),
    []
  );

  const roadChartOption = useMemo<EChartsOption>(() => {
    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: t.tooltipBg,
        borderColor: t.tooltipBorder,
        textStyle: { color: t.tooltipText, fontSize: 12 },
      },
      grid: { left: 8, right: 44, top: 34, bottom: 26, containLabel: true },
      xAxis: { type: 'value', max: 2.8, splitNumber: 4, splitLine: { lineStyle: { color: t.gridLine } }, axisLabel: { color: t.muted, fontSize: 10, formatter: '₦{value}B' } },
      yAxis: {
        type: 'category',
        inverse: true,
        data: roadProjects.map((r) =>
          r.name
            .replace(' Road', '')
            .replace(' Dual Carriageway', '')
            .replace(/\s*\([^)]*\)/g, '')
        ),
        axisLine: { lineStyle: { color: t.axisLine } },
        axisLabel: { color: t.text, fontSize: 10, width: 130, overflow: 'truncate', ellipsis: '…' },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 20,
          data: roadProjects.map((r) => ({
            value: r.implied_unit_cost_bn,
            itemStyle: {
              color: (r.implied_unit_cost_bn ?? 0) > 1.75 ? t.amber : (r.implied_unit_cost_bn ?? 0) > 1.15 ? t.sky : t.naijaGreen,
              borderRadius: [0, 4, 4, 0],
            },
          })),
          label: { show: true, position: 'right', color: t.text, fontFamily: 'IBM Plex Mono', fontSize: 10.5, formatter: '₦{c}B' },
          markLine: {
            symbol: 'none',
            lineStyle: { type: 'dashed', width: 2 },
            data: [
              { xAxis: 0.5, lineStyle: { color: t.naijaGreen }, label: { formatter: 'Std ₦0.5B', color: t.naijaGreen, fontSize: 9.5, position: 'start', rotate: 0, distance: 4 } },
              { xAxis: roadRefLine, lineStyle: { color: t.rose }, label: { formatter: `Ref ₦${roadRefLine.toFixed(2)}B`, color: t.rose, fontSize: 9.5, position: 'start', rotate: 0, distance: 15 } },
            ],
          },
        },
      ],
    };
  }, [roadProjects, roadRefLine, isDark]);

  const simTotals = useMemo(() => {
    const modeledTotalBn = defaults.reduce((sum, d) => {
      const val = values[d.id] ?? d.unit_cost_bn;
      return sum + (d.id === 'sim_model_schools' ? val * d.quantity : val);
    }, 0);
    const stateCap2024_2026q3 = LEDGER_DATA.summary_kpis.state_capital_actual_2024_2026q3_bn;
    const stateCap2023_2026q3 = LEDGER_DATA.summary_kpis.state_capital_actual_2023_2026q3_bn;
    return {
      modeledTotalBn: Number(modeledTotalBn.toFixed(2)),
      stateCap2024_2026q3,
      stateCap2023_2026q3,
      unitemizedGap24_26: Number((stateCap2024_2026q3 - modeledTotalBn).toFixed(2)),
    };
  }, [defaults, values]);

  const gapChartOption = useMemo<EChartsOption>(() => {
    const conv = (bn: number) =>
      currencyMode === 'USD_M' ? Number(((bn * 1000) / fxRate).toFixed(1)) : currencyMode === 'NGN_M' ? Math.round(bn * 1000) : Number(bn.toFixed(2));
    const unit = currencyMode === 'USD_M' ? '$M' : currencyMode === 'NGN_M' ? '₦M' : '₦B';

    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: t.tooltipBg, borderColor: t.tooltipBorder, textStyle: { color: t.tooltipText, fontSize: 12 } },
      grid: { left: 54, right: 16, top: 26, bottom: 44 },
      xAxis: {
        type: 'category',
        data: ['Modeled\nHigh-Cost', 'Unitemized\nGap (?)', 'State Cap\nFY24–9M26', 'State Cap\nFY23–9M26'],
        axisLine: { lineStyle: { color: t.axisLine } },
        axisLabel: { color: t.text, fontSize: 10.5, interval: 0 },
      },
      yAxis: { type: 'value', name: unit, nameTextStyle: { color: t.muted }, splitLine: { lineStyle: { color: t.gridLine } }, axisLabel: { color: t.muted } },
      series: [
        {
          type: 'bar',
          barMaxWidth: 48,
          data: [
            { value: conv(simTotals.modeledTotalBn), itemStyle: { color: t.naijaGreen, borderRadius: [5, 5, 0, 0] } },
            { value: conv(Math.max(0, simTotals.unitemizedGap24_26)), itemStyle: { color: t.amber, borderRadius: [5, 5, 0, 0] } },
            { value: conv(simTotals.stateCap2024_2026q3), itemStyle: { color: t.sky, borderRadius: [5, 5, 0, 0] } },
            { value: conv(simTotals.stateCap2023_2026q3), itemStyle: { color: t.violet, borderRadius: [5, 5, 0, 0] } },
          ],
          label: { show: true, position: 'top', color: t.text, fontFamily: 'IBM Plex Mono', fontSize: 10.5, formatter: `{c}` },
        },
      ],
    };
  }, [simTotals, currencyMode, fxRate, isDark]);

  return (
    <div className="animate-tab-in space-y-6">
      <SectionVisualBanner
        image={SITE_VISUALS.roads}
        alt="Illustrative Northern Nigerian asphalt dual carriageway with lined drainage and solar street lights"
        eyebrow="Unit-Cost Comparator & High-Cost Stress Test"
        title="Road ₦/km & Capital Envelope Simulator"
        subtitle={`Compare all ${roadProjects.length} disclosed Katsina road contracts (₦0.53B/km to ₦2.43B/km) against Nigerian market benchmarks and stress-test the capital disclosure gap.`}
        icon={<Route className="h-3.5 w-3.5" />}
        metricLabel="Disclosed Road Range"
        metricValue="₦0.53B – ₦2.43B/km"
        sourceIds={['SRC-12', 'SRC-16', 'SRC-28']}
        accentColor="amber"
      />

      <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-950 dark:border-amber-800/50 dark:bg-amber-950/25 dark:text-amber-100">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-300">
            <Info className="h-4 w-4 shrink-0" />
            Analytical Reference Model — Disclosed Facts vs. Adjustable High-Cost Assumptions
          </div>
          <SourcePills ids={['SRC-03', 'SRC-12', 'SRC-16', 'SRC-02']} compact />
        </div>
        <p className="mt-1">
          Compares verified Katsina contracts and State Capital Cash Actuals (<strong>₦892.49B</strong> in FY24–9M 26; <strong>₦913.28B</strong> post-inauguration H2 23–9M 26) against user-adjustable upper-bound assumptions. Note that multi-year contract award totals are not interchangeable with annual BPR cash disbursements; residual differences denote an <strong>Unitemized Procurement Disclosure Gap</strong> requiring OCDS e-Procurement publication (BudgIT score: 5/11).
        </p>
      </div>

      {/* Part A: Road Cost-per-km */}
      <div className="civic-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-editorial text-xl font-bold text-slate-900 dark:text-white">
              Part A: Road Construction Cost-per-Kilometer Comparator
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              All {roadProjects.length} disclosed Katsina road contracts with verified lengths (₦0.53B–₦2.43B/km) vs. Nigerian state asphalt (₦0.50B/km) and adjustable dual-carriageway reference.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SourcePills ids={['SRC-12', 'SRC-16']} compact />
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs dark:border-white/[0.1] dark:bg-[#161922]">
              <span className="text-slate-600 dark:text-slate-300">Ref:</span>
              <input id="benchmark-road-ref" name="roadRefLine" aria-label="Road cost reference benchmark per km" type="range" min={0.5} max={2.2} step={0.05} value={roadRefLine} onChange={(e) => { haptics.tick(); setRoadRefLine(Number(e.target.value)); }} className="w-24 accent-[#008751]" />
              <span className="font-mono-num font-bold text-rose-700 dark:text-rose-300">₦{roadRefLine.toFixed(2)}B</span>
            </div>
          </div>
        </div>
        <div className="mt-3"><EChartBox option={roadChartOption} height={300} /></div>
      </div>

      {/* Part B: Full State Capital "Even at High Cost" Simulator */}
      <div className="civic-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Calculator className="h-5 w-5 text-[#008751] dark:text-emerald-400" />
              <h2 className="font-editorial text-xl font-bold text-slate-900 dark:text-white">
                Part B: &ldquo;Even at High Cost&rdquo; Full Capital Envelope Simulator
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              Drag any slider to stress-test what ALL named roads, waterworks, security, tractors, schools, PHCs, CDP &amp; solar cost even at high unit prices.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs">
            <button onClick={() => applyPreset('mid')} className="touch-press inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-950 dark:border-white/[0.1] dark:bg-[#161922] dark:text-slate-300">
              <RotateCcw className="h-3.5 w-3.5" /> Baseline
            </button>
            <button onClick={() => applyPreset('high')} className="touch-press rounded-xl bg-amber-500 px-3 py-1.5 font-bold text-white shadow-xs hover:bg-amber-600">
              High-Cost Stress
            </button>
            <button onClick={() => applyPreset('max')} className="touch-press rounded-xl bg-rose-600 px-3 py-1.5 font-bold text-white shadow-xs hover:bg-rose-700">
              Max Bound
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            {defaults.map((item) => {
              const val = values[item.id] ?? item.unit_cost_bn;
              const lineTotal = item.id === 'sim_model_schools' ? val * item.quantity : val;
              return (
                <div key={item.id} className="rounded-xl border border-emerald-100 bg-[#f7fbf8] p-3 text-xs dark:border-white/[0.08] dark:bg-[#161922]">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-900 dark:bg-white/[0.07] dark:text-slate-300">{item.category}</span>
                        <SourcePills ids={[item.source_id]} compact />
                      </div>
                      <div className="mt-1 font-semibold text-slate-800 dark:text-slate-100">{item.label}</div>
                    </div>
                    <div className="font-mono-num shrink-0 text-right text-sm font-extrabold text-[#006b3f] dark:text-emerald-300">
                      {formatMoneyBn(lineTotal, currencyMode, fxRate)}
                    </div>
                  </div>
                  <div className="mt-2 flex items-center gap-2.5">
                    <Sliders className="h-3.5 w-3.5 text-slate-400" />
                    <input
                      id={`sim-range-${item.id}`}
                      name={`sim_${item.id}`}
                      aria-label={item.label}
                      type="range"
                      min={item.min_bn}
                      max={item.max_bn}
                      step={0.5}
                      value={val}
                      onChange={(e) => {
                        haptics.tick();
                        setValues((prev) => ({ ...prev, [item.id]: Number(e.target.value) }));
                      }}
                      className="w-full accent-[#008751]"
                    />
                    <span className="font-mono-num w-18 text-right text-[10px] text-slate-500">₦{item.min_bn}–{item.max_bn}B</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col justify-between gap-4 lg:col-span-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-white/[0.1] dark:bg-[#161922]">
                <div className="text-[11px] font-bold text-[#006b3f] dark:text-emerald-300">Modeled Total</div>
                <div className="font-mono-num mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
                  {formatMoneyBn(simTotals.modeledTotalBn, currencyMode, fxRate)}
                </div>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-800/60 dark:bg-amber-950/30">
                <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300">Unitemized Gap (?)</div>
                <div className="font-mono-num mt-1 text-2xl font-extrabold text-amber-700 dark:text-amber-200">
                  {formatMoneyBn(Math.max(0, simTotals.unitemizedGap24_26), currencyMode, fxRate)}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-emerald-100 bg-white p-3 dark:border-white/[0.08] dark:bg-[#161922]">
              <EChartBox option={gapChartOption} height={300} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
