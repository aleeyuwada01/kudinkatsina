import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Bot,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Filter,
  Globe,
  Pause,
  Play,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  Server,
  ShieldAlert,
  Sparkles,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { EChartsCoreOption } from 'echarts/core';
import { LEDGER_DATA } from '../data/ledgerData';
import { SITE_VISUALS } from '../data/projectVisuals';
import { type CurrencyMode, downloadTextFile } from '../utils/format';
import { useTheme } from '../components/ThemeContext';
import { getChartTokens } from '../utils/chartTheme';
import { EChartBox } from '../components/EChartBox';
import { SourcePills } from '../components/SourcePills';
import { haptics } from '../utils/haptics';

interface LiveFeedItem {
  id: string;
  title: string;
  publisher: string;
  tier: string;
  category: string;
  amounts: string[];
  has_amount: boolean;
  published_at: string;
  timestamp: number;
  url: string;
  feed_source: string;
}

interface FeedStatus {
  id: string;
  name: string;
  ok: boolean;
  count: number;
  latency_ms: number;
  error: string | null;
}

interface PortalStatus {
  id: string;
  name: string;
  url: string;
  purpose: string;
  status: 'online' | 'degraded' | 'unreachable' | 'offline';
  http_code: number | null;
  latency_ms: number;
  checked_at: string;
}

interface LiveFeedPayload {
  scraped_at: string;
  scraper_mode: string;
  total_items: number;
  items_with_amounts: number;
  feed_statuses: FeedStatus[];
  portals: PortalStatus[];
  items: LiveFeedItem[];
}

interface LiveTrackerTabProps {
  currencyMode: CurrencyMode;
  fxRate: number;
}

type RateUnit = 'sec' | 'hour' | 'day' | 'month';

const SEC_PER_YEAR = 365 * 86400;
const SEC_PER_9M = 273 * 86400;
const SEC_PER_3Y = 3 * SEC_PER_YEAR;

interface BurnStream {
  id: string;
  label: string;
  basis: string;
  ngnPerSec: number;
  accent: string;
  badgeClass: string;
  barClass: string;
  sourceIds: string[];
  detail: string;
}

function getWatSecondsSinceMidnight(): number {
  const now = new Date();
  // West Africa Time (Nigeria) is UTC+1 (no DST)
  const watMs = now.getTime() + 3600 * 1000;
  const watDate = new Date(watMs);
  return (
    watDate.getUTCHours() * 3600 +
    watDate.getUTCMinutes() * 60 +
    watDate.getUTCSeconds() +
    watDate.getUTCMilliseconds() / 1000
  );
}

