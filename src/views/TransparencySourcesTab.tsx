import React, { useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import { AlertTriangle, CheckCircle2, Download, ExternalLink, FileJson, FileSpreadsheet, ShieldCheck } from 'lucide-react';
import { LEDGER_DATA } from '../data/ledgerData';
import { SITE_VISUALS } from '../data/projectVisuals';
import { EChartBox } from '../components/EChartBox';
import { SectionVisualBanner } from '../components/SectionVisualBanner';
import { SourcePills } from '../components/SourcePills';
import { useTheme } from '../components/ThemeContext';
import { getChartTokens } from '../utils/chartTheme';
import { downloadTextFile } from '../utils/format';
import { haptics } from '../utils/haptics';
import { trackEvent } from '../utils/tracker';

export const TransparencySourcesTab: React.FC = () => {
  const { isDark } = useTheme();
  const t = getChartTokens(isDark);
  const [catFilter, setCatFilter] = useState('All');
  const tsa = LEDGER_DATA.tsa_transparency;

  const budgitOption = useMemo<EChartsOption>(() => {
    const inds = tsa.budgit_sftl_summary.indicators;
    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: t.tooltipBg, borderColor: t.tooltipBorder, textStyle: { color: t.tooltipText, fontSize: 12 } },
      grid: { left: 8, right: 44, top: 14, bottom: 24, containLabel: true },
      xAxis: { type: 'value', max: 100, splitNumber: 2, splitLine: { lineStyle: { color: t.gridLine } }, axisLabel: { color: t.muted, fontSize: 10, formatter: '{value}%' } },
      yAxis: { type: 'category', inverse: true, data: inds.map((i) => i.name.replace(' (BIR)', '').replace(' (OCDS)', '')), axisLine: { lineStyle: { color: t.axisLine } }, axisLabel: { color: t.text, fontSize: 10, width: 132, overflow: 'break', lineHeight: 13 } },
      series: [
        {
          type: 'bar',
          barMaxWidth: 22,
          data: inds.map((i) => {
            const pct = Math.round((i.score / i.max) * 100);
            return { value: pct, itemStyle: { color: pct >= 85 ? t.naijaGreen : pct >= 70 ? t.sky : t.rose, borderRadius: [0, 4, 4, 0] } };
          }),
          label: {
            show: true,
            position: 'right',
            color: t.text,
            fontFamily: 'IBM Plex Mono',
            fontSize: 10.5,
            formatter: (params: unknown) => {
              const p = params as { dataIndex: number; value: number };
              const ind = inds[p.dataIndex];
              return `${ind.score}/${ind.max}`;
            },
          },
        },
      ],
    };
  }, [tsa.budgit_sftl_summary.indicators, isDark]);

  const categories = useMemo(() => ['All', ...Array.from(new Set(LEDGER_DATA.sources.map((s) => s.category)))], []);
  const filteredSources = useMemo(() => LEDGER_DATA.sources.filter((s) => catFilter === 'All' || s.category === catFilter), [catFilter]);

  const exportJson = () => {
    haptics.success();
    trackEvent('data_download', 'transparency', 'Full OSINT Ledger JSON');
    downloadTextFile('kudinkatsina_osint_ledger_2023_2026.json', JSON.stringify(LEDGER_DATA, null, 2), 'application/json');
  };

  const exportProjectsCsv = () => {
    haptics.success();
    trackEvent('data_download', 'transparency', 'Projects Audit CSV');
    const headers = ['id', 'name', 'sector', 'zone', 'lgas', 'year', 'disclosed_cost_bn', 'implied_unit_cost_bn', 'unit_label', 'contractor', 'status', 'verification', 'open_questions', 'source_ids'];
    const lines = [headers.join(',')];
    LEDGER_DATA.projects.forEach((p) => {
      const row = [
        p.id, p.name, p.sector, p.zone, p.lgas.join(' | '), p.year,
        p.disclosed_cost_bn ?? '', p.implied_unit_cost_bn ?? '', p.unit_label,
        p.contractor, p.status, p.verification, p.open_questions.join(' | '), p.source_ids.join(' | '),
      ].map((v) => `"${String(v).replace(/"/g, '""')}"`);
      lines.push(row.join(','));
    });
    downloadTextFile('katsina_projects_audit.csv', lines.join('\n'), 'text/csv;charset=utf-8;');
  };

  return (
    <div className="animate-tab-in space-y-6">
      <SectionVisualBanner
        image={SITE_VISUALS.transparencyBg}
        alt="Editorial open data and public finance transparency archive backdrop"
        eyebrow="Open Data, BudgIT SFTL & Evidentiary Standard"
        title="25 Verified Primary Sources & Legal Charter"
        subtitle="Audit Katsina's 81% BudgIT SFTL score (5/11 on e-Procurement), download raw JSON/CSV ledgers, and verify every primary source citation."
        icon={<ShieldCheck className="h-3.5 w-3.5" />}
        metricLabel="Verified Sources"
        metricValue="25 Primary Records"
        sourceIds={['SRC-02', 'SRC-11']}
        accentColor="emerald"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="civic-card rounded-2xl p-4 sm:p-5 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-editorial text-lg font-bold text-slate-900 dark:text-white">
                BudgIT States Fiscal Transparency League (Katsina State)
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Overall <strong>{tsa.budgit_sftl_summary.overall_score_pct}%</strong> (<strong className="text-amber-700 dark:text-amber-300">{tsa.budgit_sftl_summary.overall_rank}</strong>) — 16/16 on BIRs, 5/11 on e-Procurement.
              </p>
            </div>
            <SourcePills ids={[tsa.budgit_sftl_summary.source_id]} compact />
          </div>
          <div className="mt-3"><EChartBox option={budgitOption} height={225} /></div>
        </div>

        <div className="civic-card flex flex-col justify-between rounded-2xl p-4 sm:p-5 lg:col-span-5">
          <div className="space-y-3 text-xs leading-relaxed">
            <h3 className="font-editorial text-lg font-bold text-slate-900 dark:text-white">
              Open-Data Downloads &amp; Scope Notes
            </h3>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-slate-700 dark:border-white/[0.1] dark:bg-[#161922] dark:text-slate-200">
              <div className="flex items-center justify-between gap-2 font-bold text-[#006b3f] dark:text-emerald-300">
                <span>Internal TSA vs. Public One Account</span>
                <SourcePills ids={['SRC-11', 'SRC-02']} compact />
              </div>
              <p className="mt-1">
                TSA Direction Notice signed July 3, 2023 consolidated internal accounts &amp; helped IGR hit ₦64.29B (2025), but no citizen-facing real-time payment ledger exists online.
              </p>
            </div>
            <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-slate-700 dark:border-sky-800/50 dark:bg-sky-950/30 dark:text-slate-200">
              <div className="flex items-center justify-between gap-2 font-bold text-sky-900 dark:text-sky-300">
                <span>Tracka 85.84% Scope Note</span>
                <SourcePills ids={[tsa.tracka_note.source_id]} compact />
              </div>
              <p className="mt-1">{tsa.tracka_note.scope_clarification}</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={exportJson} className="touch-press inline-flex items-center gap-1.5 rounded-xl bg-[#008751] px-3 py-2 text-xs font-bold text-white hover:bg-[#006b3f]">
              <FileJson className="h-3.5 w-3.5" /> Full JSON
            </button>
            <button onClick={exportProjectsCsv} className="touch-press inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-950 dark:border-white/[0.1] dark:bg-[#161922] dark:text-slate-300">
              <FileSpreadsheet className="h-3.5 w-3.5" /> Projects CSV
            </button>
            <a href="/data/lga_monthly_faac_2024_2026.csv" download onClick={() => { haptics.success(); trackEvent('data_download', 'transparency', '34-LGA Monthly FAAC CSV'); }} className="touch-press inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 dark:border-white/[0.1] dark:bg-[#161922] dark:text-slate-300">
              <Download className="h-3.5 w-3.5" /> 34-LGA Monthly
            </a>
            <a href="/data/state_monthly_faac_2024_2026.csv" download onClick={() => { haptics.success(); trackEvent('data_download', 'transparency', 'State Monthly FAAC CSV'); }} className="touch-press inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 dark:border-white/[0.1] dark:bg-[#161922] dark:text-slate-300">
              <Download className="h-3.5 w-3.5" /> State Monthly
            </a>
          </div>
        </div>
      </div>

      {/* Pledge vs Reality Matrix */}
      <div className="civic-card overflow-hidden rounded-2xl">
        <div className="border-b border-emerald-100 px-5 py-4 dark:border-white/[0.08]">
          <h3 className="font-editorial text-lg font-bold text-slate-900 dark:text-white">
            Governance &amp; TSA Matrix: Pledge vs. Verified Action vs. Gap
          </h3>
        </div>
        <div className="divide-y divide-emerald-100 dark:divide-white/[0.07]">
          {tsa.pledge_vs_reality.map((row) => (
            <div key={row.dimension} className="grid grid-cols-1 gap-3.5 p-4 sm:p-5 lg:grid-cols-12">
              <div className="lg:col-span-3">
                <div className="text-sm font-bold text-slate-900 dark:text-white">{row.dimension}</div>
                <span className="mt-1 inline-block rounded-md bg-amber-100 px-2 py-0.5 text-[10.5px] font-bold text-amber-900 dark:bg-amber-500/15 dark:text-amber-300">{row.status}</span>
                <p className="mt-2 text-[11px] text-slate-600 dark:text-slate-400"><strong>Pledge:</strong> {row.inaugural_pledge}</p>
                <div className="mt-2"><SourcePills ids={row.source_ids} compact /></div>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs leading-relaxed text-slate-700 dark:border-white/[0.1] dark:bg-[#161922] dark:text-slate-200 lg:col-span-4">
                <div className="flex items-center gap-1.5 font-bold text-[#006b3f] dark:text-emerald-300"><CheckCircle2 className="h-3.5 w-3.5" /> Verified Public Record</div>
                <p className="mt-1">{row.verified_action}</p>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950 dark:border-amber-800/50 dark:bg-amber-950/25 dark:text-amber-100/90 lg:col-span-5">
                <div className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300"><AlertTriangle className="h-3.5 w-3.5" /> Documented Transparency Gap (?)</div>
                <p className="mt-1">{row.verified_gap}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* COURT-DEFENSIBLE LEGAL, EVIDENTIARY & RIGHT-OF-REPLY CHARTER (FOI ACT 2011) */}
      <div className="civic-card rounded-3xl border-l-4 border-l-[#008751] p-5 sm:p-6 dark:border-l-[#10f5a8]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-3 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-[#006b3f] dark:text-[#10f5a8]">
              <ShieldCheck className="h-3.5 w-3.5" /> Evidentiary Charter · Fair Comment &amp; Public Interest
            </div>
            <h3 className="font-editorial mt-1.5 text-lg font-bold text-slate-950 sm:text-xl dark:text-white">
              Legal Verification Standard, Methodology Boundaries &amp; 48-Hour Right of Reply
            </h3>
          </div>
          <span className="font-mono-num rounded-xl border border-indigo-300/40 bg-indigo-500/10 px-2.5 py-1 text-[10.5px] font-bold text-indigo-700 dark:text-[#00e5ff]">
            Sec. 39 CFRN · FOI Act 2011
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-indigo-200/70 bg-white/80 p-3.5 text-xs leading-relaxed dark:border-indigo-500/20 dark:bg-[#161922]">
            <div className="font-bold text-slate-900 dark:text-white">1. Strict Primary Sourcing</div>
            <p className="mt-1 text-[11.5px] text-slate-600 dark:text-indigo-200/80">
              Every figure traces directly to official Katsina BPRs &amp; Budgets (<code className="font-mono-num">SRC-03</code>), federal NBS/DMO/OAGF tables (<code className="font-mono-num">SRC-06, SRC-08, SRC-20, SRC-25</code>), or named independent media &amp; civic audits (<code className="font-mono-num">SRC-01–SRC-24</code>).
            </p>
          </div>
          <div className="rounded-2xl border border-indigo-200/70 bg-white/80 p-3.5 text-xs leading-relaxed dark:border-indigo-500/20 dark:bg-[#161922]">
            <div className="font-bold text-slate-900 dark:text-white">2. Estimates Explicitly Labeled</div>
            <p className="mt-1 text-[11.5px] text-slate-600 dark:text-indigo-200/80">
              Individual LGA monthly splits derived via RMFAC shares, real-time BPR per-second run-rates, and unit-cost benchmark comparisons are explicitly labeled as <strong>modeled / illustrative</strong> — never presented as bank-statement actuals.
            </p>
          </div>
          <div className="rounded-2xl border border-indigo-200/70 bg-white/80 p-3.5 text-xs leading-relaxed dark:border-indigo-500/20 dark:bg-[#161922]">
            <div className="font-bold text-slate-900 dark:text-white">3. Non-Accusatory Questions (?)</div>
            <p className="mt-1 text-[11.5px] text-slate-600 dark:text-indigo-200/80">
              Flagged items (<strong>?</strong>) and the ₦595.64B unitemized capital gap record <strong>missing public documentation online</strong> (BOQs, contractor registries, completion certificates) — they are NOT judicial allegations of criminal conduct.
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/10 p-3.5 text-xs leading-relaxed dark:bg-emerald-500/12">
            <div className="font-bold text-[#005c37] dark:text-[#10f5a8]">4. Official Right of Reply (48h)</div>
            <p className="mt-1 text-[11.5px] text-slate-700 dark:text-slate-200">
              Any Katsina MDA, LGA Council, or contractor publishing verifiable primary documents (BOQs, award letters, audited completion reports) will have the relevant entry updated transparently with full attribution within 48 hours.
            </p>
          </div>
        </div>
      </div>

      {/* Complete 25-Source Bibliography */}
      <div className="civic-card overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 px-5 py-4 dark:border-white/[0.08]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#008751] dark:text-emerald-400" />
            <div>
              <h3 className="font-editorial text-lg font-bold text-slate-900 dark:text-white">
                Complete OSINT Sources Ledger ({LEDGER_DATA.sources.length} Verified Source Groups)
              </h3>
            </div>
          </div>
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto text-xs">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => { haptics.tap(); setCatFilter(cat); }}
                className={`touch-press shrink-0 rounded-xl px-3 py-1 font-semibold ${catFilter === cat ? 'bg-[#008751] text-white' : 'bg-emerald-50 text-slate-700 dark:bg-[#161922] dark:text-slate-300'}`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 p-4 sm:p-5 md:grid-cols-2">
          {filteredSources.map((src) => (
            <div key={src.id} className="rounded-2xl border border-emerald-100 bg-[#f7fbf8] p-4 text-xs dark:border-white/[0.08] dark:bg-[#161922]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono-num rounded bg-[#008751] px-1.5 py-0.5 text-[10px] font-bold text-white">{src.id}</span>
                  <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-900 dark:bg-white/[0.07] dark:text-slate-300">{src.category}</span>
                </div>
                <span className="font-mono-num text-[10px] text-slate-500">{src.period}</span>
              </div>
              <div className="mt-2 font-bold text-slate-900 dark:text-white">{src.publisher}</div>
              <div className="mt-0.5 font-semibold text-emerald-950 dark:text-slate-100">{src.title}</div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">{src.notes}</p>
              <a href={src.url} target="_blank" rel="noreferrer" onClick={() => haptics.tap()} className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#008751] hover:underline dark:text-emerald-400">
                {src.url} <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
