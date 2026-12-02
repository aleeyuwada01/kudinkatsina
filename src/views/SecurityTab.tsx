import React, { useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import { AlertTriangle, CheckCircle2, RotateCcw, Shield, ShieldAlert, Sliders } from 'lucide-react';
import { LEDGER_DATA } from '../data/ledgerData';
import { SITE_VISUALS } from '../data/projectVisuals';
import { EChartBox } from '../components/EChartBox';
import { SectionVisualBanner } from '../components/SectionVisualBanner';
import { SourcePills } from '../components/SourcePills';
import { useTheme } from '../components/ThemeContext';
import { getChartTokens } from '../utils/chartTheme';
import { type CurrencyMode, formatMoneyBn } from '../utils/format';
import { haptics } from '../utils/haptics';

interface SecurityTabProps {
  currencyMode: CurrencyMode;
  fxRate: number;
}

export const SecurityTab: React.FC<SecurityTabProps> = ({ currencyMode, fxRate }) => {
  const { isDark } = useTheme();
  const t = getChartTokens(isDark);
  const sec = LEDGER_DATA.security_ledger;

  const [apcPriceM, setApcPriceM] = useState(350);
  const [hiluxPriceM, setHiluxPriceM] = useState(120);
  const [motoPriceM, setMotoPriceM] = useState(2.0);
  const [stipendMonthlyK, setStipendMonthlyK] = useState(100);
  const [commsDronesBn, setCommsDronesBn] = useState(3.0);

  const resetDefaults = () => {
    haptics.success();
    setApcPriceM(350);
    setHiluxPriceM(120);
    setMotoPriceM(2.0);
    setStipendMonthlyK(100);
    setCommsDronesBn(3.0);
  };

  const model = useMemo(() => {
    const apcTotalBn = (10 * apcPriceM) / 1000;
    const hiluxTotalBn = (70 * hiluxPriceM) / 1000;
    const motoTotalBn = (700 * motoPriceM) / 1000;
    const kscwcPayrollBn = (2000 * stipendMonthlyK * 1000 * 30) / 1e9;
    const hospitalPerimetersBn = 0.703;
    const visibleEstimatedBn = apcTotalBn + hiluxTotalBn + motoTotalBn + kscwcPayrollBn + commsDronesBn + hospitalPerimetersBn;
    const unitemizedResidualBn = sec.cumulative_disclosed_bn - visibleEstimatedBn;
    return { apcTotalBn, hiluxTotalBn, motoTotalBn, kscwcPayrollBn, hospitalPerimetersBn, visibleEstimatedBn, unitemizedResidualBn };
  }, [apcPriceM, hiluxPriceM, motoPriceM, stipendMonthlyK, commsDronesBn, sec.cumulative_disclosed_bn]);

  const trajectoryOption = useMemo<EChartsOption>(() => {
    const conv = (bn: number) =>
      currencyMode === 'USD_M' ? Number(((bn * 1000) / fxRate).toFixed(1)) : currencyMode === 'NGN_M' ? Math.round(bn * 1000) : bn;
    const unit = currencyMode === 'USD_M' ? '$M' : currencyMode === 'NGN_M' ? '₦M' : '₦B';

    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis', backgroundColor: t.tooltipBg, borderColor: t.tooltipBorder, textStyle: { color: t.tooltipText, fontSize: 12 } },
      grid: { left: 48, right: 20, top: 28, bottom: 30 },
      xAxis: { type: 'category', data: sec.milestones.map((m) => m.period), axisLine: { lineStyle: { color: t.axisLine } }, axisLabel: { color: t.text, fontSize: 11 } },
      yAxis: { type: 'value', name: unit, nameTextStyle: { color: t.muted }, splitLine: { lineStyle: { color: t.gridLine } }, axisLabel: { color: t.muted } },
      series: [
        {
          name: 'Cumulative Security Spend',
          type: 'line',
          smooth: true,
          symbolSize: 10,
          itemStyle: { color: t.rose },
          lineStyle: { width: 3, color: t.rose },
          areaStyle: {
            color: {
              type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(220, 38, 38, 0.28)' },
                { offset: 1, color: 'rgba(220, 38, 38, 0.02)' },
              ],
            },
          },
          label: { show: true, position: 'top', color: t.rose, fontFamily: 'IBM Plex Mono', formatter: `{c} ${unit}` },
          data: sec.milestones.map((m) => conv(m.cumulative_bn)),
        },
      ],
    };
  }, [currencyMode, fxRate, isDark, sec.milestones]);

  const breakdownBarOption = useMemo<EChartsOption>(() => {
    const conv = (bn: number) =>
      currencyMode === 'USD_M' ? Number(((bn * 1000) / fxRate).toFixed(1)) : currencyMode === 'NGN_M' ? Math.round(bn * 1000) : Number(bn.toFixed(2));
    const unit = currencyMode === 'USD_M' ? '$M' : currencyMode === 'NGN_M' ? '₦M' : '₦B';

    const rows = [
      { name: '70 Hilux Pickups (Est.)', value: conv(model.hiluxTotalBn), color: t.sky },
      { name: '2,000 KSCWC (30m Est.)', value: conv(model.kscwcPayrollBn), color: t.naijaGreen },
      { name: '10 APCs (Est.)', value: conv(model.apcTotalBn), color: t.violet },
      { name: 'Drones/Comms/Arms', value: conv(commsDronesBn), color: '#0891b2' },
      { name: '700 Motorcycles (Est.)', value: conv(model.motoTotalBn), color: '#10b981' },
      { name: '14 Hospital Perimeters', value: conv(model.hospitalPerimetersBn), color: '#059669' },
      { name: model.unitemizedResidualBn >= 0 ? 'Unitemized Ops/Votes (?)' : 'Model > Disclosed Cap', value: conv(Math.abs(model.unitemizedResidualBn)), color: model.unitemizedResidualBn >= 0 ? t.amber : t.rose },
    ];

    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: t.tooltipBg, borderColor: t.tooltipBorder, textStyle: { color: t.tooltipText, fontSize: 12 } },
      grid: { left: 8, right: 56, top: 12, bottom: 24, containLabel: true },
      xAxis: { type: 'value', name: unit, nameTextStyle: { color: t.muted }, splitLine: { lineStyle: { color: t.gridLine } }, axisLabel: { color: t.muted } },
      yAxis: { type: 'category', inverse: true, data: rows.map((r) => r.name), axisLine: { lineStyle: { color: t.axisLine } }, axisLabel: { color: t.text, fontSize: 10.5 } },
      series: [
        {
          type: 'bar',
          barMaxWidth: 18,
          data: rows.map((r) => ({ value: r.value, itemStyle: { color: r.color, borderRadius: [0, 4, 4, 0] } })),
          label: { show: true, position: 'right', color: t.text, fontSize: 10.5, fontFamily: 'IBM Plex Mono', formatter: `{c} ${unit}` },
        },
      ],
    };
  }, [model, commsDronesBn, currencyMode, fxRate, isDark]);

  return (
    <div className="animate-tab-in space-y-6">
      <SectionVisualBanner
        image={SITE_VISUALS.security}
        alt="Illustrative frontline community safety outpost and patrol pickups in Northern Nigeria"
        eyebrow="Security Ledger & Frontline Audit"
        title="Security Architecture vs. Frontline Outcomes"
        subtitle="Track ₦36.87B in disclosed state & LGA security spending, Community Watch Corps fleet assets, and independent ACLED/SBM frontline data."
        icon={<ShieldAlert className="h-3.5 w-3.5" />}
        metricLabel="Disclosed Security Spend"
        metricValue={formatMoneyBn(sec.cumulative_disclosed_bn, currencyMode, fxRate)}
        sourceIds={['SRC-09', 'SRC-10']}
        accentColor="rose"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="civic-card flex flex-col justify-between rounded-2xl border-rose-200 p-4 dark:border-rose-800/50">
          <div>
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Cumulative Disclosed Spend</div>
            <div className="font-mono-num mt-1.5 text-2xl font-extrabold text-rose-700 dark:text-rose-300">{formatMoneyBn(sec.cumulative_disclosed_bn, currencyMode, fxRate)}</div>
            <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">State + 34 LGAs (Deputy Gov. briefings)</p>
          </div>
          <div className="mt-2.5 border-t border-emerald-100 pt-2 dark:border-white/[0.08]"><SourcePills ids={['SRC-09']} compact /></div>
        </div>

        <div className="civic-card flex flex-col justify-between rounded-2xl p-4">
          <div>
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Disclosed Fleet &amp; Hardware</div>
            <div className="font-mono-num mt-1.5 text-lg font-extrabold text-slate-900 dark:text-white">10 APCs · 70 Hilux · 700 Bikes</div>
            <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">Plus surveillance drones, trackers, comms &amp; arms gear</p>
          </div>
          <div className="mt-2.5 border-t border-emerald-100 pt-2 dark:border-white/[0.08]"><SourcePills ids={['SRC-09']} compact /></div>
        </div>

        <div className="civic-card flex flex-col justify-between rounded-2xl p-4">
          <div>
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Community Watch Corps</div>
            <div className="font-mono-num mt-1.5 text-2xl font-extrabold text-[#006b3f] dark:text-emerald-300">2,000+</div>
            <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">Trained with Military, Police, DSS &amp; NSCDC</p>
          </div>
          <div className="mt-2.5 border-t border-emerald-100 pt-2 dark:border-white/[0.08]"><SourcePills ids={['SRC-09', 'SRC-10']} compact /></div>
        </div>

        <div className="civic-card flex flex-col justify-between rounded-2xl p-4">
          <div>
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">34-LGA Direct Release</div>
            <div className="font-mono-num mt-1.5 text-2xl font-extrabold text-amber-700 dark:text-amber-300">{formatMoneyBn(11.9, currencyMode, fxRate)}</div>
            <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">₦350M per LGA (security, PHC &amp; erosion)</p>
          </div>
          <div className="mt-2.5 border-t border-emerald-100 pt-2 dark:border-white/[0.08]"><SourcePills ids={['SRC-09', 'SRC-07']} compact /></div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="civic-card rounded-2xl p-4 sm:p-5 lg:col-span-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-editorial text-lg font-bold text-slate-900 dark:text-white">Disclosed Security Spending Trajectory</h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">State + 34-LGA cumulative spending announcements.</p>
            </div>
            <SourcePills ids={['SRC-09']} compact />
          </div>
          <div className="mt-3"><EChartBox option={trajectoryOption} height={260} /></div>

          <div className="mt-4 space-y-2 border-t border-emerald-100 pt-3 dark:border-white/[0.08]">
            <div className="flex items-center justify-between text-xs font-bold text-rose-700 dark:text-rose-300">
              <span>Primary Frontline LGAs (Rugu Belt — 8)</span>
              <SourcePills ids={['SRC-10']} compact />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {sec.frontline_lgas_primary.map((lga) => (
                <span key={lga} className="rounded-md bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-900 dark:bg-rose-500/20 dark:text-rose-200">{lga}</span>
              ))}
            </div>
            <div className="pt-1 text-xs font-bold text-amber-800 dark:text-amber-300">Adjacent Vulnerable LGAs (6)</div>
            <div className="flex flex-wrap gap-1.5">
              {sec.frontline_lgas_secondary.map((lga) => (
                <span key={lga} className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">{lga}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="civic-card rounded-2xl p-4 sm:p-5 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-editorial text-lg font-bold text-slate-900 dark:text-white">
                Security Hardware &amp; Payroll Reference Estimator (&ldquo;Even at High Cost&rdquo;)
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                Analytical reference model comparing generous unit costs for disclosed fleet against <strong>₦36.87B</strong> cumulative spend.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <SourcePills ids={['SRC-09', 'SRC-15']} compact />
              <button onClick={resetDefaults} className="touch-press inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-900 dark:border-white/[0.1] dark:bg-[#161922] dark:text-slate-300">
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="rounded-xl border border-emerald-100 bg-[#f7fbf8] p-3 text-xs dark:border-white/[0.08] dark:bg-[#161922]">
              <div className="flex justify-between font-semibold"><span className="text-slate-700 dark:text-slate-100">10 APCs (Unit)</span><span className="font-mono-num text-violet-700 dark:text-violet-300">₦{apcPriceM}M</span></div>
              <input id="sec-apc-price" name="apcPriceM" type="range" min={200} max={550} step={25} value={apcPriceM} onChange={(e) => { haptics.tick(); setApcPriceM(Number(e.target.value)); }} className="mt-2 w-full accent-[#008751]" />
            </label>
            <label className="rounded-xl border border-emerald-100 bg-[#f7fbf8] p-3 text-xs dark:border-white/[0.08] dark:bg-[#161922]">
              <div className="flex justify-between font-semibold"><span className="text-slate-700 dark:text-slate-100">70 Hilux Pickups</span><span className="font-mono-num text-sky-700 dark:text-sky-300">₦{hiluxPriceM}M</span></div>
              <input id="sec-hilux-price" name="hiluxPriceM" type="range" min={75} max={180} step={5} value={hiluxPriceM} onChange={(e) => { haptics.tick(); setHiluxPriceM(Number(e.target.value)); }} className="mt-2 w-full accent-[#008751]" />
            </label>
            <label className="rounded-xl border border-emerald-100 bg-[#f7fbf8] p-3 text-xs dark:border-white/[0.08] dark:bg-[#161922]">
              <div className="flex justify-between font-semibold"><span className="text-slate-700 dark:text-slate-100">700 Motorcycles</span><span className="font-mono-num text-[#006b3f] dark:text-emerald-300">₦{motoPriceM.toFixed(1)}M</span></div>
              <input id="sec-moto-price" name="motoPriceM" type="range" min={1.0} max={3.5} step={0.1} value={motoPriceM} onChange={(e) => { haptics.tick(); setMotoPriceM(Number(e.target.value)); }} className="mt-2 w-full accent-[#008751]" />
            </label>
            <label className="rounded-xl border border-emerald-100 bg-[#f7fbf8] p-3 text-xs dark:border-white/[0.08] dark:bg-[#161922]">
              <div className="flex justify-between font-semibold"><span className="text-slate-700 dark:text-slate-100">2,000 KSCWC (30m)</span><span className="font-mono-num text-[#006b3f] dark:text-emerald-300">₦{stipendMonthlyK}k/mo</span></div>
              <input id="sec-stipend-monthly" name="stipendMonthlyK" type="range" min={50} max={160} step={10} value={stipendMonthlyK} onChange={(e) => { haptics.tick(); setStipendMonthlyK(Number(e.target.value)); }} className="mt-2 w-full accent-[#008751]" />
            </label>
            <label className="rounded-xl border border-emerald-100 bg-[#f7fbf8] p-3 text-xs sm:col-span-2 dark:border-white/[0.08] dark:bg-[#161922]">
              <div className="flex justify-between font-semibold">
                <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-100"><Sliders className="h-3.5 w-3.5 text-[#008751]" /> Drones, Comms, Trackers &amp; Arms</span>
                <span className="font-mono-num text-teal-700 dark:text-cyan-300">₦{commsDronesBn.toFixed(1)}B</span>
              </div>
              <input id="sec-comms-drones" name="commsDronesBn" type="range" min={1.0} max={7.0} step={0.5} value={commsDronesBn} onChange={(e) => { haptics.tick(); setCommsDronesBn(Number(e.target.value)); }} className="mt-2 w-full accent-[#008751]" />
            </label>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-emerald-100 bg-emerald-50/60 p-3 dark:border-white/[0.08] dark:bg-[#161922]">
            <div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Disclosed Total</div>
              <div className="font-mono-num text-base font-extrabold text-slate-900 dark:text-white">{formatMoneyBn(sec.cumulative_disclosed_bn, currencyMode, fxRate)}</div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Visible Assets + Pay</div>
              <div className="font-mono-num text-base font-extrabold text-[#006b3f] dark:text-emerald-300">{formatMoneyBn(model.visibleEstimatedBn, currencyMode, fxRate)}</div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Unitemized Ops (?)</div>
              <div className={`font-mono-num text-base font-extrabold ${model.unitemizedResidualBn >= 0 ? 'text-amber-700 dark:text-amber-300' : 'text-rose-600'}`}>
                {formatMoneyBn(model.unitemizedResidualBn, currencyMode, fxRate)}
              </div>
            </div>
          </div>

          <div className="mt-3"><EChartBox option={breakdownBarOption} height={225} /></div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="civic-card rounded-2xl border-emerald-200 p-5 dark:border-white/[0.1]">
          <div className="flex items-center justify-between gap-2 text-sm font-bold text-[#008751] dark:text-emerald-300">
            <span className="flex items-center gap-2"><Shield className="h-4 w-4" /> Official Disclosures &amp; Reported Operations</span>
            <SourcePills ids={['SRC-09', 'SRC-15']} compact />
          </div>
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
            {sec.outcomes_balanced.reported_gains.map((g, idx) => (
              <li key={idx} className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#008751] dark:text-emerald-400" />
                  <span>{g.text}</span>
                </div>
                <SourcePills ids={[g.source_id]} compact />
              </li>
            ))}
          </ul>
        </div>

        <div className="civic-card rounded-2xl border-rose-200 p-5 dark:border-rose-800/50">
          <div className="flex items-center justify-between gap-2 text-sm font-bold text-rose-700 dark:text-rose-300">
            <span className="flex items-center gap-2"><ShieldAlert className="h-4 w-4" /> Independent Trackers (ACLED/SBM) &amp; Questions (?)</span>
            <SourcePills ids={['SRC-10', 'SRC-09']} compact />
          </div>
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
            {sec.outcomes_balanced.documented_concerns_and_questions.map((q, idx) => (
              <li key={idx} className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>{q.text}</span>
                </div>
                <SourcePills ids={[q.source_id]} compact />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