function formatExactCurrency(ngnAmount: number, mode: CurrencyMode, fxRate: number): string {
  if (mode === 'USD_M') {
    const usd = ngnAmount / fxRate;
    if (Math.abs(usd) >= 1_000_000) return `$${(usd / 1_000_000).toFixed(2)}M`;
    if (Math.abs(usd) >= 1_000) return `$${usd.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
    return `$${usd.toFixed(2)}`;
  }
  if (Math.abs(ngnAmount) >= 1_000_000_000) {
    return `₦${(ngnAmount / 1_000_000_000).toFixed(mode === 'NGN_BN' ? 3 : 2)}B`;
  }
  if (Math.abs(ngnAmount) >= 1_000_000) {
    return `₦${(ngnAmount / 1_000_000).toFixed(2)}M`;
  }
  return `₦${Math.round(ngnAmount).toLocaleString('en-US')}`;
}

function formatDuration(sec: number): string {
  const total = Math.max(0, Math.floor(sec));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatRelativeTime(iso: string): string {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return 'Recent';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  const days = Math.floor(diffSec / 86400);
  if (days < 30) return `${days}d ago`;
  return new Date(ts).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
}

const CATEGORY_BADGES: Record<string, string> = {
  'Contracts & Projects': 'border-emerald-500/35 bg-emerald-500/12 text-[#006b3f] dark:text-emerald-300',
  'FAAC, Budgets & Debt': 'border-sky-500/35 bg-sky-500/12 text-sky-700 dark:text-sky-300',
  'Security & Frontline': 'border-rose-500/35 bg-rose-500/12 text-rose-700 dark:text-rose-300',
  'Travel & Overheads': 'border-amber-500/35 bg-amber-500/12 text-amber-800 dark:text-amber-300',
  'LGA & Grassroots': 'border-violet-500/35 bg-violet-500/12 text-violet-700 dark:text-violet-300',
  'Public Finance Watch': 'border-slate-400/35 bg-slate-500/10 text-slate-700 dark:text-slate-300',
};

export const LiveTrackerTab: React.FC<LiveTrackerTabProps> = ({ currencyMode, fxRate }) => {
  const { isDark } = useTheme();
  const c = getChartTokens(isDark);

  // Real-time burn-rate odometer state
  const [isRunning, setIsRunning] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [watSecToday, setWatSecToday] = useState(getWatSecondsSinceMidnight);
  const [rateUnit, setRateUnit] = useState<RateUnit>('sec');

  // Live scraper state
  const [payload, setPayload] = useState<LiveFeedPayload | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanSourceLabel, setScanSourceLabel] = useState<string>('Initializing live OSINT radar...');
  const [scanError, setScanError] = useState<string | null>(null);
  const [lastScanLatencyMs, setLastScanLatencyMs] = useState<number | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [countdownSec, setCountdownSec] = useState(300);
  const [showDiagnostics, setShowDiagnostics] = useState(false);

  // Feed filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [onlyWithAmounts, setOnlyWithAmounts] = useState(false);

  // Derived strictly from verified audited BPR actuals in LEDGER_DATA
  const burnStreams: BurnStream[] = useMemo(() => {
    const fy25 = LEDGER_DATA.fiscal_years.find((y) => y.year === '2025');
    const stateExp25Bn = fy25?.total_state_exp_actual ?? 482.41;
    const lgaFaac25Bn = fy25?.lga_faac_inflow ?? 208.6;
    const overheads25Bn = 38.37;
    const debtServ9m26Bn = 24.24;
    const securityCumBn = LEDGER_DATA.summary_kpis.security_cumulative_bn;
    const govTravelFy25Bn = 2.607;

    return [
      {
        id: 'state-exp',
        label: 'Total State Actual Outflow',
        basis: `FY2025 Primary BPR PDF (₦${stateExp25Bn.toFixed(2)}B / yr)`,
        ngnPerSec: (stateExp25Bn * 1e9) / SEC_PER_YEAR,
        accent: 'text-[#006b3f] dark:text-emerald-300',
        badgeClass: 'bg-emerald-500/15 text-[#006b3f] dark:text-emerald-300',
        barClass: 'bg-emerald-500',
        sourceIds: ['SRC-27', 'SRC-03'],
        detail: 'Combined state recurrent (₦139.85B) + capital (₦342.56B) execution pace from Q4 2025 BPR PDF.',
      },
      {
        id: 'lga-faac',
        label: '34-LGA Federal FAAC Inflow',
        basis: `FY2025 Exact 12-Mo FAAC (₦${lgaFaac25Bn.toFixed(2)}B / yr)`,
        ngnPerSec: (lgaFaac25Bn * 1e9) / SEC_PER_YEAR,
        accent: 'text-sky-700 dark:text-sky-300',
        badgeClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
        barClass: 'bg-sky-500',
        sourceIds: ['SRC-21', 'SRC-20'],
        detail: 'Exact verified Abuja statutory disbursements across all 34 Katsina LGAs (361 wards; 0/34 publish BPRs).',
      },
      {
        id: 'overheads',
        label: 'Statewide 2202 Overheads Burn',
        basis: 'FY2025 Primary BPR (₦38.37B · 83.1% exec)',
        ngnPerSec: (overheads25Bn * 1e9) / SEC_PER_YEAR,
        accent: 'text-amber-700 dark:text-amber-300',
        badgeClass: 'bg-amber-500/15 text-amber-800 dark:text-amber-300',
        barClass: 'bg-amber-500',
        sourceIds: ['SRC-27', 'SRC-03'],
        detail: 'Corrected NCOA Class 2202 Overheads (excludes debt charges & transfers; total Class 22 Other Rec = ₦76.11B).',
      },
      {
        id: 'debt-serv',
        label: 'Debt Servicing Outflow',
        basis: '9M 2026 Primary BPR (₦24.24B = 55.3% of IGR)',
        ngnPerSec: (debtServ9m26Bn * 1e9) / SEC_PER_9M,
        accent: 'text-rose-700 dark:text-rose-300',
        badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
        barClass: 'bg-rose-500',
        sourceIds: ['SRC-03', 'SRC-04', 'SRC-08'],
        detail: 'Actual interest & principal repayments absorbing over half of ₦43.82B 9M 2026 BPR Independent Revenue.',
      },
      {
        id: 'security',
        label: 'Security & KSCWC Spending',
        basis: `Disclosed ~36-Mo Cumulative (₦${securityCumBn.toFixed(2)}B)`,
        ngnPerSec: (securityCumBn * 1e9) / SEC_PER_3Y,
        accent: 'text-violet-700 dark:text-violet-300',
        badgeClass: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
        barClass: 'bg-violet-500',
        sourceIds: ['SRC-09', 'SRC-10'],
        detail: 'Community Watch Corps allowances, patrol Hilux fleet, APCs, motorcycles & logistics.',
      },
      {
        id: 'gov-travel',
        label: "H.E. Official Travel Outlay",
        basis: `FY2025 Primary BPR (₦${govTravelFy25Bn.toFixed(3)}B; 33m: ₦6.86B)`,
        ngnPerSec: (govTravelFy25Bn * 1e9) / SEC_PER_YEAR,
        accent: 'text-orange-700 dark:text-orange-300',
        badgeClass: 'bg-orange-500/15 text-orange-700 dark:text-orange-300',
        barClass: 'bg-orange-500',
        sourceIds: ['SRC-27', 'SRC-24', 'SRC-03'],
        detail: 'Primary Table 9 actuals: ₦1.909B local + ₦0.698B foreign travel in FY2025 (~₦7.14M/day; ₦6.86B across 33 mos).',
      },
    ];
  }, []);

  const combinedPublicFlowPerSec = burnStreams[0].ngnPerSec + burnStreams[1].ngnPerSec;

  // 100ms smooth odometer ticker
  useEffect(() => {
    if (!isRunning) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;
      setElapsedSec((prev) => prev + dt);
      setWatSecToday(getWatSecondsSinceMidnight());
    }, 100);
    return () => window.clearInterval(id);
  }, [isRunning]);

  // Fetch live scraped public OSINT feed (/api/live-feed -> fallback to /data/live_feed.json)
  const triggerLiveScan = useCallback(async (preferLiveApi: boolean, silent = false) => {
    setIsScanning(true);
    setScanError(null);
    const t0 = performance.now();
    try {
      if (preferLiveApi) {
        const res = await fetch('/api/live-feed', { cache: 'no-store' });
        if (res.ok) {
          const data: LiveFeedPayload = await res.json();
          if (data && Array.isArray(data.items) && data.items.length > 0) {
            setPayload(data);
            setScanSourceLabel(data.scraper_mode || 'Live Public OSINT API');
            setLastScanLatencyMs(Math.round(performance.now() - t0));
            if (!silent) haptics.success();
            setIsScanning(false);
            return;
          }
        }
      }
      // Fallback to automated GitHub Actions / local scraped JSON snapshot
      const snapRes = await fetch('/data/live_feed.json', { cache: 'no-store' });
      if (!snapRes.ok) throw new Error(`Snapshot HTTP ${snapRes.status}`);
      const snapData: LiveFeedPayload = await snapRes.json();
      setPayload(snapData);
      setScanSourceLabel(
        preferLiveApi
          ? 'Auto-Synced 6-Hour Bot Snapshot (Static Fallback)'
          : 'Auto-Synced 6-Hour OSINT Bot Snapshot (Click "Scan Live" for Real-Time Scrape)'
      );
      setLastScanLatencyMs(Math.round(performance.now() - t0));
      if (!silent) haptics.tap();
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Unable to reach public OSINT feeds.');
    } finally {
      setIsScanning(false);
    }
  }, []);

  // Load cached bot snapshot immediately on mount for instant sub-100ms render, then user or auto-refresh can live-scrape
  useEffect(() => {
    void triggerLiveScan(false, true);
  }, [triggerLiveScan]);

  // Optional 5-minute auto-scrape timer
  useEffect(() => {
    if (!autoRefresh) return;
    const timer = window.setInterval(() => {
      setCountdownSec((prev) => {
        if (prev <= 1) {
          void triggerLiveScan(true, true);
          return 300;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [autoRefresh, triggerLiveScan]);

  const categories = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of payload?.items || []) {
      counts[item.category] = (counts[item.category] || 0) + 1;
    }
    const ordered = [
      'Contracts & Projects',
      'FAAC, Budgets & Debt',
      'Security & Frontline',
      'Travel & Overheads',
      'LGA & Grassroots',
      'Public Finance Watch',
    ].filter((cat) => (counts[cat] || 0) > 0);
    return [{ name: 'All', count: payload?.items.length || 0 }, ...ordered.map((name) => ({ name, count: counts[name] }))];
  }, [payload]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (payload?.items || []).filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (onlyWithAmounts && !item.has_amount) return false;
      if (q) {
        const hay = `${item.title} ${item.publisher} ${item.category} ${item.amounts.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [payload, selectedCategory, onlyWithAmounts, searchQuery]);

  // ECharts option: Live Scraped Dispatches by Category (Total vs. With ₦/$ Amounts)
  const categoryChartOption: EChartsCoreOption = useMemo(() => {
    const catNames = [
      'FAAC, Budgets & Debt',
      'Contracts & Projects',
      'Security & Frontline',
      'LGA & Grassroots',
      'Travel & Overheads',
      'Public Finance Watch',
    ];
    const totals = catNames.map((cat) => (payload?.items || []).filter((i) => i.category === cat).length);
    const withMoney = catNames.map(
      (cat) => (payload?.items || []).filter((i) => i.category === cat && i.has_amount).length
    );

    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: c.tooltipBg,
        borderColor: c.tooltipBorder,
        textStyle: { color: c.tooltipText, fontSize: 12 },
      },
      legend: {
        top: 0,
        textStyle: { color: c.muted, fontSize: 11 },
      },
      grid: { left: 10, right: 18, top: 34, bottom: 10, containLabel: true },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: c.gridLine } },
        axisLabel: { color: c.muted, fontSize: 11 },
      },
      yAxis: {
        type: 'category',
        inverse: true,
        data: catNames.map((n) => n.replace(' & ', ' / ')),
        axisLine: { lineStyle: { color: c.axisLine } },
        axisLabel: { color: c.text, fontSize: 11, fontWeight: 600 },
      },
      series: [
        {
          name: 'Total Dispatches',
          type: 'bar',
          barMaxWidth: 14,
          itemStyle: { color: c.sky, borderRadius: [0, 5, 5, 0] },
          data: totals,
        },
        {
          name: 'With Explicit ₦/$ Amounts',
          type: 'bar',
          barMaxWidth: 14,
          itemStyle: { color: c.naijaBright, borderRadius: [0, 5, 5, 0] },
          data: withMoney,
        },
      ],
    };
  }, [payload, c]);

  const rateMultiplier = rateUnit === 'sec' ? 1 : rateUnit === 'hour' ? 3600 : rateUnit === 'day' ? 86400 : 86400 * 30;
  const rateSuffix = rateUnit === 'sec' ? '/sec' : rateUnit === 'hour' ? '/hr' : rateUnit === 'day' ? '/day' : '/mo';

  const onlinePortalsCount = (payload?.portals || []).filter((p) => p.status === 'online').length;
  const totalPortalsCount = payload?.portals.length || 5;

  return (
    <div className="animate-tab-in space-y-6">
      {/* HERO RADAR COMMAND BANNER */}
      <section className="relative overflow-hidden rounded-3xl border border-emerald-500/30 bg-[#041d15] p-5 text-white shadow-lg sm:p-6">
        <img
          src={SITE_VISUALS.transparencyBg}
          alt="Emerald civic telemetry and live open-data radar backdrop"
          loading="lazy"
          decoding="async"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-50"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#03150e]/92 via-[#042117]/82 to-[#062d20]/88" />

        <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="space-y-2.5">
            <div className="inline-flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3 py-1 text-[11px] font-bold tracking-wide text-emerald-200">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                </span>
                LIVE PUBLIC OSINT RADAR
              </span>
              <span className="rounded-full border border-white/15 bg-black/40 px-2.5 py-1 font-mono-num text-[10.5px] font-semibold text-emerald-100/90 backdrop-blur-sm">
                @ElonJet-Style Automated Public Bot
              </span>
            </div>

            <h1 className="font-editorial text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Real-Time Katsina Spending Odometer &amp; Live Public Feed Scraper
            </h1>

            <p className="max-w-3xl text-xs leading-relaxed text-emerald-50/85 sm:text-sm">
              Inspired by automated open-source trackers that monitor public telemetry in real time, this radar combines{' '}
              <strong className="text-white">live per-second spending run-rates</strong> (derived mathematically from audited Katsina BPR actuals) with an{' '}
              <strong className="text-white">automated public RSS &amp; portal scraper</strong> scanning official briefings, SolaceBase audits, FAAC alerts, and national press dispatches.
            </p>
          </div>

          {/* Action Controls */}
          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={isScanning}
              onClick={() => {
                haptics.select();
                setCountdownSec(300);
                void triggerLiveScan(true, false);
              }}
              className="touch-press inline-flex items-center gap-2 rounded-2xl bg-[#008751] px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-950/30 transition hover:bg-[#006b3f] disabled:opacity-60 dark:bg-gradient-to-r dark:from-[#00a862] dark:to-[#007a47]"
            >
              <RefreshCw className={`h-4 w-4 ${isScanning ? 'animate-spin' : ''}`} />
              <span>{isScanning ? 'Scraping Live Feeds...' : 'Scan Live Public Feeds Now'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                haptics.tap();
                setAutoRefresh((prev) => {
                  const next = !prev;
                  if (next) setCountdownSec(300);
                  return next;
                });
              }}
              className={`touch-press inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-2.5 text-xs font-bold transition ${
                autoRefresh
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-[#006b3f] dark:text-emerald-300'
                  : 'border-emerald-200 bg-emerald-50/70 text-slate-700 dark:border-white/[0.09] dark:bg-[#161922] dark:text-slate-300'
              }`}
            >
              <Radio className={`h-3.5 w-3.5 ${autoRefresh ? 'animate-pulse text-emerald-500' : ''}`} />
              <span>{autoRefresh ? `Auto-Scan ${Math.floor(countdownSec / 60)}:${String(countdownSec % 60).padStart(2, '0')}` : 'Auto-Scan: Off'}</span>
            </button>

            {payload && (
              <button
                type="button"
                onClick={() => {
                  haptics.success();
                  downloadTextFile(
                    `kudinkatsina_live_feed_${new Date().toISOString().slice(0, 10)}.json`,
                    JSON.stringify(payload, null, 2),
                    'application/json'
                  );
                }}
                title="Download current scraped live JSON"
                className="touch-press inline-flex items-center gap-1.5 rounded-2xl border border-emerald-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:border-[#008751] dark:border-white/[0.09] dark:bg-[#161922] dark:text-slate-300"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">JSON</span>
              </button>
            )}
          </div>
        </div>

        {/* Status Meta Ribbon */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-emerald-200/70 pt-3.5 text-[11px] dark:border-white/[0.09]">
          <div className="flex flex-wrap items-center gap-3 text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Bot className="h-3.5 w-3.5 text-[#008751] dark:text-emerald-400" />
              {scanSourceLabel}
            </span>
            {payload?.scraped_at && (
              <span className="inline-flex items-center gap-1 font-mono-num text-slate-500 dark:text-slate-400">
                <Clock className="h-3 w-3" />
                Last Scraped: {new Date(payload.scraped_at).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' })}
              </span>
            )}
            {lastScanLatencyMs !== null && (
              <span className="rounded-md bg-emerald-500/10 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-[#006b3f] dark:text-emerald-300">
                {lastScanLatencyMs}ms
              </span>
            )}
          </div>

          <div className="inline-flex items-center gap-1.5 text-[10.5px] font-medium text-amber-800 dark:text-amber-300/90">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
            <span>
              <strong>OSINT Method Note:</strong> Counters below are <em>modeled linear run-rates</em> derived from audited BPR actuals — not a live government bank feed (no public real-time TSA ledger is published online; see SRC-02 &amp; SRC-11).
            </span>
          </div>
        </div>
      </section>

      {/* SECTION 1: REAL-TIME PUBLIC MONEY BURN-RATE ODOMETER */}
      <section className="civic-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#008751] dark:text-emerald-400">
              <Activity className="h-3.5 w-3.5" />
              Real-Time Modeled Burn-Rate Odometer
            </div>
            <h2 className="font-editorial mt-0.5 text-xl font-extrabold text-slate-900 sm:text-2xl dark:text-white">
              Every Second of Verified Katsina Public Money Flow
            </h2>
          </div>

          {/* Clock Controls & Rate Unit Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-xl border border-emerald-200 bg-emerald-50/80 p-0.5 text-[11px] dark:border-white/[0.09] dark:bg-[#161922]">
              {(
                [
                  ['sec', '/sec'],
                  ['hour', '/hr'],
                  ['day', '/day'],
                  ['month', '/mo'],
                ] as const
              ).map(([u, lbl]) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => {
                    haptics.tap();
                    setRateUnit(u);
                  }}
                  className={`font-mono-num rounded-lg px-2.5 py-1 font-bold transition ${
                    rateUnit === u
                      ? 'bg-[#008751] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                haptics.tap();
                setIsRunning((r) => !r);
              }}
              className="touch-press inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-[#008751] dark:border-white/[0.09] dark:bg-[#161922] dark:text-slate-300"
            >
              {isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{isRunning ? 'Pause' : 'Resume'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                haptics.tap();
                setElapsedSec(0);
              }}
              title="Reset session timer"
              className="touch-press inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:border-[#008751] dark:border-white/[0.09] dark:bg-[#161922] dark:text-emerald-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Hero Dual Odometer Bar */}
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-[#008751]/10 via-emerald-500/5 to-transparent p-4 dark:from-white/[0.06] dark:via-[#14171f] dark:to-[#0c0e13]">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#006b3f] dark:text-emerald-300">
              <span>Est. Combined Public Flow (Since You Opened Page)</span>
              <span className="font-mono-num rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10.5px]">
                ⏱ {formatDuration(elapsedSec)}
              </span>
            </div>
            <div className="font-mono-num mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              {formatExactCurrency(combinedPublicFlowPerSec * elapsedSec, currencyMode, fxRate)}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
              <span>
                Pace: <strong className="font-mono-num text-[#006b3f] dark:text-emerald-300">{formatExactCurrency(combinedPublicFlowPerSec * rateMultiplier, currencyMode, fxRate)}{rateSuffix}</strong> (State Actuals + 34-LGA FAAC)
              </span>
              <SourcePills ids={['SRC-03', 'SRC-21']} compact />
            </div>
          </div>

          <div className="rounded-2xl border border-sky-500/25 bg-gradient-to-br from-sky-500/10 via-sky-500/4 to-transparent p-4 dark:from-sky-500/14 dark:via-[#14171f] dark:to-[#0c0e13]">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
              <span>Est. Combined Flow Today (Since 00:00 WAT)</span>
              <span className="font-mono-num rounded-md bg-sky-500/15 px-2 py-0.5 text-[10.5px]">
                NG Time · {formatDuration(watSecToday)}
              </span>
            </div>
            <div className="font-mono-num mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              {formatExactCurrency(combinedPublicFlowPerSec * watSecToday, currencyMode, fxRate)}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
              <span>
                24-Hour Modeled Average:{' '}
                <strong className="font-mono-num text-sky-700 dark:text-sky-300">
                  {formatExactCurrency(combinedPublicFlowPerSec * 86400, currencyMode, fxRate)}/day
                </strong>
              </span>
              <span className="text-[10px] opacity-80">Linear BPR actuals pro-rata</span>
            </div>
          </div>
        </div>

        {/* 6 Live Telemetry Cards */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {burnStreams.map((stream) => {
            const sinceOpen = stream.ngnPerSec * elapsedSec;
            const rateDisplay = stream.ngnPerSec * rateMultiplier;
            const sharePct = Math.min(100, (stream.ngnPerSec / burnStreams[0].ngnPerSec) * 100);
            return (
              <div
                key={stream.id}
                className="rounded-2xl border border-emerald-200/80 bg-[#f8fcfa] p-4 transition hover:border-[#008751]/60 dark:border-white/[0.09] dark:bg-[#161922] dark:hover:border-white/25"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white">{stream.label}</div>
                    <div className="mt-0.5 text-[10.5px] font-medium text-slate-500 dark:text-slate-400">
                      {stream.basis}
                    </div>
                  </div>
                  <span className={`font-mono-num shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-bold ${stream.badgeClass}`}>
                    {formatExactCurrency(rateDisplay, currencyMode, fxRate)}
                    {rateSuffix}
                  </span>
                </div>

                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-400">
                      Since Opening Page
                    </div>
                    <div className={`font-mono-num text-xl font-extrabold ${stream.accent}`}>
                      {formatExactCurrency(sinceOpen, currencyMode, fxRate)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-400">
                      Today (WAT)
                    </div>
                    <div className="font-mono-num text-xs font-bold text-slate-700 dark:text-slate-100">
                      {formatExactCurrency(stream.ngnPerSec * watSecToday, currencyMode, fxRate)}
                    </div>
                  </div>
                </div>

                {/* Proportional velocity bar */}
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-emerald-950/10 dark:bg-[#161922]">
                  <div className={`h-full rounded-full ${stream.barClass} transition-all`} style={{ width: `${Math.max(4, sharePct)}%` }} />
                </div>

                <p className="mt-2.5 text-[11px] leading-snug text-slate-600 dark:text-slate-200">{stream.detail}</p>

                <div className="mt-2.5 flex items-center justify-between border-t border-emerald-200/60 pt-2 dark:border-white/[0.09]">
                  <SourcePills ids={stream.sourceIds} compact />
                  <span className="font-mono-num text-[10px] text-slate-400 dark:text-slate-400">
                    {formatExactCurrency(stream.ngnPerSec * 86400, currencyMode, fxRate)}/day
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 2: MONITORED PUBLIC PORTALS RADAR STRIP */}
      <section className="civic-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#008751] dark:text-emerald-400">
              <Globe className="h-3.5 w-3.5" />
              Monitored Public Transparency Portals
            </div>
            <h2 className="font-editorial mt-0.5 text-lg font-extrabold text-slate-900 sm:text-xl dark:text-white">
              Live Portal Uptime & Open-Data Source Health ({onlinePortalsCount}/{totalPortalsCount} Online)
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              haptics.tap();
              setShowDiagnostics((s) => !s);
            }}
            className="touch-press inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-[11px] font-bold text-[#006b3f] dark:border-white/[0.09] dark:bg-[#161922] dark:text-emerald-300"
          >
            <Server className="h-3.5 w-3.5" />
            <span>{showDiagnostics ? 'Hide RSS Feed Diagnostics' : 'Show 5 RSS Feed Diagnostics'}</span>
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {(payload?.portals || []).map((portal) => {
            const isOnline = portal.status === 'online';
            const isDegraded = portal.status === 'degraded';
            return (
              <a
                key={portal.id}
                href={portal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="touch-press group flex flex-col justify-between rounded-2xl border border-emerald-200/80 bg-[#f8fcfa] p-3.5 transition hover:border-[#008751] dark:border-white/[0.09] dark:bg-[#161922] dark:hover:border-white/25"
              >
                <div>
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                        isOnline
                          ? 'bg-emerald-500/15 text-[#006b3f] dark:text-emerald-300'
                          : isDegraded
                            ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {isOnline ? <Wifi className="h-2.5 w-2.5" /> : <WifiOff className="h-2.5 w-2.5" />}
                      {portal.status}
                    </span>
                    <span className="font-mono-num text-[10px] text-slate-400 dark:text-slate-400">
                      {portal.latency_ms}ms
                    </span>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-1 text-xs font-extrabold text-slate-900 group-hover:text-[#008751] dark:text-white dark:group-hover:text-emerald-300">
                    <span className="truncate">{portal.name}</span>
                    <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
                  </div>
                  <p className="mt-1 text-[10.5px] leading-snug text-slate-500 dark:text-slate-400">{portal.purpose}</p>
                </div>

                <div className="mt-2.5 flex items-center justify-between border-t border-emerald-200/60 pt-2 font-mono-num text-[10px] text-slate-400 dark:border-white/[0.09] dark:text-slate-400">
                  <span className="truncate">{portal.url.replace('https://', '')}</span>
                  <span>{portal.http_code ? `HTTP ${portal.http_code}` : 'Timeout'}</span>
                </div>
              </a>
            );
          })}
        </div>

        {/* Optional expandable RSS scraper diagnostics */}
        {showDiagnostics && payload?.feed_statuses && (
          <div className="mt-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-3.5 dark:border-white/[0.09] dark:bg-[#0e1016]">
            <div className="mb-2 text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Active Sanctioned Public RSS Queries ({payload.feed_statuses.length} Feeds)
            </div>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
              {payload.feed_statuses.map((fs) => (
                <div
                  key={fs.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200/70 bg-white px-3 py-2 text-[11px] dark:border-white/[0.09] dark:bg-[#161922]"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 ${fs.ok ? 'text-emerald-500' : 'text-rose-500'}`} />
                    <span className="truncate font-semibold text-slate-800 dark:text-slate-100">{fs.name}</span>
                  </div>
                  <span className="font-mono-num shrink-0 text-[10.5px] font-bold text-[#006b3f] dark:text-emerald-300">
                    {fs.count} items · {fs.latency_ms}ms
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* SECTION 3: LIVE SCRAPED PUBLIC DISPATCHES STREAM + ANALYTICS SIDEBAR */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Main 2-col Feed */}
        <div className="civic-card rounded-3xl p-5 sm:p-6 xl:col-span-2">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#008751] dark:text-emerald-400">
                <Sparkles className="h-3.5 w-3.5" />
                Live Scraped Public OSINT Wire
              </div>
              <h2 className="font-editorial mt-0.5 text-xl font-extrabold text-slate-900 dark:text-white">
                Latest Katsina Spending, Budget, FAAC & Security Dispatches
              </h2>
            </div>

            <div className="flex items-center gap-2 font-mono-num text-xs">
              <span className="rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-bold text-[#006b3f] dark:border-white/[0.09] dark:bg-emerald-500/12 dark:text-emerald-300">
                {filteredItems.length} shown
              </span>
              <span className="rounded-xl border border-amber-500/30 bg-amber-500/12 px-2.5 py-1 font-bold text-amber-800 dark:text-amber-300">
                {payload?.items_with_amounts ?? 0} with ₦/$ figures
              </span>
            </div>
          </div>

          {/* Search & Toggle Row */}
          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-400" />
              <input
                id="live-tracker-search"
                name="liveTrackerSearch"
                aria-label="Filter live headlines and spending"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter live headlines, publishers, LGA names, or Naira figures (e.g. N828bn, debt, IGR)..."
                className="w-full rounded-2xl border border-emerald-200 bg-[#f8fcfa] py-2.5 pr-4 pl-10 text-xs font-medium text-slate-900 placeholder-slate-400 focus:border-[#008751] focus:outline-none dark:border-white/[0.09] dark:bg-[#161922] dark:text-white dark:placeholder-slate-500"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                haptics.tap();
                setOnlyWithAmounts((v) => !v);
              }}
              className={`touch-press inline-flex shrink-0 items-center justify-center gap-1.5 rounded-2xl border px-3.5 py-2.5 text-xs font-bold transition ${
                onlyWithAmounts
                  ? 'border-[#008751] bg-[#008751] text-white shadow-sm'
                  : 'border-emerald-200 bg-white text-slate-700 hover:border-[#008751] dark:border-white/[0.09] dark:bg-[#161922] dark:text-slate-300'
              }`}
            >
              <Filter className="h-3.5 w-3.5" />
              <span>Only With ₦ / $ Amounts</span>
            </button>
          </div>

          {/* Category Filter Chips */}
          <div className="no-scrollbar mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
            {categories.map((cat) => {
              const active = selectedCategory === cat.name;
              return (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => {
                    haptics.tap();
                    setSelectedCategory(cat.name);
                  }}
                  className={`touch-press inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
                    active
                      ? 'bg-[#008751] text-white shadow-xs'
                      : 'border border-emerald-200/80 bg-[#f8fcfa] text-slate-600 hover:border-[#008751] dark:border-white/[0.09] dark:bg-[#161922] dark:text-slate-400'
                  }`}
                >
                  <span>{cat.name}</span>
                  <span
                    className={`font-mono-num rounded-md px-1.5 py-0.2 text-[10px] ${
                      active ? 'bg-white/20 text-white' : 'bg-emerald-500/10 text-[#006b3f] dark:text-emerald-300'
                    }`}
                  >
                    {cat.count}
                  </span>
                </button>
              );
            })}
          </div>

          {scanError && (
            <div className="mt-4 rounded-2xl border border-rose-500/35 bg-rose-500/10 p-3.5 text-xs text-rose-700 dark:text-rose-300">
              <strong>Live Scan Notice:</strong> {scanError}
            </div>
          )}

          {/* Dispatches List */}
          <div className="mt-4 max-h-[680px] space-y-2.5 overflow-y-auto pr-1">
            {filteredItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-emerald-300/70 p-8 text-center text-xs text-slate-500 dark:border-white/[0.09] dark:text-slate-400">
                {isScanning
                  ? 'Scanning sanctioned public OSINT RSS feeds...'
                  : 'No live dispatches match your current search or filter. Try clearing the search box or clicking "Scan Live Public Feeds Now".'}
              </div>
            ) : (
              filteredItems.map((item) => (
                <article
                  key={item.id}
                  className="group rounded-2xl border border-emerald-200/80 bg-[#f8fcfa] p-4 transition hover:border-[#008751] dark:border-white/[0.09] dark:bg-[#161922] dark:hover:border-white/25"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-md border px-2 py-0.5 font-bold ${
                          CATEGORY_BADGES[item.category] || CATEGORY_BADGES['Public Finance Watch']
                        }`}
                      >
                        {item.category}
                      </span>
                      <span className="font-bold text-slate-700 dark:text-slate-100">{item.publisher}</span>
                      <span className="text-slate-400 dark:text-slate-400">·</span>
                      <span className="text-slate-500 dark:text-slate-400">{item.tier}</span>
                    </div>

                    <span className="font-mono-num text-slate-500 dark:text-slate-400">
                      {formatRelativeTime(item.published_at)}
                    </span>
                  </div>

                  <h3 className="mt-2 text-sm font-bold leading-snug text-slate-900 group-hover:text-[#006b3f] dark:text-white dark:group-hover:text-emerald-300">
                    {item.title}
                  </h3>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.amounts.length > 0 ? (
                        item.amounts.map((amt, idx) => (
                          <span
                            key={`${item.id}-amt-${idx}`}
                            className="font-mono-num inline-flex items-center rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-extrabold text-[#005c37] dark:text-emerald-300"
                          >
                            {amt}
                          </span>
                        ))
                      ) : (
                        <span className="text-[10.5px] text-slate-400 dark:text-slate-400">
                          Policy / Governance / Security Alert
                        </span>
                      )}
                    </div>

                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => haptics.tap()}
                      className="touch-press inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[#006b3f] transition hover:border-[#008751] hover:bg-emerald-50 dark:border-white/[0.09] dark:bg-[#0c0e13] dark:text-emerald-300 dark:hover:bg-white/[0.08]"
                    >
                      <span>Verify Article</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>

        {/* Right Sidebar: Live Analytics Chart + Bot Architecture */}
        <div className="space-y-6">
          <div className="civic-card rounded-3xl p-5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#008751] dark:text-emerald-400">
              Live Scrape Telemetry
            </div>
            <h3 className="font-editorial mt-0.5 text-lg font-extrabold text-slate-900 dark:text-white">
              Dispatches by Topic & Naira/USD Extraction
            </h3>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Automatically parsed from the active live public RSS scan above.
            </p>
            <div className="mt-3">
              <EChartBox option={categoryChartOption} height={265} />
            </div>
          </div>

          <div className="civic-card rounded-3xl p-5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#008751] dark:text-emerald-400">
              <Bot className="h-3.5 w-3.5" />
              How This Automated Bot Works
            </div>
            <h3 className="font-editorial mt-0.5 text-lg font-extrabold text-slate-900 dark:text-white">
              3-Layer Open-Source Scraping Pipeline
            </h3>

            <ol className="mt-3.5 space-y-3 text-xs text-slate-600 dark:text-slate-200">
              <li className="rounded-2xl border border-emerald-200/70 bg-[#f8fcfa] p-3 dark:border-white/[0.09] dark:bg-[#161922]">
                <div className="font-bold text-slate-900 dark:text-white">1. On-Demand Live Serverless Scraper</div>
                <p className="mt-0.5 text-[11px] leading-relaxed">
                  Clicking <strong>Scan Live Public Feeds Now</strong> calls <code className="font-mono-num text-[#006b3f] dark:text-emerald-300">/api/live-feed</code> (Vercel Serverless Function & local Vite middleware), querying 5 public OSINT RSS feeds & pinging 5 transparency portals live.
                </p>
              </li>

              <li className="rounded-2xl border border-emerald-200/70 bg-[#f8fcfa] p-3 dark:border-white/[0.09] dark:bg-[#161922]">
                <div className="font-bold text-slate-900 dark:text-white">2. Autonomous 6-Hour GitHub Actions Bot</div>
                <p className="mt-0.5 text-[11px] leading-relaxed">
                  Every 6 hours (<code className="font-mono-num text-[#006b3f] dark:text-emerald-300">0 */6 * * *</code>), GitHub Actions runs <code className="font-mono-num text-[#006b3f] dark:text-emerald-300">scripts/scrape_live_feeds.py</code> and auto-commits fresh dispatches to <code className="font-mono-num text-[#006b3f] dark:text-emerald-300">public/data/live_feed.json</code>.
                </p>
              </li>

              <li className="rounded-2xl border border-emerald-200/70 bg-[#f8fcfa] p-3 dark:border-white/[0.09] dark:bg-[#161922]">
                <div className="font-bold text-slate-900 dark:text-white">3. Strict Sanctioned OSINT Boundaries</div>
                <p className="mt-0.5 text-[11px] leading-relaxed">
                  Reads strictly public RSS feeds and public HTTP status headers — never bypasses logins, paywalls, or CAPTCHAs, and never fabricates alerts or private bank balances.
                </p>
              </li>
            </ol>
          </div>
        </div>
      </section>
    </div>
  );
};
