import React, { useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import { AlertTriangle, Calendar, Download, Globe2, Map as MapIcon, MapPin, ShieldAlert } from 'lucide-react';
import { LEDGER_DATA } from '../data/ledgerData';
import { useMyLga } from '../hooks/useMyLga';
import { KatsinaMapboxMap } from '../components/KatsinaMapboxMap';
import { KatsinaLgaMap } from '../components/KatsinaLgaMap';
import { EChartBox } from '../components/EChartBox';
import { SourcePills } from '../components/SourcePills';
import { useTheme } from '../components/ThemeContext';
import { getChartTokens } from '../utils/chartTheme';
import { type CurrencyMode, formatMoneyBn } from '../utils/format';
import { haptics } from '../utils/haptics';

type LgaItem = (typeof LEDGER_DATA.lgas)[number];

interface LgaExplorerTabProps {
  currencyMode: CurrencyMode;
  fxRate: number;
  onFilterProjectsByLga: (lgaName: string) => void;
}

export const LgaExplorerTab: React.FC<LgaExplorerTabProps> = ({
  currencyMode,
  fxRate,
  onFilterProjectsByLga,
}) => {
  const { isDark } = useTheme();
  const t = getChartTokens(isDark);

  const { lga: selectedLga, setMyLga } = useMyLga();
  const setSelectedLga = (item: LgaItem) => setMyLga(item.name);
  const [mapEngine, setMapEngine] = useState<'mapbox' | 'schematic'>('mapbox');
  const [colorMode, setColorMode] = useState<'faac' | 'security' | 'zone' | 'projects'>('faac');
  const [heatmapYear, setHeatmapYear] = useState<'all' | '2024' | '2025' | '2026'>('2025');
  const [zoneFilter, setZoneFilter] = useState('All');
  const [tierFilter, setTierFilter] = useState('All');
  const [tableYearFilter, setTableYearFilter] = useState<'2024' | '2025' | '2026'>('2025');

  const monthsFiltered = useMemo(() => {
    if (heatmapYear === 'all') return LEDGER_DATA.lga_monthly_series;
    return LEDGER_DATA.lga_monthly_series.filter((m) => String(m.year) === heatmapYear);
  }, [heatmapYear]);

  const sortedLgas = useMemo(
    () => [...LEDGER_DATA.lgas].sort((a, b) => b.cum_38m_net_bn - a.cum_38m_net_bn),
    []
  );

  const filteredLgas = useMemo(() => {
    return sortedLgas.filter((l) => {
      if (zoneFilter !== 'All' && l.zone !== zoneFilter) return false;
      if (tierFilter !== 'All' && l.security_tier !== tierFilter) return false;
      return true;
    });
  }, [sortedLgas, zoneFilter, tierFilter]);

  const heatmapOption = useMemo<EChartsOption>(() => {
    const xLabels = monthsFiltered.map((m) => m.label);
    const yLabels = sortedLgas.map((l) => l.name);
    const data: [number, number, number][] = [];
    let minVal = Infinity;
    let maxVal = 0;

    sortedLgas.forEach((lga, yIdx) => {
      monthsFiltered.forEach((m, xIdx) => {
        const valM = lga.monthly_inflows_m[m.month as keyof typeof lga.monthly_inflows_m] ?? 0;
        const displayVal = currencyMode === 'USD_M' ? Number((valM / fxRate).toFixed(2)) : Number(valM.toFixed(1));
        if (displayVal < minVal) minVal = displayVal;
        if (displayVal > maxVal) maxVal = displayVal;
        data.push([xIdx, yIdx, displayVal]);
      });
    });

    const unit = currencyMode === 'USD_M' ? '$M' : '₦M';

    return {
      backgroundColor: 'transparent',
      tooltip: {
        position: 'top',
        backgroundColor: t.tooltipBg,
        borderColor: t.tooltipBorder,
        textStyle: { color: t.tooltipText, fontSize: 12 },
        formatter: (params: unknown) => {
          const p = params as { value: [number, number, number] };
          const [xIdx, yIdx, val] = p.value;
          const m = monthsFiltered[xIdx];
          const lga = sortedLgas[yIdx];
          return `<div class="font-bold">${lga.name} LGA — ${m.label}</div>
            <div class="font-mono mt-1 text-sm" style="color:#008751">${val.toLocaleString()} ${unit}</div>
            <div style="font-size:11px;margin-top:4px">34-LGA Pool: ₦${m.net_bn.toFixed(2)}B (${m.pool_basis})</div>
            <div style="font-size:11px">Share: ${lga.rmfac_share_pct}% (${lga.share_basis})</div>`;
        },
      },
      grid: { left: 86, right: 14, top: 12, bottom: 56 },
      xAxis: {
        type: 'category',
        data: xLabels,
        axisLine: { lineStyle: { color: t.axisLine } },
        axisLabel: { color: t.text, fontSize: 10, rotate: heatmapYear === 'all' ? 45 : 0 },
      },
      yAxis: {
        type: 'category',
        data: yLabels,
        inverse: true,
        axisLine: { lineStyle: { color: t.axisLine } },
        axisLabel: { color: t.text, fontSize: 10 },
      },
      visualMap: {
        min: Math.floor(minVal),
        max: Math.ceil(maxVal),
        calculable: true,
        orient: 'horizontal',
        left: 'center',
        bottom: 0,
        itemHeight: 170,
        textStyle: { color: t.muted, fontSize: 10 },
        inRange: {
          color: isDark
            ? ['#12122e', '#3b3999', '#8676ff', '#00e5ff', '#10f5a8', '#ff477e']
            : ['#eef1fb', '#c7d2fe', '#8676ff', '#00b4d8', '#008751', '#ff477e'],
        },
      },
      series: [
        {
          name: 'LGA Monthly FAAC',
          type: 'heatmap',
          data,
          label: {
            show: heatmapYear !== 'all',
            fontSize: 8.5,
            fontFamily: 'IBM Plex Mono',
            color: isDark ? '#ffffff' : '#052e1b',
            formatter: (params: unknown) => {
              const p = params as { value: [number, number, number] };
              return currencyMode === 'USD_M' ? `${p.value[2].toFixed(1)}` : `${Math.round(p.value[2])}`;
            },
          },
          emphasis: {
            itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0, 135, 81, 0.5)', borderColor: '#008751', borderWidth: 1.5 },
          },
        },
      ],
    };
  }, [monthsFiltered, sortedLgas, currencyMode, fxRate, heatmapYear, isDark]);

  const selectedLgaMonthlyOption = useMemo<EChartsOption>(() => {
    const series = LEDGER_DATA.lga_monthly_series;
    const unit = currencyMode === 'USD_M' ? '$M' : '₦M';
    const values = series.map((m) => {
      const valM = selectedLga.monthly_inflows_m[m.month as keyof typeof selectedLga.monthly_inflows_m] ?? 0;
      return currencyMode === 'USD_M' ? Number((valM / fxRate).toFixed(2)) : Number(valM.toFixed(1));
    });

    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis', backgroundColor: t.tooltipBg, borderColor: t.tooltipBorder, textStyle: { color: t.tooltipText, fontSize: 12 } },
      grid: { left: 48, right: 14, top: 24, bottom: 42 },
      xAxis: { type: 'category', data: series.map((m) => m.label), axisLine: { lineStyle: { color: t.axisLine } }, axisLabel: { color: t.text, fontSize: 9.5, rotate: 45 } },
      yAxis: { type: 'value', name: unit, nameTextStyle: { color: t.muted, fontSize: 10 }, splitLine: { lineStyle: { color: t.gridLine } }, axisLabel: { color: t.muted, fontSize: 10 } },
      series: [
        {
          name: `${selectedLga.name} Monthly Inflow`,
          type: 'bar',
          barMaxWidth: 14,
          data: values.map((v, i) => ({
            value: v,
            itemStyle: {
              color: series[i].year === 2024 ? '#6366f1' : series[i].year === 2025 ? t.sky : t.naijaGreen,
              borderRadius: [3, 3, 0, 0],
            },
          })),
        },
        {
          name: 'Trend',
          type: 'line',
          smooth: true,
          symbol: 'none',
          lineStyle: { color: t.amber, width: 2 },
          data: values,
        },
      ],
    };
  }, [selectedLga, currencyMode, fxRate, isDark]);

  const tierBadge = (tier: string) => {
    if (tier === 'Frontline') return 'bg-rose-100 text-rose-800 ring-1 ring-rose-300 dark:bg-rose-500/20 dark:text-rose-300 dark:ring-rose-500/40';
    if (tier === 'Adjacent / Vulnerable') return 'bg-amber-100 text-amber-800 ring-1 ring-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/40';
    return 'bg-emerald-100 text-emerald-900 ring-1 ring-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30';
  };

  const selectedMonthsRows = useMemo(
    () => LEDGER_DATA.lga_monthly_series.filter((m) => String(m.year) === tableYearFilter),
    [tableYearFilter]
  );

  return (
    <div className="animate-tab-in space-y-6">
      {/* Live Katsina-Locked Mapbox/MapLibre GL Map + Selected LGA Inspector */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="civic-card rounded-2xl p-4 sm:p-5 lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-editorial text-lg font-bold text-slate-900 dark:text-white">
                Interactive Katsina State &amp; 34-LGA Explorer Map
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Locked strictly to Katsina State borders — pinch/zoom or tap any of the 34 LGAs to fly there.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="inline-flex rounded-xl border border-emerald-200 bg-emerald-50 p-0.5 text-[10.5px] dark:border-white/[0.1] dark:bg-[#161922]">
                <button
                  onClick={() => { haptics.tap(); setMapEngine('mapbox'); }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold ${mapEngine === 'mapbox' ? 'bg-[#008751] text-white' : 'text-slate-600 dark:text-slate-300'}`}
                >
                  <Globe2 className="h-3 w-3" /> Live Map
                </button>
                <button
                  onClick={() => { haptics.tap(); setMapEngine('schematic'); }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold ${mapEngine === 'schematic' ? 'bg-[#008751] text-white' : 'text-slate-600 dark:text-slate-300'}`}
                >
                  <MapIcon className="h-3 w-3" /> Offline SVG
                </button>
              </div>
              <div className="inline-flex rounded-xl border border-emerald-200 bg-emerald-50 p-0.5 text-[10.5px] dark:border-white/[0.1] dark:bg-[#161922]">
                {(
                  [
                    ['faac', 'FAAC'],
                    ['security', 'Security'],
                    ['zone', 'Zone'],
                    ['projects', 'Projects'],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    onClick={() => { haptics.tap(); setColorMode(m); }}
                    className={`rounded-lg px-2 py-1 font-semibold ${colorMode === m ? 'bg-[#008751] text-white' : 'text-slate-600 dark:text-slate-300'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {mapEngine === 'mapbox' ? (
            <KatsinaMapboxMap
              selectedLga={selectedLga}
              onSelectLga={(lga) => setSelectedLga(lga)}
              colorMode={colorMode}
            />
          ) : (
            <KatsinaLgaMap
              selectedLga={selectedLga}
              onSelectLga={(lga) => { haptics.select(); setSelectedLga(lga); }}
              colorMode={colorMode}
            />
          )}
        </div>

        {/* Selected LGA Full Profile & Monthly Ledger */}
        <div className="civic-card flex flex-col justify-between rounded-2xl p-4 sm:p-5 lg:col-span-5">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                  <span className="rounded-md bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-900 dark:bg-white/[0.07] dark:text-slate-300">
                    {selectedLga.zone}
                  </span>
                  <span className={`rounded-md px-2 py-0.5 font-semibold ${tierBadge(selectedLga.security_tier)}`}>
                    {selectedLga.security_tier}
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-[#008751] dark:text-emerald-400" />
                  <select
                    id="lga-explorer-select"
                    name="lgaExplorerSelect"
                    aria-label="Select Local Government Area"
                    value={selectedLga.name}
                    onChange={(e) => {
                      haptics.select();
                      const found = LEDGER_DATA.lgas.find((l) => l.name === e.target.value);
                      if (found) setSelectedLga(found);
                    }}
                    className="font-editorial rounded-xl border border-emerald-200 bg-white px-2.5 py-1 text-xl font-bold text-slate-900 dark:border-white/[0.1] dark:bg-[#161922] dark:text-white"
                  >
                    {sortedLgas.map((l) => (
                      <option key={l.name} value={l.name}>{l.name} LGA</option>
                    ))}
                  </select>
                </div>
              </div>
              <SourcePills ids={selectedLga.source_ids.slice(0, 3)} compact />
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-emerald-100 bg-[#f7fbf8] p-3 text-xs sm:grid-cols-4 dark:border-white/[0.08] dark:bg-[#161922]">
              <div>
                <div className="text-[10px] uppercase text-slate-500 dark:text-slate-400">38m Cumul.</div>
                <div className="font-mono-num mt-0.5 text-base font-bold text-[#006b3f] dark:text-emerald-300">
                  {formatMoneyBn(selectedLga.cum_38m_net_bn, currencyMode, fxRate)}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-slate-500 dark:text-slate-400">Avg/Mo (25–26)</div>
                <div className="font-mono-num mt-0.5 text-base font-bold text-sky-700 dark:text-sky-300">
                  {currencyMode === 'USD_M' ? `$${(selectedLga.avg_monthly_25_26_m / fxRate).toFixed(2)}M` : `₦${selectedLga.avg_monthly_25_26_m}M`}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-slate-500 dark:text-slate-400">Share %</div>
                <div className="font-mono-num mt-0.5 text-base font-bold text-slate-900 dark:text-white">{selectedLga.rmfac_share_pct}%</div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-slate-500 dark:text-slate-400">Wards · Pop</div>
                <div className="font-mono-num mt-0.5 text-sm font-bold text-slate-800 dark:text-slate-100">
                  {selectedLga.wards}w · {(selectedLga.pop_proj / 1000).toFixed(0)}k
                </div>
              </div>
            </div>

            {selectedLga.verified_anchor && (
              <div className="mt-2.5 rounded-xl border border-[#008751]/30 bg-emerald-50 px-3 py-2 text-[11px] text-emerald-950 dark:border-white/[0.12] dark:bg-[#161922] dark:text-slate-300">
                <strong>Verified Published FAAC Anchor:</strong> {selectedLga.verified_anchor.window}
              </div>
            )}

            <div className="mt-3">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {selectedLga.name} LGA — 31-Month Abuja Inflow Trend
              </div>
              <EChartBox option={selectedLgaMonthlyOption} height={195} />
            </div>

            <div className="mt-2 rounded-xl border border-emerald-100 bg-[#f7fbf8] p-3 dark:border-white/[0.08] dark:bg-[#161922]">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800 dark:text-slate-100">{selectedLga.name} Monthly Inflows</span>
                <div className="inline-flex rounded-lg border border-emerald-200 bg-white p-0.5 text-[10px] dark:border-white/[0.1] dark:bg-[#161922]">
                  {(['2024', '2025', '2026'] as const).map((y) => (
                    <button
                      key={y}
                      onClick={() => { haptics.tap(); setTableYearFilter(y); }}
                      className={`rounded-md px-2 py-0.5 font-bold ${tableYearFilter === y ? 'bg-[#008751] text-white' : 'text-slate-600 dark:text-emerald-300'}`}
                    >
                      {y}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                {selectedMonthsRows.map((m) => {
                  const valM = selectedLga.monthly_inflows_m[m.month as keyof typeof selectedLga.monthly_inflows_m] ?? 0;
                  return (
                    <div key={m.month} className="rounded-lg border border-emerald-100 bg-white px-2 py-1.5 text-[11px] dark:border-white/[0.08] dark:bg-[#161922]">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">{m.label}</div>
                      <div className="font-mono-num font-bold text-slate-900 dark:text-white">
                        {currencyMode === 'USD_M' ? `$${(valM / fxRate).toFixed(2)}M` : `₦${valM.toFixed(1)}M`}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-2.5 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] leading-relaxed text-amber-950 dark:border-amber-800/50 dark:bg-amber-950/25 dark:text-amber-100/90">
              <strong>Accountability Note:</strong> {selectedLga.lga_note}
            </div>
          </div>

          <button
            onClick={() => {
              haptics.select();
              onFilterProjectsByLga(selectedLga.name);
            }}
            className="touch-press mt-3 w-full rounded-xl bg-[#008751] px-3 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#006b3f]"
          >
            Inspect Projects Linked to {selectedLga.name} LGA →
          </button>
        </div>
      </div>

      {/* 34-LGA × Monthly Thermal Heatmap */}
      <div className="civic-card rounded-2xl p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#008751] dark:text-emerald-400" />
              <h2 className="font-editorial text-xl font-bold text-slate-900 dark:text-white">
                All 34 LGAs × Monthly FAAC Heatmap (Tap Any Cell to Inspect)
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              Every verified monthly pool split across all 34 councils (pinned to verified anchors for Katsina, Funtua, Baure &amp; Dandume + statutory RMFAC formula).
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
                  onClick={() => { haptics.tap(); setHeatmapYear(yr); }}
                  className={`rounded-lg px-2.5 py-1 font-semibold ${heatmapYear === yr ? 'bg-[#008751] text-white' : 'text-slate-600 dark:text-slate-300'}`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <a
              href="/data/lga_monthly_faac_2024_2026.csv"
              download
              onClick={() => haptics.success()}
              className="touch-press inline-flex items-center gap-1 rounded-xl bg-[#008751] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#006b3f]"
            >
              <Download className="h-3.5 w-3.5" /> CSV
            </a>
            <SourcePills ids={['SRC-20', 'SRC-21', 'SRC-07', 'SRC-23']} compact />
          </div>
        </div>

        <EChartBox
          option={heatmapOption}
          height={640}
          onChartClick={(params) => {
            const p = params as { value?: [number, number, number] };
            if (p.value && typeof p.value[1] === 'number') {
              const lga = sortedLgas[p.value[1]];
              if (lga) {
                haptics.select();
                setSelectedLga(lga);
              }
            }
          }}
        />
      </div>

      {/* Transparency Alert + Complete 34-LGA Directory */}
      <div className="civic-card overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 px-5 py-4 dark:border-white/[0.08]">
          <div>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <h3 className="font-editorial text-lg font-bold text-slate-900 dark:text-white">
                Complete 34-LGA Inflow &amp; Accountability Ledger (0/34 Publish Quarterly BPRs)
              </h3>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <select id="lga-zone-filter" name="lgaZoneFilter" aria-label="Filter LGAs by senatorial zone" value={zoneFilter} onChange={(e) => { haptics.tap(); setZoneFilter(e.target.value); }} className="rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-slate-800 dark:border-white/[0.1] dark:bg-[#161922] dark:text-slate-100">
              <option value="All">All 3 Senatorial Zones</option>
              <option value="Katsina North (Daura)">Daura Zone (12)</option>
              <option value="Katsina Central">Katsina Central (11)</option>
              <option value="Katsina South (Funtua)">Funtua Zone (11)</option>
            </select>
            <select id="lga-tier-filter" name="lgaTierFilter" aria-label="Filter LGAs by security tier" value={tierFilter} onChange={(e) => { haptics.tap(); setTierFilter(e.target.value); }} className="rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-slate-800 dark:border-white/[0.1] dark:bg-[#161922] dark:text-slate-100">
              <option value="All">All Security Tiers</option>
              <option value="Frontline">Primary Frontline (8)</option>
              <option value="Adjacent / Vulnerable">Adjacent / Vulnerable (9)</option>
              <option value="Non-Frontline">Non-Frontline (17)</option>
            </select>
          </div>
        </div>
        <div className="max-h-[440px] overflow-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 z-10 bg-emerald-50 text-[10.5px] uppercase tracking-wider text-emerald-950 dark:bg-[#161922] dark:text-emerald-300">
              <tr>
                <th className="px-4 py-3">LGA &amp; Zone</th>
                <th className="px-3 py-3 text-right">Share %</th>
                <th className="px-3 py-3 text-right">FY24 Net</th>
                <th className="px-3 py-3 text-right">FY25 Full</th>
                <th className="px-3 py-3 text-right">7M 2026</th>
                <th className="px-3 py-3 text-right">38m Cumul.</th>
                <th className="px-3 py-3">Security &amp; Sources</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-100 text-slate-800 dark:divide-white/[0.07] dark:text-slate-100">
              {filteredLgas.map((l) => (
                <tr
                  key={l.name}
                  onClick={() => { haptics.select(); setSelectedLga(l); }}
                  className={`cursor-pointer transition ${selectedLga.name === l.name ? 'bg-emerald-100/70 dark:bg-white/[0.07]' : 'hover:bg-emerald-50/70 dark:hover:bg-white/[0.05]'}`}
                >
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                      {l.name}
                      {l.verified_anchor && <span className="rounded bg-[#008751] px-1.5 py-0.5 text-[9px] text-white">ANCHOR</span>}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">{l.zone} · {l.wards}w · {(l.pop_proj / 1000).toFixed(0)}k</div>
                  </td>
                  <td className="font-mono-num px-3 py-2.5 text-right">{l.rmfac_share_pct}%</td>
                  <td className="font-mono-num px-3 py-2.5 text-right">{formatMoneyBn(l.est_2024_net_bn, currencyMode, fxRate)}</td>
                  <td className="font-mono-num px-3 py-2.5 text-right font-semibold text-sky-700 dark:text-sky-300">{formatMoneyBn(l.est_2025_bn, currencyMode, fxRate)}</td>
                  <td className="font-mono-num px-3 py-2.5 text-right font-semibold text-[#006b3f] dark:text-emerald-300">{formatMoneyBn(l.est_2026_7m_bn, currencyMode, fxRate)}</td>
                  <td className="font-mono-num px-3 py-2.5 text-right font-extrabold text-slate-900 dark:text-white">{formatMoneyBn(l.cum_38m_net_bn, currencyMode, fxRate)}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ${tierBadge(l.security_tier)}`}>
                        {l.security_tier === 'Frontline' && <ShieldAlert className="h-3 w-3" />}
                        {l.security_tier}
                      </span>
                      <SourcePills ids={l.source_ids.slice(0, 2)} compact />
                    </div>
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
