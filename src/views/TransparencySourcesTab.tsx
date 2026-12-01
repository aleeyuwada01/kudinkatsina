import React, { useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  FileJson,
  FileSpreadsheet,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { LEDGER_DATA } from '../data/ledgerData';
import { SITE_VISUALS } from '../data/projectVisuals';
import { EChartBox } from '../components/EChartBox';
import { LegalProtectionBanner } from '../components/LegalProtectionBanner';
import { SectionVisualBanner } from '../components/SectionVisualBanner';
import { SourcePills } from '../components/SourcePills';
import { useTheme } from '../components/ThemeContext';
import { getChartTokens } from '../utils/chartTheme';
import { downloadTextFile } from '../utils/format';
import { haptics } from '../utils/haptics';
import { trackEvent } from '../utils/tracker';

const tierBadge = (tier: string) => {
  if (tier.includes('Primary Official'))
    return 'bg-emerald-100 text-emerald-900 ring-1 ring-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/35';
  if (tier.includes('Primary Statutory'))
    return 'bg-sky-100 text-sky-900 ring-1 ring-sky-300 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/35';
  if (tier.includes('Corroborated'))
    return 'bg-teal-100 text-teal-900 ring-1 ring-teal-300 dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-500/35';
  return 'bg-amber-100 text-amber-900 ring-1 ring-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/35';
};

const statusBadge = (status: string) => {
  if (status === 'Verified') return 'bg-emerald-600 text-white';
  if (status === 'Disputed') return 'bg-violet-600 text-white';
  if (status === 'Unverified') return 'bg-amber-600 text-white';
  if (status === 'Cost Discrepancy Identified') return 'bg-rose-600 text-white';
  return 'bg-sky-600 text-white';
};

export const TransparencySourcesTab: React.FC = () => {
  const { isDark } = useTheme();
  const t = getChartTokens(isDark);
  const [catFilter, setCatFilter] = useState('All');
  const [tierFilter, setTierFilter] = useState('All');
  const tsa = LEDGER_DATA.tsa_transparency;
  const audit = LEDGER_DATA.audit_reconciliation;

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
  const tiers = useMemo(() => ['All', ...Array.from(new Set(LEDGER_DATA.sources.map((s) => s.evidence_tier)))], []);
  const filteredSources = useMemo(
    () =>
      LEDGER_DATA.sources.filter(
        (s) =>
          (catFilter === 'All' || s.category === catFilter) &&
          (tierFilter === 'All' || s.evidence_tier === tierFilter)
      ),
    [catFilter, tierFilter]
  );

  const exportJson = () => {
    haptics.success();
    trackEvent('data_download', 'transparency', 'Full OSINT Ledger JSON v3');
    downloadTextFile('kudinkatsina_audited_ledger_v3_2023_2026.json', JSON.stringify(LEDGER_DATA, null, 2), 'application/json');
  };

  const exportProjectsCsv = () => {
    haptics.success();
    trackEvent('data_download', 'transparency', 'Projects Audit CSV v3');
    const headers = [
      'id', 'name', 'sector', 'zone', 'lgas', 'year', 'figure_type',
      'disclosed_cost_bn', 'overlap_excluded', 'implied_unit_cost_bn', 'unit_label',
      'bpr_2026_q3_actual_bn', 'highest_reasonable_bn', 'potential_discrepancy_bn',
      'contractor', 'status', 'evidence_status', 'open_questions', 'source_ids',
    ];
    const lines = [headers.join(',')];
    LEDGER_DATA.projects.forEach((p) => {
      const row = [
        p.id, p.name, p.sector, p.zone, p.lgas.join(' | '), p.year, p.figure_type,
        p.disclosed_cost_bn ?? '', p.overlap_excluded, p.implied_unit_cost_bn ?? '', p.unit_label,
        p.bpr_2026_q3_actual_bn ?? '', p.cost_analysis.highest_reasonable_bn ?? '',
        p.cost_analysis.potential_discrepancy_bn ?? '',
        p.contractor, p.status, p.evidence_status, p.open_questions.join(' | '), p.source_ids.join(' | '),
      ].map((v) => `"${String(v).replace(/"/g, '""')}"`);
      lines.push(row.join(','));
    });
    downloadTextFile('katsina_projects_forensic_audit.csv', lines.join('\n'), 'text/csv;charset=utf-8;');
  };

  return (
    <div className="animate-tab-in space-y-6">
      <SectionVisualBanner
        image={SITE_VISUALS.transparencyBg}
        alt="Editorial open data and public finance transparency archive backdrop"
        eyebrow="Forensic Audit Reconciliation · Direct-URL Evidence Registry"
        title={`${LEDGER_DATA.sources.length} Direct-URL Verified Sources & Audit Charter`}
        subtitle="Independently recalculated from Katsina's primary official Q2 2023, Q4 2024, Q4 2025 & Q3 2026 BPR PDFs, DSA-DMS 2025, DMO Dec 2025 PDF, and BudgIT SFTL Q2 2026 (44/54 · 30th/36)."
        icon={<ShieldCheck className="h-3.5 w-3.5" />}
        metricLabel="Direct Primary & Civic Sources"
        metricValue={`${LEDGER_DATA.sources.length} Traceable Records`}
        sourceIds={['SRC-03', 'SRC-24', 'SRC-27', 'SRC-02']}
        accentColor="emerald"
      />

      {/* INDEPENDENT FORENSIC RECONCILIATION OF THE LEGACY ₦2.10T FIGURE */}
      <div className="civic-card overflow-hidden rounded-2xl border-l-4 border-l-rose-500">
        <div className="border-b border-emerald-100 px-5 py-4 dark:border-white/[0.08]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                <Scale className="h-3.5 w-3.5" /> December 2026 Independent Forensic Verification
              </div>
              <h2 className="font-editorial mt-1 text-lg font-bold text-slate-950 sm:text-xl dark:text-white">
                Forensic Audit of the Legacy &ldquo;₦2.10 Trillion&rdquo; Figure — Verified vs. Excluded vs. Disputed
              </h2>
            </div>
            <SourcePills ids={['SRC-30', 'SRC-24', 'SRC-27', 'SRC-03', 'SRC-26', 'SRC-20']} compact />
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <strong>Audit Ruling:</strong> {audit.legacy_headline_verdict} Below is the transparent, auditor-defensible breakdown separating actual State cash expenditure, non-duplicated public inflows, statutory discrepancies, and unverified LGA spending.
          </p>
        </div>

        <div className="divide-y divide-emerald-100 dark:divide-white/[0.07]">
          {audit.classification_breakdown.map((row) => (
            <div key={row.tier} className="flex flex-col justify-between gap-2 px-5 py-3.5 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${statusBadge(row.status)}`}>
                    {row.status}
                  </span>
                  <span className="text-xs font-bold text-slate-900 dark:text-white">{row.tier}</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">{row.scope}</p>
              </div>
              <div className="font-mono-num shrink-0 text-base font-black text-slate-950 dark:text-white">
                ₦{row.amount_bn.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}B
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-2 border-t border-emerald-100 bg-emerald-50/50 px-5 py-3 text-[11px] text-slate-700 sm:grid-cols-3 dark:border-white/[0.08] dark:bg-[#161922] dark:text-slate-300">
          <div>
            <strong>Stripped Opening Balances:</strong>{' '}
            <span className="font-mono-num font-bold text-rose-700 dark:text-rose-300">₦{audit.stripped_opening_balances_bn}B</span> (FY24 ₦15.61B + FY25 ₦39.11B + FY26 ₦25.64B)
          </div>
          <div>
            <strong>Excluded Pre-Radda H1 2023:</strong>{' '}
            <span className="font-mono-num font-bold text-rose-700 dark:text-rose-300">₦{audit.excluded_h1_2023_exp_bn}B</span> exp / ₦{audit.excluded_h1_2023_new_rev_bn}B rev (Q2 2023 BPR)
          </div>
          <div>
            <strong>Quarantined Project Overlaps:</strong>{' '}
            <span className="font-mono-num font-bold text-violet-700 dark:text-violet-300">₦{audit.disclosed_projects_overlap_excluded_bn}B</span> (PRJ-02, PRJ-13, PRJ-16)
          </div>
        </div>
      </div>

      {/* BudgIT SFTL Q2 2026 & Downloads */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="civic-card rounded-2xl p-4 sm:p-5 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-editorial text-lg font-bold text-slate-900 dark:text-white">
                BudgIT Q2 2026 States Fiscal Transparency League (Katsina State)
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Verified from SFTL Q2 2026 PDF: <strong>{tsa.budgit_sftl_summary.raw_score} ({tsa.budgit_sftl_summary.overall_score_pct}%)</strong> —{' '}
                <strong className="text-amber-700 dark:text-amber-300">{tsa.budgit_sftl_summary.overall_rank}</strong> · 16/16 BIRs, 13/15 Citizens&apos; Budget, 10/12 Website, 5/11 e-Procurement.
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
                <span>Internal TSA vs. Cash Carryover Gaps</span>
                <SourcePills ids={['SRC-11', 'SRC-24', 'SRC-27']} compact />
              </div>
              <p className="mt-1">
                TSA Direction Notice signed July 3, 2023 consolidated internal accounts, but no public real-time citizen ledger exists online — and two consecutive year-end Closing-to-Opening balance variances total <strong>₦143.97B</strong>.
              </p>
            </div>
            <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-slate-700 dark:border-sky-800/50 dark:bg-sky-950/30 dark:text-slate-200">
              <div className="flex items-center justify-between gap-2 font-bold text-sky-900 dark:text-sky-300">
                <span>Tracka 85.84% Federal Scope Note</span>
                <SourcePills ids={[tsa.tracka_note.source_id]} compact />
              </div>
              <p className="mt-1">{tsa.tracka_note.scope_clarification}</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={exportJson} className="touch-press inline-flex items-center gap-1.5 rounded-xl bg-[#008751] px-3 py-2 text-xs font-bold text-white hover:bg-[#006b3f]">
              <FileJson className="h-3.5 w-3.5" /> Full Audited JSON
            </button>
            <button onClick={exportProjectsCsv} className="touch-press inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-950 dark:border-white/[0.1] dark:bg-[#161922] dark:text-slate-300">
              <FileSpreadsheet className="h-3.5 w-3.5" /> Projects Audit CSV
            </button>
            <a href="/data/sources_ledger.csv" download onClick={() => { haptics.success(); trackEvent('data_download', 'transparency', 'Sources Ledger CSV'); }} className="touch-press inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 dark:border-white/[0.1] dark:bg-[#161922] dark:text-slate-300">
              <Download className="h-3.5 w-3.5" /> Sources CSV
            </a>
            <a href="/data/lga_monthly_faac_2024_2026.csv" download onClick={() => { haptics.success(); trackEvent('data_download', 'transparency', '34-LGA Monthly FAAC CSV'); }} className="touch-press inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 dark:border-white/[0.1] dark:bg-[#161922] dark:text-slate-300">
              <Download className="h-3.5 w-3.5" /> 34-LGA Monthly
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

      {/* COURT-DEFENSIBLE OSINT SAFE-HARBOR & LEGAL PROTECTION CHARTER (EN/HA) */}
      <LegalProtectionBanner variant="full" />

      {/* COURT-DEFENSIBLE LEGAL, EVIDENTIARY & RIGHT-OF-REPLY CHARTER (FOI ACT 2011) */}
      <div className="civic-card rounded-3xl border-l-4 border-l-[#008751] p-5 sm:p-6 dark:border-l-[#10f5a8]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-3 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-[#006b3f] dark:text-[#10f5a8]">
              <ShieldCheck className="h-3.5 w-3.5" /> Evidentiary Charter · Fair Comment &amp; Public Interest
            </div>
            <h3 className="font-editorial mt-1.5 text-lg font-bold text-slate-950 sm:text-xl dark:text-white">
              Legal Verification Standard, Non-Defamation Boundaries &amp; 48-Hour Right of Reply
            </h3>
          </div>
          <span className="font-mono-num rounded-xl border border-indigo-300/40 bg-indigo-500/10 px-2.5 py-1 text-[10.5px] font-bold text-indigo-700 dark:text-[#00e5ff]">
            Sec. 39 CFRN · FOI Act 2011
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-indigo-200/70 bg-white/80 p-3.5 text-xs leading-relaxed dark:border-indigo-500/20 dark:bg-[#161922]">
            <div className="font-bold text-slate-900 dark:text-white">1. Direct Primary Sourcing</div>
            <p className="mt-1 text-[11.5px] text-slate-600 dark:text-indigo-200/80">
              Every figure links directly to canonical PDFs &amp; articles: Katsina Q2 2023, Q4 2024, Q4 2025 &amp; Q3 2026 BPRs (<code className="font-mono-num">SRC-30, 24, 27, 03</code>), DSA-DMS 2025 (<code className="font-mono-num">SRC-26</code>), Federal DMO (<code className="font-mono-num">SRC-08</code>), and BudgIT SFTL Q2 2026 (<code className="font-mono-num">SRC-02</code>).
            </p>
          </div>
          <div className="rounded-2xl border border-indigo-200/70 bg-white/80 p-3.5 text-xs leading-relaxed dark:border-indigo-500/20 dark:bg-[#161922]">
            <div className="font-bold text-slate-900 dark:text-white">2. Accounting Categories Separated</div>
            <p className="mt-1 text-[11.5px] text-slate-600 dark:text-indigo-200/80">
              Budgets, New Revenue Inflows (excl. Opening Balances), Actual Cash Expenditure (<strong>₦1.25T</strong> FY24–Q3 26), Multi-Year Awards (<strong>₦275.27B</strong> net), and Illustrative Opportunity Costs are strictly separated.
            </p>
          </div>
          <div className="rounded-2xl border border-indigo-200/70 bg-white/80 p-3.5 text-xs leading-relaxed dark:border-indigo-500/20 dark:bg-[#161922]">
            <div className="font-bold text-slate-900 dark:text-white">3. No Categorical Accusations</div>
            <p className="mt-1 text-[11.5px] text-slate-600 dark:text-indigo-200/80">
              Apparent cost discrepancies (<strong>₦12.56B</strong> across 6 projects), carryover variances (<strong>₦143.97B</strong>), and 0/34 LGA disclosure gaps are factual audit questions — NOT allegations of criminal fraud or theft.
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/10 p-3.5 text-xs leading-relaxed dark:bg-emerald-500/12">
            <div className="font-bold text-[#005c37] dark:text-[#10f5a8]">4. Official Right of Reply (48h)</div>
            <p className="mt-1 text-[11.5px] text-slate-700 dark:text-slate-200">
              Any Katsina MDA, LGA Council, or contractor publishing verifiable primary documents (BOQs, variation orders, audited cashflow reconciliations, or completion certificates) will have the entry updated transparently within 48 hours.
            </p>
          </div>
        </div>
      </div>

      {/* Complete 30-Source Direct-URL Bibliography */}
      <div className="civic-card overflow-hidden rounded-2xl">
        <div className="flex flex-col gap-3 border-b border-emerald-100 px-5 py-4 dark:border-white/[0.08]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#008751] dark:text-emerald-400" />
              <h3 className="font-editorial text-lg font-bold text-slate-900 dark:text-white">
                Complete Traceable Sources Ledger ({filteredSources.length} / {LEDGER_DATA.sources.length} Direct-URL Records)
              </h3>
            </div>
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto text-xs">
              {tiers.map((tier) => (
                <button
                  key={tier}
                  onClick={() => { haptics.tap(); setTierFilter(tier); }}
                  className={`touch-press shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-semibold ${tierFilter === tier ? 'bg-sky-700 text-white' : 'bg-slate-100 text-slate-700 dark:bg-[#161922] dark:text-slate-300'}`}
                >
                  {tier === 'All' ? 'All Tiers' : tier}
                </button>
              ))}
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

        <div className="grid grid-cols-1 gap-3.5 p-4 sm:p-5 md:grid-cols-2">
          {filteredSources.map((src) => (
            <div key={src.id} className="flex flex-col justify-between rounded-2xl border border-emerald-100 bg-[#f7fbf8] p-4 text-xs dark:border-white/[0.08] dark:bg-[#161922]">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono-num rounded bg-[#008751] px-1.5 py-0.5 text-[10px] font-bold text-white">{src.id}</span>
                    <span className={`rounded px-2 py-0.5 text-[10px] font-semibold ${tierBadge(src.evidence_tier)}`}>{src.evidence_tier}</span>
                    <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${statusBadge(src.verification_status)}`}>{src.verification_status}</span>
                  </div>
                  <span className="font-mono-num inline-flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                    <Calendar className="h-3 w-3" /> {src.publication_date}
                  </span>
                </div>

                <div className="mt-2 font-bold text-slate-900 dark:text-white">{src.publisher}</div>
                <div className="mt-0.5 font-semibold text-emerald-950 dark:text-slate-100">{src.title}</div>
                <div className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">Period: {src.period}</div>

                <p className="mt-2 rounded-lg border border-emerald-200/60 bg-white/85 p-2 text-[11px] leading-relaxed text-slate-700 dark:border-white/[0.06] dark:bg-[#111318] dark:text-slate-200">
                  <strong className="text-[#006b3f] dark:text-emerald-400">Exact Record:</strong> {src.exact_statement}
                </p>

                <p className="mt-1.5 text-[10.5px] leading-relaxed text-amber-900 dark:text-amber-300/90">
                  <strong>Limitations:</strong> {src.limitations}
                </p>
              </div>

              <a
                href={src.url}
                target="_blank"
                rel="noreferrer"
                onClick={() => haptics.tap()}
                className="mt-3 inline-flex max-w-full items-center gap-1 text-[11px] font-bold text-[#008751] hover:underline dark:text-emerald-400"
              >
                <span className="truncate">{src.url}</span>
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
