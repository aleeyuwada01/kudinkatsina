import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileText,
  Landmark,
  Layers,
  MapPin,
  MessageSquare,
  Scale,
  Share2,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import { LEDGER_DATA } from '../data/ledgerData';
import { useMyLga } from '../hooks/useMyLga';
import {
  buildFoiLetter,
  buildLgaInsight,
  buildShareText,
  copyText,
  fmtNgn,
  lgaShareUrl,
  lgaSlug,
  shareLgaNative,
  type LgaInsight,
} from '../utils/lgaInsights';
import { downloadLgaPosterPng, type LgaPosterTheme } from '../utils/lgaPosterCanvas';
import { SourcePills } from './SourcePills';
import { type CurrencyMode, formatMoneyBn } from '../utils/format';
import { haptics } from '../utils/haptics';
import { trackEvent } from '../utils/tracker';
import { requestPreciseGpsLocation } from '../utils/geoPrecision';

interface ProminentLgaCheckerProps {
  currencyMode: CurrencyMode;
  fxRate: number;
  onNavigateTab: (tab: string) => void;
  className?: string;
}

const POPULAR_LGAS = [
  'Katsina',
  'Daura',
  'Funtua',
  'Malumfashi',
  'Batsari',
  'Dutsin-Ma',
  'Faskari',
  'Kankia',
  'Jibia',
  'Sabuwa',
];

