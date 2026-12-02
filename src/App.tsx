import React, { Suspense, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Calculator,
  CalendarClock,
  Compass,
  Database,
  FileSearch,
  Gamepad2,
  Info,
  Landmark,
  Map,
  Menu,
  MessageSquareText,
  Moon,
  Palette,
  Plane,
  Puzzle,
  Radio,
  ShieldAlert,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { LEDGER_DATA } from './data/ledgerData';
import { useInecCountdown } from './hooks/useInecCountdown';
import { lgaFromUrl, setMyLgaName } from './hooks/useMyLga';
import { type CurrencyMode, formatMoneyBn } from './utils/format';
import { ThemeProvider, useTheme } from './components/ThemeContext';
import { SourceProvider } from './components/SourceContext';
import { TabContentSkeleton, TopProgressBar } from './components/LoadingSkeleton';
import { PurposeModal, PURPOSE_SEEN_KEY } from './components/PurposeModal';
import { HadithOpeningModal, HADITH_SEEN_SESSION_KEY } from './components/HadithOpeningModal';
import { FearItselfTagline } from './components/FearItselfTagline';
import { LegalProtectionBanner } from './components/LegalProtectionBanner';
import { haptics, initGlobalMobileHaptics } from './utils/haptics';
import { fdrAudioManager, useFdrAudio } from './utils/fdrAudio';
import { gameAudio, useGameAudioState } from './utils/gameAudio';
import { trackEvent } from './utils/tracker';
import { trySilentGpsRefresh } from './utils/geoPrecision';
import { SimpleGuideTab } from './views/SimpleGuideTab';
import { AlternateRealityTab } from './views/AlternateRealityTab';
import { DailyDecideTab } from './views/DailyDecideTab';
import { ShareCardsTab } from './views/ShareCardsTab';
import { LiveTrackerTab } from './views/LiveTrackerTab';
import { AiChatTab } from './views/AiChatTab';
import { OverviewTab } from './views/OverviewTab';
import { FiscalDebtTab } from './views/FiscalDebtTab';
import { ExecutiveTravelTab } from './views/ExecutiveTravelTab';
import { SecurityTab } from './views/SecurityTab';
import { ProjectsTab } from './views/ProjectsTab';
import { LgaExplorerTab } from './views/LgaExplorerTab';
import { BenchmarkTab } from './views/BenchmarkTab';
import { TransparencySourcesTab } from './views/TransparencySourcesTab';

const FeynmanGameTab = React.lazy(() => import('./views/FeynmanGameTab'));
const CivicCartoonsTab = React.lazy(() => import('./views/CivicCartoonsTab'));
const AdminAnalyticsView = React.lazy(() => import('./views/AdminAnalyticsView'));

type TabId =
  | 'simple'
  | 'alternate'
  | 'learn'
  | 'cartoons'
  | 'decide'
  | 'cards'
  | 'lgas'
  | 'chat'
  | 'live'
  | 'overview'
  | 'fiscal'
  | 'travels'
  | 'security'
  | 'projects'
  | 'benchmarks'
  | 'transparency';

interface TabMeta {
  id: TabId;
  label: string;
  shortLabel: string;
  desc: string;
  group: 'primary' | 'audits';
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  isLive?: boolean;
}

const MOBILE_PRIMARY_TABS: TabId[] = ['simple', 'decide', 'lgas', 'chat'];
const MOBILE_MORE_TABS: TabId[] = [
  'alternate',
  'learn',
  'cartoons',
  'cards',
  'projects',
  'live',
  'overview',
  'fiscal',
  'travels',
  'security',
  'benchmarks',
  'transparency',
];

const Shell: React.FC = () => {
  const { isDark, setThemeMode } = useTheme();
  const audioState = useGameAudioState();
  const fdrState = useFdrAudio();
  const isGlobalSoundActive = audioState.globalEnabled || fdrState.isPlaying;
  const [activeTab, setActiveTab] = useState<TabId>('simple');
  const [currencyMode, setCurrencyMode] = useState<CurrencyMode>('NGN_BN');
  const [fxRate, setFxRate] = useState<number>(LEDGER_DATA.metadata.default_fx_ngn_per_usd);
  const [projectSearchSeed, setProjectSearchSeed] = useState('');
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [navPulseKey, setNavPulseKey] = useState(1);
  const [navLoading, setNavLoading] = useState(true);
  const [tabSkeleton, setTabSkeleton] = useState<'default' | 'map' | null>(null);
  const [isEagleEyeRoute, setIsEagleEyeRoute] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.location.pathname.startsWith('/eagle-eye') ||
      new URLSearchParams(window.location.search).get('admin') === 'eagle-eye'
    );
  });
  const [hadithOpen, setHadithOpen] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(HADITH_SEEN_SESSION_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [purposeOpen, setPurposeOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem(PURPOSE_SEEN_KEY) !== '1';
    } catch {
      return true;
    }
  });

  const daysToGov = useInecCountdown('governorship', 60_000).totalDaysLeft;

  // Close mobile bottom sheet on Escape
  useEffect(() => {
    if (!moreSheetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreSheetOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moreSheetOpen]);

  // Initial natural top-bar shimmer on app mount + global mobile touch haptics
  useEffect(() => {
    const cleanupHaptics = initGlobalMobileHaptics();
    const t = window.setTimeout(() => setNavLoading(false), 440);
    return () => {
      cleanupHaptics();
      window.clearTimeout(t);
    };
  }, []);

  // Track initial landing page view (skip hidden admin route), run 2-play 1933 FDR intro, then hand off cleanly to soft global soundtrack
  useEffect(() => {
    if (isEagleEyeRoute) return;
    fdrAudioManager.initAutoplay();
    gameAudio.initGlobalAmbient();
    const fromUrl = lgaFromUrl();
    trySilentGpsRefresh().finally(() => {
      trackEvent('page_view', 'simple', fromUrl ? `LGA deep-link: ${fromUrl.name}` : 'Home landing');
    });
  }, [isEagleEyeRoute]);

  // Handle direct LGA deep links (/lga/:slug or ?lga=:slug)
  useEffect(() => {
    const fromUrl = lgaFromUrl();
    if (fromUrl) {
      setMyLgaName(fromUrl.name);
      setActiveTab('simple');
      setPurposeOpen(false);
      setTimeout(() => {
        const el = document.getElementById('check-my-lga');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 350);
    }
  }, []);

  const allTabs: TabMeta[] = useMemo(
    () => [
      { id: 'simple', label: 'Overview', shortLabel: 'Home', desc: '3D globe, key statistics & plain ₦100 guide', group: 'primary', icon: Sparkles },
      { id: 'alternate', label: 'Alternate Reality', shortLabel: 'What If', desc: '2023→2027 non-partisan 7-sector allocation model: security, solar, clinics & schools', group: 'primary', icon: Compass, badge: 'NEW' },
      { id: 'learn', label: 'Learn A–Z (3D)', shortLabel: 'Learn 3D', desc: 'Interactive 3D Money Road game & Feynman A–Z guide', group: 'primary', icon: Gamepad2, badge: '3D' },
      { id: 'cartoons', label: 'Civic Cartoons', shortLabel: 'Cartoons', desc: 'AI Northern Nigerian editorial caricatures (2 free/day)', group: 'primary', icon: Palette, badge: 'AI' },
      { id: 'decide', label: 'Daily Decide', shortLabel: 'Decide', desc: `${daysToGov} daily INEC election countdown posters`, group: 'primary', icon: CalendarClock, badge: `${daysToGov}d` },
      { id: 'cards', label: 'Share Cards', shortLabel: 'Cards', desc: '111+ verified Did You Know PNG puzzle cards', group: 'primary', icon: Puzzle, badge: '111' },
      { id: 'lgas', label: '34-LGA Map', shortLabel: 'Map', desc: 'Real Katsina ADM1/ADM2 borders & 31-month FAAC', group: 'primary', icon: Map, badge: '34' },
      { id: 'chat', label: 'Ask AI (HA/EN)', shortLabel: 'Ask AI', desc: 'Bilingual Hausa & English Gemini analyst', group: 'primary', icon: MessageSquareText },
      { id: 'live', label: 'Live Radar', shortLabel: 'Live', desc: 'Modeled BPR run-rate & live OSINT RSS wire', group: 'primary', icon: Radio, isLive: true },
      { id: 'overview', label: 'Money Flow', shortLabel: 'Money', desc: 'Sankey diagram & capital disclosure treemap', group: 'audits', icon: Activity },
      { id: 'fiscal', label: 'Budgets & FAAC', shortLabel: 'Budgets', desc: '2023–2026 budgets & monthly Abuja FAAC', group: 'audits', icon: Landmark },
      { id: 'travels', label: 'Travels & Overheads', shortLabel: 'Travels', desc: 'Governor travel, catering, vehicles & lodges', group: 'audits', icon: Plane },
      { id: 'security', label: 'Security Audit', shortLabel: 'Security', desc: '₦36.87B security spend, fleet & frontline data', group: 'audits', icon: ShieldAlert },
      { id: 'projects', label: 'Projects (?)', shortLabel: 'Projects', desc: `26 audited projects · ${LEDGER_DATA.summary_kpis.cost_discrepancy_projects_count} cost flags & ${LEDGER_DATA.summary_kpis.open_questions_count} questions`, group: 'audits', icon: FileSearch, badge: `${LEDGER_DATA.summary_kpis.open_questions_count}?` },
      { id: 'benchmarks', label: 'Cost Simulator', shortLabel: 'Costs', desc: 'Road ₦/km & high-cost benchmark simulator', group: 'audits', icon: Calculator },
      { id: 'transparency', label: 'TSA & Sources', shortLabel: 'Sources', desc: `Forensic audit, BudgIT SFTL (44/54) & ${LEDGER_DATA.summary_kpis.total_sources} direct sources`, group: 'audits', icon: Database },
    ],
    [daysToGov]
  );

  const selectTab = (tab: TabId) => {
    haptics.tap();
    if (tab !== activeTab) {
      setNavPulseKey((k) => k + 1);
      setNavLoading(true);
      const heavyDataTabs: TabId[] = ['lgas', 'overview', 'fiscal', 'projects', 'benchmarks', 'security', 'travels', 'live', 'transparency'];
      if (heavyDataTabs.includes(tab)) {
        setTabSkeleton(tab === 'lgas' ? 'map' : 'default');
        window.setTimeout(() => setTabSkeleton(null), 170);
      } else {
        setTabSkeleton(null);
      }
      window.setTimeout(() => setNavLoading(false), 430);
    }
    setActiveTab(tab);
    setMoreSheetOpen(false);
    trackEvent('tab_switch', tab, tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFilterProjectsByLga = (lgaName: string) => {
    setProjectSearchSeed(lgaName);
    selectTab('projects');
  };

  const cycleCurrencyMobile = () => {
    haptics.tap();
    setCurrencyMode((prev) => (prev === 'NGN_BN' ? 'NGN_M' : prev === 'NGN_M' ? 'USD_M' : 'NGN_BN'));
  };

  const isMoreTabActive = MOBILE_MORE_TABS.includes(activeTab);
  const activeTabMeta = allTabs.find((t) => t.id === activeTab)!;
  const primaryTabs = allTabs.filter((t) => t.group === 'primary');
  const auditTabs = allTabs.filter((t) => t.group === 'audits');

  // Hidden Eagle Eye Real-Time Visitor Analytics Route (/eagle-eye)
  if (isEagleEyeRoute) {
    return (
      <Suspense fallback={<TabContentSkeleton variant="admin" label="Loading Eagle Eye Telemetry…" />}>
        <AdminAnalyticsView
          onExit={() => {
            window.history.pushState({}, '', '/');
            setIsEagleEyeRoute(false);
          }}
        />
      </Suspense>
    );
  }

  return (
    <div className="bg-naija-canvas min-h-screen text-slate-900 dark:text-slate-100">
      {/* Slim Authentic Nigerian Flag Hairline (2px) + Non-blocking Top Progress Sweep */}
      <div className="naija-flag-ribbon sticky top-0 z-50 h-[2px] w-full" />
      <TopProgressBar pulseKey={navPulseKey} active={navLoading} />

      <div className="flex min-h-[calc(100vh-2px)]">
        {/* DESKTOP EDITORIAL SIDEBAR (Clean, Calm, Zero Clutter) */}
        <aside
          aria-label="Primary Sidebar"
          className="sticky top-[2px] hidden h-[calc(100vh-2px)] w-[72px] shrink-0 flex-col justify-between border-r border-slate-200/90 bg-white px-2.5 py-4 lg:flex xl:w-[244px] xl:px-4 dark:border-white/[0.08] dark:bg-[#0c0e13]"
        >
          <div className="no-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto">
            {/* Brand Mark */}
            <button
              type="button"
              onClick={() => selectTab('simple')}
              className="touch-press mb-6 flex items-center justify-center gap-3 rounded-xl p-1 text-left xl:justify-start"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#008751] font-mono-num text-sm font-bold text-white">
                K₦
              </div>
              <div className="hidden min-w-0 leading-tight xl:block">
                <div className="font-editorial truncate text-base font-bold text-slate-950 dark:text-white">
                  KudinKatsina
                </div>
                <div className="font-mono-num truncate text-[10.5px] text-slate-500 dark:text-slate-400">
                  kudinkatsina.com
                </div>
              </div>
            </button>

            {/* Primary Navigation */}
            <div className="mb-1.5 hidden px-2.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400 xl:block dark:text-slate-500">
              Platform
            </div>
            <nav className="space-y-0.5">
              {primaryTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    title={tab.label}
                    onClick={() => selectTab(tab.id)}
                    className={`touch-press relative flex w-full items-center justify-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition xl:justify-start xl:px-3 ${
                      isActive
                        ? 'bg-slate-900 font-semibold text-white dark:bg-white/[0.1] dark:text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <span className="absolute top-2 bottom-2 left-0 hidden w-[3px] rounded-r-full bg-[#008751] dark:bg-emerald-400 xl:block" />
                    )}
                    {tab.isLive ? (
                      <span className="relative flex h-4 w-4 shrink-0 items-center justify-center">
                        <span className="absolute inline-flex h-2.5 w-2.5 animate-ping rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                      </span>
                    ) : (
                      <Icon className="h-4 w-4 shrink-0" />
                    )}
                    <span className="hidden flex-1 truncate text-left xl:inline">{tab.label}</span>
                    {tab.badge && (
                      <span
                        className={`font-mono-num hidden rounded-md px-1.5 py-0.5 text-[10px] font-semibold xl:inline ${
                          isActive
                            ? 'bg-white/15 text-white'
                            : 'bg-slate-100 text-slate-600 dark:bg-white/[0.07] dark:text-slate-300'
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Audits Navigation */}
            <div className="mt-6 mb-1.5 hidden px-2.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400 xl:block dark:text-slate-500">
              Fiscal Audits
            </div>
            <div className="my-3 h-px bg-slate-200 xl:hidden dark:bg-white/[0.08]" />
            <nav className="space-y-0.5">
              {auditTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    title={tab.label}
                    onClick={() => selectTab(tab.id)}
                    className={`touch-press relative flex w-full items-center justify-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition xl:justify-start xl:px-3 ${
                      isActive
                        ? 'bg-slate-900 font-semibold text-white dark:bg-white/[0.1] dark:text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <span className="absolute top-2 bottom-2 left-0 hidden w-[3px] rounded-r-full bg-[#008751] dark:bg-emerald-400 xl:block" />
                    )}
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="hidden flex-1 truncate text-left xl:inline">{tab.label}</span>
                    {tab.badge && (
                      <span
                        className={`font-mono-num hidden rounded-md px-1.5 py-0.5 text-[10px] font-semibold xl:inline ${
                          isActive
                            ? 'bg-white/15 text-white'
                            : 'bg-rose-500/12 text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Bottom: Mission Info */}
          <div className="mt-4 border-t border-slate-200/80 pt-3 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => {
                haptics.tap();
                setPurposeOpen(true);
              }}
              className="touch-press flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-700 hover:border-slate-300 xl:justify-start xl:px-3 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300"
            >
              <Info className="h-4 w-4 shrink-0 text-[#008751] dark:text-emerald-400" />
              <span className="hidden truncate xl:inline">Mission &amp; Legal Standard</span>
            </button>
          </div>
        </aside>

        {/* MAIN CONTENT AREA */}
        <div className="flex min-w-0 flex-1 flex-col pb-24 lg:pb-8">
          {/* Clean Minimal Sticky Header (Ultra-Compact 48px on Mobile, 56px on Desktop) */}
          <header className="sticky top-[2px] z-40 border-b border-slate-200/90 bg-white/92 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#090a0d]/92">
            <div className="mx-auto flex h-12 max-w-[1380px] items-center justify-between gap-2 px-3 sm:h-14 sm:gap-3 sm:px-6">
              {/* Mobile Brand + Active Title / Desktop Current Section Title */}
              <div className="flex min-w-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => selectTab('simple')}
                  className="touch-press flex min-w-0 items-center gap-2 lg:hidden"
                >
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#008751] font-mono-num text-[11px] font-bold text-white">
                    K₦
                  </div>
                  <div className="min-w-0 text-left leading-tight">
                    <div className="font-editorial truncate text-[13.5px] font-bold text-slate-950 dark:text-white">
                      {activeTab === 'simple' ? 'KudinKatsina' : activeTabMeta.label}
                    </div>
                  </div>
                </button>

                <div className="hidden min-w-0 items-center gap-3 lg:flex">
                  <h1 className="font-editorial truncate text-base font-bold text-slate-950 dark:text-white">
                    {activeTabMeta.label}
                  </h1>
                  <span className="h-4 w-px bg-slate-200 dark:bg-white/10" />
                  <span className="font-mono-num text-xs font-semibold text-[#008751] dark:text-emerald-400">
                    {formatMoneyBn(LEDGER_DATA.summary_kpis.verified_state_exp_fy24_q326_bn, currencyMode, fxRate)} Verified State Exp · {formatMoneyBn(LEDGER_DATA.summary_kpis.combined_inflow_envelope_bn, currencyMode, fxRate)} Inflows
                  </span>
                </div>
              </div>

              {/* Right Utilities */}
              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                {/* Global Continuous Soundtrack Toggle (Mobile + Desktop — never overlaps with 3D Game or FDR Speech) */}
                <button
                  type="button"
                  onClick={() => {
                    haptics.tap();
                    if (fdrState.isPlaying) {
                      fdrAudioManager.pause(true);
                      gameAudio.setGlobalEnabled(false);
                    } else {
                      gameAudio.toggleGlobal();
                    }
                  }}
                  aria-label={isGlobalSoundActive ? 'Turn off global sound' : 'Turn on global sound'}
                  aria-pressed={isGlobalSoundActive}
                  title={
                    fdrState.isPlaying
                      ? '1933 Broadcast Playing — Click to Mute Global Sound'
                      : audioState.globalEnabled
                        ? audioState.gameSessionActive
                          ? '3D Game Audio Active (Global Yielded) — Click to Mute Global Sound'
                          : 'Global Afro-Kalimba Soundtrack ON — Click to Turn Off'
                        : 'Global Sound OFF — Click to Play Soothing Soundtrack'
                  }
                  className={`touch-press inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border px-2 text-[11px] font-bold transition sm:px-2.5 ${
                    isGlobalSoundActive
                      ? 'border-emerald-500/45 bg-emerald-500/12 text-[#006b3f] hover:bg-emerald-500/20 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : 'border-slate-200 bg-white text-slate-500 hover:text-slate-900 dark:border-white/10 dark:bg-white/5 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {isGlobalSoundActive ? (
                    <>
                      <Volume2 className="h-3.5 w-3.5 shrink-0" />
                      <span className="hidden items-center gap-1.5 sm:inline-flex">
                        <span>
                          {fdrState.isPlaying
                            ? '1933 Audio'
                            : audioState.gameSessionActive
                              ? 'Game Audio'
                              : 'Sound On'}
                        </span>
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500 dark:bg-emerald-400" />
                      </span>
                    </>
                  ) : (
                    <>
                      <VolumeX className="h-3.5 w-3.5 shrink-0" />
                      <span className="hidden sm:inline">Sound Off</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={cycleCurrencyMobile}
                  aria-label="Switch currency unit"
                  className="touch-press font-mono-num rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-800 sm:hidden dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
                >
                  {currencyMode === 'NGN_BN' ? '₦B' : currencyMode === 'NGN_M' ? '₦M' : 'USD'}
                </button>

                {/* Single-tap compact theme button on small phones (< sm) */}
                <button
                  type="button"
                  onClick={() => setThemeMode(isDark ? 'light' : 'dark')}
                  aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                  className="touch-press flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 sm:hidden dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
                >
                  {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                </button>

                <div className="hidden items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 text-[11px] sm:inline-flex dark:border-white/10 dark:bg-white/[0.05]">
                  {(
                    [
                      ['NGN_BN', '₦B'],
                      ['NGN_M', '₦M'],
                      ['USD_M', 'USD'],
                    ] as const
                  ).map(([mode, lbl]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        haptics.tap();
                        setCurrencyMode(mode);
                      }}
                      className={`font-mono-num rounded-md px-2 py-1 font-semibold transition ${
                        currencyMode === mode
                          ? 'bg-white text-slate-950 shadow-xs dark:bg-white/15 dark:text-white'
                          : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                {currencyMode === 'USD_M' && (
                  <label className="hidden items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] xl:flex dark:border-white/10 dark:bg-white/5">
                    <span className="text-slate-400">₦/$</span>
                    <input
                      id="header-fx-rate"
                      name="fxRate"
                      type="number"
                      min={800}
                      max={2500}
                      step={50}
                      value={fxRate}
                      onChange={(e) => setFxRate(Math.max(400, Number(e.target.value) || 1550))}
                      className="font-mono-num w-12 bg-transparent text-right font-semibold text-slate-900 focus:outline-none dark:text-white"
                    />
                  </label>
                )}

                <div
                  role="group"
                  aria-label="Theme mode switch"
                  className="hidden items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 sm:inline-flex dark:border-white/10 dark:bg-white/[0.05]"
                >
                  <button
                    type="button"
                    onClick={() => setThemeMode('dark')}
                    aria-label="Dark Mode"
                    className={`touch-press inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                      isDark ? 'bg-white/15 text-white' : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <Moon className="h-3.5 w-3.5" />
                    <span>Dark</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setThemeMode('light')}
                    aria-label="Light Mode"
                    className={`touch-press inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                      !isDark ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Sun className="h-3.5 w-3.5" />
                    <span>Light</span>
                  </button>
                </div>
              </div>
            </div>
          </header>

          {/* Main Workspace */}
          <main className="mx-auto w-full max-w-[1380px] flex-1 px-3 py-3.5 sm:px-6 sm:py-6">
            {/* Clean Compact 2-Deck Switcher whenever user is on Share Cards or Daily Decide */}
            {(activeTab === 'cards' || activeTab === 'decide') && (
              <div className="mb-4 flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 dark:border-white/10 dark:bg-[#111318]">
                <div className="grid w-full grid-cols-2 gap-1 sm:flex sm:w-auto sm:items-center sm:gap-1.5">
                  <button
                    type="button"
                    onClick={() => selectTab('cards')}
                    className={`touch-press inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-[11.5px] font-semibold transition sm:px-3.5 sm:text-xs ${
                      activeTab === 'cards'
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/6'
                    }`}
                  >
                    <Puzzle className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Share Cards (111)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => selectTab('decide')}
                    className={`touch-press inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-[11.5px] font-semibold transition sm:px-3.5 sm:text-xs ${
                      activeTab === 'decide'
                        ? 'bg-[#008751] text-white'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/6'
                    }`}
                  >
                    <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Daily Decide ({daysToGov}d)</span>
                  </button>
                </div>
                <span className="hidden px-2 text-[11px] font-medium text-slate-500 md:inline dark:text-slate-400">
                  Separate decks — original 111 cards remain untouched
                </span>
              </div>
            )}

            {tabSkeleton ? (
              <TabContentSkeleton variant={tabSkeleton} />
            ) : (
              <>
                {activeTab === 'simple' && (
                  <SimpleGuideTab currencyMode={currencyMode} fxRate={fxRate} onNavigateTab={(t) => selectTab(t as TabId)} />
                )}
                {activeTab === 'alternate' && (
                  <AlternateRealityTab currencyMode={currencyMode} fxRate={fxRate} onNavigateTab={(t) => selectTab(t as TabId)} />
                )}
                {activeTab === 'learn' && (
                  <Suspense fallback={<TabContentSkeleton variant="game3d" label="Building Gobarau Minaret 3D World…" />}>
                    <FeynmanGameTab onNavigateTab={(t) => selectTab(t as TabId)} />
                  </Suspense>
                )}
                {activeTab === 'cartoons' && (
                  <Suspense fallback={<TabContentSkeleton variant="default" label="Opening Katsina Civic Cartoon Studio…" />}>
                    <CivicCartoonsTab />
                  </Suspense>
                )}
                {activeTab === 'decide' && <DailyDecideTab />}
                {activeTab === 'cards' && <ShareCardsTab />}
                {activeTab === 'chat' && <AiChatTab />}
                {activeTab === 'live' && <LiveTrackerTab currencyMode={currencyMode} fxRate={fxRate} />}
                {activeTab === 'overview' && (
                  <OverviewTab currencyMode={currencyMode} fxRate={fxRate} onNavigateTab={(t) => selectTab(t as TabId)} />
                )}
                {activeTab === 'lgas' && (
                  <LgaExplorerTab currencyMode={currencyMode} fxRate={fxRate} onFilterProjectsByLga={handleFilterProjectsByLga} />
                )}
                {activeTab === 'fiscal' && <FiscalDebtTab currencyMode={currencyMode} fxRate={fxRate} />}
                {activeTab === 'travels' && <ExecutiveTravelTab currencyMode={currencyMode} fxRate={fxRate} />}
                {activeTab === 'security' && <SecurityTab currencyMode={currencyMode} fxRate={fxRate} />}
                {activeTab === 'projects' && (
                  <ProjectsTab key={projectSearchSeed} currencyMode={currencyMode} fxRate={fxRate} initialSearch={projectSearchSeed} />
                )}
                {activeTab === 'benchmarks' && <BenchmarkTab currencyMode={currencyMode} fxRate={fxRate} />}
                {activeTab === 'transparency' && <TransparencySourcesTab />}
              </>
            )}
          </main>

          {/* Clean Editorial Footer w/ Iconic 1933 "Fear Itself" Motto & Quiet Legal Link */}
          <footer className="mt-8 border-t border-slate-200/90 bg-white py-6 dark:border-white/[0.08] dark:bg-[#0c0e13]">
            <div className="mx-auto max-w-[1380px] space-y-5 px-4 text-xs text-slate-500 sm:px-6 dark:text-slate-400">
              {/* Pirate-Bay-style Civic Tagline: The Fifth Estate Opening Archival Speech (FDR 1933) */}
              <FearItselfTagline variant="epigraph" />

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-3">
                  <span>
                    <strong className="text-slate-900 dark:text-white">KudinKatsina</strong> (
                    <span className="font-mono-num font-semibold text-[#008751] dark:text-emerald-400">kudinkatsina.com</span>) · {LEDGER_DATA.summary_kpis.as_of_date}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      haptics.tap();
                      setPurposeOpen(true);
                    }}
                    className="font-semibold text-slate-700 underline underline-offset-2 hover:text-[#008751] dark:text-slate-300"
                  >
                    Mission &amp; Charter
                  </button>
                  <LegalProtectionBanner variant="link" />
                </div>
                <div className="text-[11px]">
                  {LEDGER_DATA.summary_kpis.total_sources} Direct Primary Sources · Forensic Audit v3 · INEC 2027 Timetable · geoBoundaries ADM1/ADM2
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11.5px] dark:border-white/[0.06]">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Proudly developed by{' '}
                  <strong className="font-semibold text-[#006b3f] dark:text-emerald-400">
                    Katsina Freethinkers Organization
                  </strong>
                </span>
                <span className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                  © 2026 Katsina Freethinkers Organization. All rights reserved.
                </span>
              </div>
            </div>
          </footer>
        </div>
      </div>

      {/* Prophetic Hadith Opening Screen (Always Shown First Before Welcome Popup) */}
      <HadithOpeningModal
        open={hadithOpen}
        onContinue={() => {
          gameAudio.primeContextOnGesture();
          fdrAudioManager.triggerOnUserContinue();
          setHadithOpen(false);
          setPurposeOpen(true);
        }}
      />

      {/* Mission & Legal Welcome Popup (Appears After Hadith Screen) */}
      <PurposeModal
        open={purposeOpen && !hadithOpen}
        onClose={() => setPurposeOpen(false)}
        onNavigateTab={(t) => selectTab(t as TabId)}
      />

      {/* NATIVE MOBILE BOTTOM NAVIGATION BAR (Clean, Spacious 48px Touch Targets) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden dark:border-white/[0.08] dark:bg-[#0c0e13]/95"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {MOBILE_PRIMARY_TABS.map((id) => {
            const tab = allTabs.find((t) => t.id === id)!;
            const Icon = tab.icon;
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => selectTab(id)}
                className="touch-press flex min-h-[48px] flex-col items-center justify-center rounded-xl py-1"
              >
                <div
                  className={`flex h-7 w-11 items-center justify-center rounded-full transition ${
                    isActive ? 'bg-[#008751] text-white' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <span
                  className={`mt-0.5 text-[10.5px] font-semibold ${
                    isActive ? 'text-[#008751] dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {tab.shortLabel}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              haptics.select();
              setMoreSheetOpen(true);
            }}
            className="touch-press flex min-h-[48px] flex-col items-center justify-center rounded-xl py-1"
          >
            <div
              className={`flex h-7 w-11 items-center justify-center rounded-full transition ${
                isMoreTabActive || moreSheetOpen ? 'bg-[#008751] text-white' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Menu className="h-4 w-4" />
            </div>
            <span
              className={`mt-0.5 text-[10.5px] font-semibold ${
                isMoreTabActive || moreSheetOpen ? 'text-[#008751] dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              More
            </span>
          </button>
        </div>
      </nav>

      {/* NATIVE MOBILE SLIDE-UP APP LAUNCHER SHEET */}
      {moreSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="All Sections"
          className="fixed inset-0 z-50 flex items-end bg-black/65 backdrop-blur-xs lg:hidden"
          onClick={() => {
            haptics.tap();
            setMoreSheetOpen(false);
          }}
        >
          <div
            className="animate-sheet-up max-h-[84vh] w-full overflow-y-auto rounded-t-3xl border-t border-slate-200 bg-white px-4 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl dark:border-white/10 dark:bg-[#111318]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-slate-300 dark:bg-white/20" />
            <div className="mb-3.5 flex items-center justify-between px-1">
              <div>
                <div className="font-editorial text-lg font-bold text-slate-950 dark:text-white">All Audit Modules</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Jump straight to any KudinKatsina section</div>
              </div>
              <button
                type="button"
                aria-label="Close sections menu"
                onClick={() => {
                  haptics.tap();
                  setMoreSheetOpen(false);
                }}
                className="touch-press flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {MOBILE_MORE_TABS.map((id, idx) => {
                const tab = allTabs.find((t) => t.id === id)!;
                const Icon = tab.icon;
                const isActive = activeTab === id;
                const tileColors = [
                  'bg-emerald-600 text-white',
                  'bg-rose-600 text-white',
                  'bg-sky-600 text-white',
                  'bg-indigo-600 text-white',
                  'bg-amber-600 text-white',
                  'bg-red-600 text-white',
                  'bg-teal-600 text-white',
                  'bg-violet-600 text-white',
                  'bg-slate-700 text-white',
                ];
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => selectTab(id)}
                    className={`touch-press flex flex-col justify-between rounded-2xl border p-3 text-left transition ${
                      isActive
                        ? 'border-[#008751] bg-emerald-50/80 ring-1 ring-[#008751]/40 dark:border-emerald-500/50 dark:bg-emerald-500/15'
                        : 'border-slate-200/80 bg-slate-50/80 dark:border-white/[0.07] dark:bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex w-full items-start justify-between gap-2">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-xs ${
                          isActive ? 'bg-[#008751] text-white' : tileColors[idx % tileColors.length]
                        }`}
                      >
                        <Icon className="h-4.5 w-4.5" />
                      </div>
                      {tab.badge && (
                        <span className="font-mono-num rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-white/10 dark:text-slate-200">
                          {tab.badge}
                        </span>
                      )}
                      {tab.isLive && (
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9.5px] font-bold text-emerald-700 dark:text-emerald-300">
                          LIVE
                        </span>
                      )}
                    </div>
                    <div className="mt-2.5">
                      <div className="text-xs font-bold text-slate-950 dark:text-white">{tab.label}</div>
                      <div className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-slate-500 dark:text-slate-400">
                        {tab.desc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                haptics.tap();
                setMoreSheetOpen(false);
                setPurposeOpen(true);
              }}
              className="touch-press mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200"
            >
              <Info className="h-4 w-4 text-[#008751] dark:text-emerald-400" />
              <span>Mission &amp; Legal Standard (FOI Act 2011)</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const App: React.FC = () => (
  <ThemeProvider>
    <SourceProvider>
      <Shell />
    </SourceProvider>
  </ThemeProvider>
);

export default App;