export const ProminentLgaChecker: React.FC<ProminentLgaCheckerProps> = ({
  currencyMode,
  fxRate,
  onNavigateTab,
  className = '',
}) => {
  const { lga, setMyLga } = useMyLga();
  const [lang, setLang] = useState<'en' | 'ha'>('en');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedFoi, setCopiedFoi] = useState(false);
  const [showFoiDraft, setShowFoiDraft] = useState(false);
  const [posterDownloading, setPosterDownloading] = useState(false);
  const [posterTheme, setPosterTheme] = useState<LgaPosterTheme>('carbon');
  const [gpsBusy, setGpsBusy] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);

  const handlePinExactLga = async () => {
    haptics.tap();
    setGpsBusy(true);
    setGpsStatus(null);
    try {
      const geo = await requestPreciseGpsLocation();
      if (geo.lgaName) {
        setMyLga(geo.lgaName);
        trackEvent('lga_check', 'lgas', `${geo.lgaName} (GPS Pin)`);
        setGpsStatus(isHa ? `An gano: ${geo.lgaName} LGA (GPS)` : `Pinned: ${geo.lgaName} LGA (±${geo.accuracyMeters}m GPS)`);
      } else {
        trackEvent('lga_check', 'lgas', `GPS: ${geo.city}, ${geo.country}`);
        setGpsStatus(isHa ? `Wurinka: ${geo.city}, ${geo.country}` : `Pinned: ${geo.city}, ${geo.country} (GPS)`);
      }
      haptics.success();
    } catch {
      setGpsStatus(isHa ? 'An ƙi izinin GPS — zaɓi LGA da hannu.' : 'Location permission declined — pick your LGA below.');
    } finally {
      setGpsBusy(false);
    }
  };

  const insight: LgaInsight = useMemo(() => buildLgaInsight(lga), [lga]);
  const isHa = lang === 'ha';
  const shareUrl = lgaShareUrl(lga.name);

  const handleCopyLink = async () => {
    haptics.tap();
    const ok = await copyText(shareUrl);
    if (ok) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleNativeShare = async () => {
    haptics.select();
    const outcome = await shareLgaNative(insight, lang);
    if (outcome === 'copied') {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleDownloadPoster = async () => {
    haptics.select();
    setPosterDownloading(true);
    try {
      await downloadLgaPosterPng(insight, { theme: posterTheme, lang });
    } catch (err) {
      console.error('Failed to download LGA poster:', err);
    } finally {
      setPosterDownloading(false);
    }
  };

  const todayLabel = new Date().toLocaleDateString('en-NG', {
    timeZone: 'Africa/Lagos',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const foiLetterText = useMemo(() => buildFoiLetter(insight, todayLabel), [insight, todayLabel]);

  const handleCopyFoi = async () => {
    haptics.tap();
    const ok = await copyText(foiLetterText);
    if (ok) {
      setCopiedFoi(true);
      setTimeout(() => setCopiedFoi(false), 2500);
    }
  };

  return (
    <section
      id="check-my-lga"
      className={`civic-card relative overflow-hidden rounded-3xl border-2 border-[#008751]/40 bg-white p-5 shadow-xl shadow-emerald-950/5 sm:p-7 dark:border-emerald-500/30 dark:bg-[#12151c] ${className}`}
    >
      {/* Top Nigerian flag gradient stripe */}
      <div className="naija-flag-ribbon absolute top-0 inset-x-0 h-1.5" />

      {/* Decorative ambient background glow */}
      <div className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-[#008751]/10 blur-3xl dark:bg-emerald-500/10" />

      {/* SECTION HEADER */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#008751]/30 bg-[#008751]/10 px-3 py-0.5 text-xs font-extrabold uppercase tracking-wider text-[#006b3f] dark:text-emerald-300">
              <MapPin className="h-3.5 w-3.5" />
              {isHa ? "Bibiyar Kuɗin Ƙananan Hukumomi 34" : "34 LGA Citizen Spending Tracker"}
            </span>
            <span className="font-mono-num rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-300">
              {isHa ? "Mayu 2023 – Q3 2026" : "May 2023 – Q3 2026"}
            </span>
            <span className="font-mono-num rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#006b3f] dark:text-emerald-300">
              {formatMoneyBn(LEDGER_DATA.summary_kpis.lga_faac_jun2023_jul2026_bn, currencyMode, fxRate)} 34-LGA Total
            </span>
          </div>

          <h2 className="font-editorial text-2xl font-black tracking-tight text-slate-950 sm:text-3xl dark:text-white">
            {isHa ? (
              <>Bincika Kuɗin Ƙaramar Hukumar Ka da Ayyukan da Aka Yi</>
            ) : (
              <>Check Your Own Local Government&apos;s Money &amp; Projects</>
            )}
          </h2>

          <p className="max-w-3xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
            {isHa
              ? "Zaɓi ƙaramar hukumarka a ƙasa don ganin ainihin kuɗin FAAC da Abuja ta tura tun tsakiyar 2023, rabo ga kowane ɗan gari, ayyukan da aka tabbatar, da abin da ba a bayyana ba a takardun gwamnati:"
              : "Pick your local council to see exact Federal FAAC money sent from Abuja since mid-2023, the per-resident breakdown, verified public projects, and disclosure gaps:"}
          </p>
        </div>

        {/* English / Hausa Language Switcher */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              haptics.tap();
              setLang((prev) => (prev === 'en' ? 'ha' : 'en'));
            }}
            className="touch-press inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-[#008751] hover:text-[#008751] dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300"
          >
            <span>{isHa ? 'English' : 'Hausa'}</span>
          </button>
        </div>
      </div>

      {/* LGA SELECTOR DROPDOWN & POPULAR QUICK PILLS */}
      <div className="mt-5 space-y-2.5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label htmlFor="lga-select-top" className="text-xs font-bold text-slate-800 dark:text-slate-200">
            {isHa ? "Zaɓi Ƙaramar Hukuma:" : "Select Local Government:"}
          </label>
          <div className="relative flex-1">
            <select
              id="lga-select-top"
              value={lga.name}
              onChange={(e) => {
                haptics.select();
                setMyLga(e.target.value);
              }}
              className="w-full appearance-none rounded-2xl border-2 border-[#008751]/50 bg-white px-4 py-3 pr-10 text-base font-extrabold text-slate-900 shadow-sm focus:border-[#008751] focus:ring-2 focus:ring-[#008751]/20 focus:outline-none dark:border-white/[0.15] dark:bg-[#181c26] dark:text-white"
            >
              {[...LEDGER_DATA.lgas]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((item) => (
                  <option key={item.name} value={item.name}>
                    {item.name} LGA — {item.zone} Zone · {item.wards} Wards · ₦{item.cum_38m_net_bn.toFixed(2)}B FAAC
                    {item.security_tier === 'Frontline' ? ' [Frontline Security]' : ''}
                  </option>
                ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
          </div>
          <button
            type="button"
            disabled={gpsBusy}
            onClick={handlePinExactLga}
            title="Use exact phone GPS to auto-detect your Katsina LGA"
            className="touch-press inline-flex shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-[#008751]/40 bg-emerald-50 px-3.5 py-3 text-xs font-bold text-[#006b3f] hover:bg-emerald-100 disabled:opacity-60 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
          >
            <MapPin className={`h-4 w-4 ${gpsBusy ? 'animate-bounce' : ''}`} />
            <span>{gpsBusy ? (isHa ? 'Ana bincike...' : 'Locating...') : isHa ? 'Gano LGA Ta (GPS)' : 'Pin My Exact LGA'}</span>
          </button>
        </div>

        {gpsStatus && (
          <div className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/12 px-2.5 py-1 text-[11px] font-semibold text-[#006b3f] dark:text-emerald-300">
            <MapPin className="h-3 w-3" />
            <span>{gpsStatus}</span>
          </div>
        )}

        {/* Quick Click Pills for Popular / Key LGAs */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {isHa ? "Da sauri:" : "Quick select:"}
          </span>
          {POPULAR_LGAS.map((lgaName) => {
            const isSelected = lga.name === lgaName;
            return (
              <button
                key={lgaName}
                type="button"
                onClick={() => {
                  haptics.tap();
                  setMyLga(lgaName);
                }}
                className={`touch-press rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                  isSelected
                    ? 'bg-[#008751] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-[#008751] dark:bg-white/[0.06] dark:text-slate-300 dark:hover:bg-white/[0.1]'
                }`}
              >
                {lgaName}
              </button>
            );
          })}
        </div>
      </div>

      {/* SELECTED LGA SUMMARY BANNER */}
      <div className="mt-6 rounded-2xl border border-slate-200/90 bg-[#f7fbf8] p-4.5 sm:p-5 dark:border-white/[0.08] dark:bg-[#161a23]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 pb-3.5 dark:border-white/[0.07]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-editorial text-xl font-black text-slate-950 sm:text-2xl dark:text-white">
              {lga.name} Local Government
            </span>
            <span className="rounded-lg bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-[#006b3f] dark:bg-emerald-500/20 dark:text-emerald-300">
              {lga.zone} Zone
            </span>
            <span className="rounded-lg bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-white/10 dark:text-slate-300">
              {lga.wards} Wards
            </span>
            <span className="rounded-lg bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-white/10 dark:text-slate-300">
              ~{(lga.pop_proj / 1000).toFixed(0)}k Residents
            </span>
            {lga.security_tier === 'Frontline' && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-800 dark:bg-rose-500/20 dark:text-rose-300">
                <ShieldAlert className="h-3.5 w-3.5" />
                {isHa ? "Yankin Tsaro na Gaba" : "Frontline Security Area"}
              </span>
            )}
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-700 dark:border-white/10 dark:bg-[#111318] dark:text-slate-300">
            <Award className="h-3.5 w-3.5 text-amber-500" />
            <span>
              Rank #{insight.rank} of {insight.total} LGAs in FAAC Allocation
            </span>
          </div>
        </div>

        {/* 4 CORE KPI TILES */}
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {/* Tile 1: 38-Month Total FAAC Inflow */}
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-50/70 p-3.5 dark:border-emerald-500/20 dark:bg-emerald-500/10">
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#006b3f] dark:text-emerald-300">
              {isHa ? "Kuɗin FAAC Daga Abuja" : "38-Month Abuja FAAC"}
            </div>
            <div className="font-mono-num mt-1 text-2xl font-black text-[#006b3f] dark:text-emerald-300">
              {formatMoneyBn(lga.cum_38m_net_bn, currencyMode, fxRate)}
            </div>
            <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
              {insight.vsAvgPct >= 0 ? '+' : ''}
              {insight.vsAvgPct.toFixed(1)}% vs state average ({formatMoneyBn(insight.stateAvgBn, currencyMode, fxRate)})
            </div>
          </div>

          {/* Tile 2: Recent Monthly Average */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#12151c]">
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {isHa ? "Matsakaicin Kuɗi a Wata (25–26)" : "Recent Monthly Avg"}
            </div>
            <div className="font-mono-num mt-1 text-2xl font-black text-slate-950 dark:text-white">
              {currencyMode === 'USD_M'
                ? formatMoneyBn(lga.avg_monthly_25_26_m / 1000, currencyMode, fxRate)
                : `₦${lga.avg_monthly_25_26_m}M`}
              <span className="text-xs font-normal text-slate-500">/mo</span>
            </div>
            <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
              Peak:{' '}
              {currencyMode === 'USD_M'
                ? formatMoneyBn(insight.peak.valueM / 1000, currencyMode, fxRate)
                : `₦${insight.peak.valueM.toFixed(1)}M`}{' '}
              ({insight.peak.label})
            </div>
          </div>

          {/* Tile 3: Per-Resident Allocation */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#12151c]">
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {isHa ? "Kowane Ɗan Gari (Ƙiyasta)" : "Per Resident Share"}
            </div>
            <div className="font-mono-num mt-1 text-2xl font-black text-slate-950 dark:text-white">
              {fmtNgn(insight.perResidentNgn)}
            </div>
            <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
              ≈ {fmtNgn(insight.perHouseholdNgn)} per household of 6
            </div>
          </div>

          {/* Tile 4: Ward CDP Floor */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#12151c]">
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {isHa ? "Tallafin Ward CDP (Phase 1)" : "Ward CDP Grant Floor"}
            </div>
            <div className="font-mono-num mt-1 text-2xl font-black text-slate-950 dark:text-white">
              {currencyMode === 'USD_M'
                ? formatMoneyBn(lga.cdp_phase1_m / 1000, currencyMode, fxRate)
                : `₦${lga.cdp_phase1_m}M`}
            </div>
            <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
              {isHa
                ? `Mafi ƙaranci a mazabu ${lga.wards} (₦10M/mazaba)`
                : `Phase 1 floor across all ${lga.wards} wards (₦10M/ward)`}
            </div>
          </div>
        </div>

        {/* SECTION: WHAT HAS BEEN DONE IN THIS LGA */}
        <div className="mt-5 rounded-2xl border border-slate-200/90 bg-white p-4.5 sm:p-5 dark:border-white/[0.08] dark:bg-[#11141b]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-white/[0.07]">
            <div className="flex items-center gap-2">
              <Layers className="h-4.5 w-4.5 text-[#008751] dark:text-emerald-400" />
              <h3 className="font-editorial text-base font-bold text-slate-950 sm:text-lg dark:text-white">
                {isHa ? (
                  <>Ayyukan da Aka Yi / Aka Tabbatar a {lga.name}</>
                ) : (
                  <>What Has Been Done in {lga.name} LGA</>
                )}
              </h3>
            </div>
            <span className="font-mono-num text-xs font-semibold text-slate-500 dark:text-slate-400">
              {insight.projects.length} {insight.projects.length === 1 ? 'project' : 'projects'} itemized in state records
            </span>
          </div>

          {/* If there are matched capital projects in state BPRs */}
          {insight.projects.length > 0 ? (
            <div className="mt-4 space-y-3">
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Official State Budget Performance Reports (BPRs) and contracts list the following named capital projects matching {lga.name}:
              </p>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {insight.projects.map((proj) => (
                  <div
                    key={proj.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5 transition hover:border-[#008751]/50 dark:border-white/[0.07] dark:bg-[#161922]"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-semibold text-sm text-slate-950 dark:text-white">
                          {proj.name}
                        </span>
                        {proj.disclosed_cost_bn !== null && proj.disclosed_cost_bn > 0 && (
                          <span className="font-mono-num shrink-0 rounded-md bg-[#008751]/10 px-2 py-0.5 text-xs font-bold text-[#008751] dark:text-emerald-400">
                            {formatMoneyBn(proj.disclosed_cost_bn, currencyMode, fxRate)}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>{proj.sector}</span>
                        <span>·</span>
                        <span>{proj.funding_source}</span>
                        <span>·</span>
                        <span
                          className={`rounded px-1.5 py-0.2 font-medium ${
                            proj.status === 'Completed'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                          }`}
                        >
                          {proj.status}
                        </span>
                      </div>
                      {proj.open_questions.length > 0 && (
                        <div className="mt-2 text-[11px] text-amber-700 dark:text-amber-300">
                          <strong>Verification question (?):</strong> {proj.open_questions[0]}
                        </div>
                      )}
                    </div>
                    <div className="mt-3 pt-2 border-t border-slate-200/60 dark:border-white/[0.06]">
                      <SourcePills ids={proj.source_ids.slice(0, 2)} compact />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* IF ZERO ITEMIZATIONS: Clear, High-Contrast Civic Transparency Notice */
            <div className="mt-4 rounded-xl border-2 border-amber-400/60 bg-amber-50/70 p-4 sm:p-5 dark:border-amber-400/30 dark:bg-amber-500/10">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" />
                <div className="space-y-1.5">
                  <h4 className="font-bold text-sm text-amber-950 dark:text-amber-200">
                    {isHa
                      ? "Babu Manyan Ayyukan da Aka Bayyana a Takardun BPR na Jiha"
                      : "No Individually Itemized Capital Projects in State BPRs"}
                  </h4>
                  <p className="text-xs leading-relaxed text-amber-900/90 dark:text-amber-100/90">
                    {isHa ? (
                      <>
                        Duk da cewa ƙaramar hukumar <strong>{lga.name}</strong> ta karɓi jimillar{' '}
                        <strong>₦{lga.cum_38m_net_bn.toFixed(2)}B</strong> daga asusun tarayya tun tsakiyar 2023, babu wasu keɓantattun manyan ayyuka (tituna, asibitoci, ko makarantu masu sunayen &apos;yan kwangila da takardar BOQ) da aka lissafa a fili a rahotannin kasafin kuɗi na Jihar Katsina (BPRs) ko shafin e-Procurement.
                      </>
                    ) : (
                      <>
                        Despite receiving <strong>₦{lga.cum_38m_net_bn.toFixed(2)} Billion</strong> in federal allocations since mid-2023, official Katsina State Budget Performance Reports (BPRs) and Open Contracting portals do not itemize specific named capital projects for <strong>{lga.name} LGA</strong>. The council itself publishes <strong>zero quarterly spending reports or contractor registries online</strong>.
                      </>
                    )}
                  </p>

                  {/* Concrete What This Money Could Fund Benchmarks */}
                  <div className="mt-3 rounded-lg border border-amber-300/80 bg-white/80 p-3 text-xs dark:border-amber-400/20 dark:bg-[#12151c]">
                    <div className="font-bold text-slate-900 dark:text-white">
                      {isHa ? "Me Wannan Kuɗi Zai Iya Yi a Ƙa'idar Farashi?" : "What This Inflow Could Fund Under Standard Costs:"}
                    </div>
                    <div className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-3 text-slate-700 dark:text-slate-300">
                      <div>
                        💧 <strong>~{insight.equivalents.boreholes.toLocaleString()}</strong> Solar Boreholes (₦15M ea)
                      </div>
                      <div>
                        🏫 <strong>~{insight.equivalents.classrooms.toLocaleString()}</strong> Classrooms (₦10M ea)
                      </div>
                      <div>
                        🏥 <strong>~{insight.equivalents.phcs.toLocaleString()}</strong> Primary Health Centers (₦60M ea)
                      </div>
                    </div>
                  </div>

                  <p className="pt-1 text-[11.5px] font-semibold text-amber-900 dark:text-amber-200">
                    {isHa
                      ? "Al'ummar wannan ƙaramar hukuma suna da cikakken haƙƙi a ƙarƙashin dokar 'Yancin Bayani (FOI Act 2011) su nemi bayanin yadda aka kashe waɗannan kuɗaɗe daga shugaban ƙaramar hukuma."
                      : "Citizens have the legal right under Nigeria's Freedom of Information Act 2011 to request audited spending accounts and contractor names directly from the council chairman."}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* SHARE & CIVIC ACTION BAR */}
        <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-emerald-200/90 bg-white p-4 dark:border-white/[0.08] dark:bg-[#12151c]">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                {isHa ? "Raba Wannan Bayanin Ga 'Yan Garinku" : "Share Your Council's Financial Record With Neighbors"}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <span>Direct link:</span>
                <code className="font-mono-num rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-white/10 dark:text-emerald-300">
                  {shareUrl.replace(/^https?:\/\//, '')}
                </code>
              </div>
            </div>

            {/* ACTION BUTTONS GROUP */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Copy Direct Share URL */}
              <button
                type="button"
                onClick={handleCopyLink}
                className="touch-press inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-[#008751] hover:text-[#008751] dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-200"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-600 dark:text-emerald-400">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>

              {/* Native WhatsApp / Social Share */}
              <button
                type="button"
                onClick={() => {
                  trackEvent('card_share', 'lgas', `LGA Card: ${lga.name}`);
                  handleNativeShare();
                }}
                className="touch-press inline-flex items-center gap-1.5 rounded-xl bg-[#008751] px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#006b3f]"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>Share LGA Card</span>
              </button>

              {/* Download Official 1080x1350 PNG Card */}
              <button
                type="button"
                disabled={posterDownloading}
                onClick={() => {
                  trackEvent('card_download', 'lgas', `LGA Poster: ${lga.name}`);
                  handleDownloadPoster();
                }}
                className="touch-press inline-flex items-center gap-1.5 rounded-xl border border-[#008751]/50 bg-emerald-50 px-3 py-2 text-xs font-bold text-[#006b3f] hover:bg-emerald-100 dark:border-white/10 dark:bg-white/[0.05] dark:text-emerald-300"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{posterDownloading ? 'Generating...' : 'Download Poster (PNG)'}</span>
              </button>

              {/* Toggle Draft FOI Letter Drawer */}
              <button
                type="button"
                onClick={() => {
                  haptics.tap();
                  if (!showFoiDraft) {
                    trackEvent('foi_draft', 'lgas', `FOI Draft: ${lga.name}`);
                  }
                  setShowFoiDraft((v) => !v);
                }}
                className="touch-press inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-[#008751] dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300"
              >
                <FileText className="h-3.5 w-3.5 text-amber-600" />
                <span>FOI Letter Draft</span>
                {showFoiDraft ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              </button>

              {/* View Full 31-Month Ledger in LGA Explorer Tab */}
              <button
                type="button"
                onClick={() => {
                  haptics.select();
                  onNavigateTab('lgas');
                }}
                className="touch-press inline-flex items-center gap-1 text-xs font-bold text-[#008751] hover:underline dark:text-emerald-400 pl-2"
              >
                <span>All 31 Months</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* EXPANDABLE FOI ACT 2011 LETTER DRAFT */}
          {showFoiDraft && (
            <div className="animate-tab-in mt-3 rounded-xl border border-amber-300 bg-[#fffdfa] p-4 text-xs dark:border-white/10 dark:bg-[#151820]">
              <div className="flex items-center justify-between border-b border-amber-200/80 pb-2 dark:border-white/10">
                <div className="flex items-center gap-2">
                  <Scale className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                  <span className="font-bold text-slate-900 dark:text-white">
                    Official FOI Act 2011 Public Records Request Draft for {lga.name} LGA
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyFoi}
                  className="touch-press inline-flex items-center gap-1 rounded-lg bg-[#008751] px-2.5 py-1 text-xs font-bold text-white shadow-xs hover:bg-[#006b3f]"
                >
                  {copiedFoi ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedFoi ? 'Copied Letter!' : 'Copy Letter to Clipboard'}</span>
                </button>
              </div>

              <p className="mt-2 text-[11.5px] text-slate-600 dark:text-slate-400">
                Fill in your name and ward, print or paste into an email/letter, and deliver it to your Local Government Secretariat. Under Section 4 of the Freedom of Information Act 2011, the council has <strong>7 working days</strong> to provide records.
              </p>

              <pre className="font-mono-num mt-3 max-h-60 overflow-y-auto rounded-lg border border-slate-200 bg-white p-3 text-[11px] leading-relaxed text-slate-800 whitespace-pre-wrap dark:border-white/10 dark:bg-[#0c0e13] dark:text-slate-200">
                {foiLetterText}
              </pre>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
