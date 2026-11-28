import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Calculator,
  ChevronDown,
  Database,
  FileSearch,
  Info,
  Landmark,
  Map,
  Menu,
  MessageSquareText,
  Moon,
  Plane,
  Puzzle,
  Radio,
  ShieldAlert,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { LEDGER_DATA } from './data/ledgerData';
import { type CurrencyMode, formatMoneyBn } from './utils/format';
import { ThemeProvider, useTheme } from './components/ThemeContext';
import { SourceProvider } from './components/SourceContext';
import { PurposeModal, PURPOSE_SEEN_KEY } from './components/PurposeModal';
import { haptics } from './utils/haptics';
import { SimpleGuideTab } from './views/SimpleGuideTab';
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

type TabId =
  | 'simple'
  | 'cards'
  | 'chat'
  | 'live'
  | 'overview'
  | 'lgas'
  | 'fiscal'
  | 'travels'
  | 'security'
  | 'projects'
  | 'benchmarks'
  | 'transparency';

const ALL_TABS: {
  id: TabId;
  label: string;
  shortLabel: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  isLive?: boolean;
}[] = [
  { id: 'simple', label: 'Simple Guide', shortLabel: 'Simple', desc: 'Zero-jargon ₦100 breakdown & LGA lookup', icon: Sparkles, badge: 'Start' },
  { id: 'cards', label: 'Share Cards', shortLabel: 'Cards', desc: '111+ viral Did You Know PNG puzzle cards', icon: Puzzle, badge: '111+' },
  { id: 'chat', label: 'Ask AI', shortLabel: 'Ask AI', desc: 'Google Gemini chat in Hausa & English + KB', icon: MessageSquareText, badge: 'HA/EN' },
  { id: 'live', label: 'Live Radar', shortLabel: 'Live', desc: 'Real-time burn-rate odometer & auto OSINT feed scraper', icon: Radio, badge: 'LIVE', isLive: true },
  { id: 'lgas', label: '34-LGA Map', shortLabel: 'Map', desc: 'Katsina-locked Mapbox map & 31-month heatmap', icon: Map, badge: '34' },
  { id: 'overview', label: 'Money Flow', shortLabel: 'Money', desc: 'Interactive Sankey flows & capital treemap', icon: Activity },
  { id: 'fiscal', label: 'Budgets & FAAC', shortLabel: 'Budgets', desc: '2023–2026 budgets & monthly Abuja FAAC', icon: Landmark },
  { id: 'travels', label: 'Travels & Overheads', shortLabel: 'Travels', desc: 'Governor travel, catering, vehicles & lodges', icon: Plane },
  { id: 'security', label: 'Security Audit', shortLabel: 'Security', desc: '₦36.85B security spend, fleet & frontline map', icon: ShieldAlert },
  { id: 'projects', label: 'Projects (?)', shortLabel: 'Projects', desc: '26 verified projects & 41 open questions', icon: FileSearch },
  { id: 'benchmarks', label: 'Cost Simulator', shortLabel: 'Costs', desc: 'Road ₦/km & Even-at-High-Cost stress test', icon: Calculator },
  { id: 'transparency', label: 'TSA & Sources', shortLabel: 'Sources', desc: 'TSA audit, BudgIT SFTL & CSV/JSON exports', icon: Database },
];

const DESKTOP_PRIMARY_TABS: TabId[] = ['simple', 'cards', 'chat', 'live', 'lgas'];
const DESKTOP_DROPDOWN_TABS: TabId[] = ['overview', 'fiscal', 'travels', 'security', 'projects', 'benchmarks', 'transparency'];
const MOBILE_PRIMARY_TABS: TabId[] = ['simple', 'cards', 'chat', 'live'];
const MOBILE_MORE_TABS: TabId[] = ['lgas', 'overview', 'fiscal', 'travels', 'security', 'projects', 'benchmarks', 'transparency'];

const Shell: React.FC = () => {
  const { isDark, setThemeMode } = useTheme();
  const [activeTab, setActiveTab] = useState<TabId>('simple');
  const [currencyMode, setCurrencyMode] = useState<CurrencyMode>('NGN_BN');
  const [fxRate, setFxRate] = useState<number>(LEDGER_DATA.metadata.default_fx_ngn_per_usd);
  const [projectSearchSeed, setProjectSearchSeed] = useState('');
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [desktopMenuOpen, setDesktopMenuOpen] = useState(false);
  const [purposeOpen, setPurposeOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem(PURPOSE_SEEN_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDesktopMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const selectTab = (tab: TabId) => {
    haptics.tap();
    setActiveTab(tab);
    setMoreSheetOpen(false);
    setDesktopMenuOpen(false);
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
  const isDropdownTabActive = DESKTOP_DROPDOWN_TABS.includes(activeTab);
  const activeTabMeta = ALL_TABS.find((t) => t.id === activeTab)!;

  return (
    <div className="bg-naija-canvas min-h-screen pb-24 text-slate-900 lg:pb-10 dark:text-emerald-50">
      {/* Slim Luminous Nigerian Flag Crown (Green · White · Green) */}
      <div className="naija-flag-ribbon sticky top-0 z-50 h-[3px] w-full" />

      {/* Redesigned Floating Glass Civic Command Navbar */}
      <header className="sticky top-[3px] z-40 border-b border-emerald-200/80 bg-white/85 backdrop-blur-xl transition-colors dark:border-emerald-500/15 dark:bg-[#04110c]/82">
        <div className="mx-auto max-w-[1440px] px-3.5 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-3">
            {/* LEFT: Brand Crest & Live Status */}
            <button
              type="button"
              onClick={() => selectTab('simple')}
              className="touch-press group flex shrink-0 items-center gap-2.5 text-left"
            >
              <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#00a862] via-[#008751] to-[#005c37] text-white shadow-lg shadow-emerald-900/30 ring-1 ring-emerald-300/30 transition group-hover:scale-[1.03] sm:h-10 sm:w-10">
                <span className="font-editorial text-lg font-extrabold leading-none tracking-tight">K₦</span>
                <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-400 dark:border-[#04110c]" />
              </div>
              <div className="leading-tight">
                <div className="flex items-center gap-2">
                  <span className="font-editorial text-lg font-extrabold tracking-tight text-[#005c37] sm:text-xl dark:text-white">
                    KudinKatsina
                  </span>
                  <span className="hidden rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 font-mono-num text-[9.5px] font-bold text-[#006b3f] 2xl:inline-flex dark:text-emerald-300">
                    {formatMoneyBn(LEDGER_DATA.summary_kpis.combined_inflow_envelope_bn, currencyMode, fxRate)} TRACKED
                  </span>
                </div>
                <p className="text-[10.5px] font-medium text-slate-500 dark:text-emerald-300/70">
                  Katsina OSINT · 34 LGAs · 2023–2026
                </p>
              </div>
            </button>

            {/* CENTER (Desktop lg+): Sleek Floating Segmented Pill Dock */}
            <nav
              aria-label="Primary Navigation"
              className="hidden items-center gap-1 rounded-2xl border border-emerald-200/80 bg-emerald-50/75 p-1 shadow-inner lg:flex dark:border-emerald-500/20 dark:bg-[#071c14]/90"
            >
              {DESKTOP_PRIMARY_TABS.map((id) => {
                const tab = ALL_TABS.find((t) => t.id === id)!;
                const Icon = tab.icon;
                const isActive = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => selectTab(id)}
                    className={`touch-press inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-[#008751] text-white shadow-md shadow-emerald-950/35 ring-1 ring-emerald-300/30 dark:bg-gradient-to-b dark:from-[#00a862] dark:to-[#007a47]'
                        : 'text-slate-600 hover:bg-white/80 hover:text-[#005c37] dark:text-emerald-100/75 dark:hover:bg-emerald-900/45 dark:hover:text-white'
                    }`}
                  >
                    {tab.isLive ? (
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-80" />
                        <span className={`relative inline-flex h-2 w-2 rounded-full ${isActive ? 'bg-white' : 'bg-emerald-500'}`} />
                      </span>
                    ) : (
                      <Icon className="h-3.5 w-3.5" />
                    )}
                    <span>{tab.label}</span>
                    {tab.badge && (
                      <span
                        className={`font-mono-num rounded-md px-1.5 py-0.5 text-[9px] font-bold ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : tab.isLive
                              ? 'bg-emerald-500/20 text-[#006b3f] dark:text-emerald-300'
                              : 'bg-emerald-500/15 text-[#006b3f] dark:text-emerald-300'
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}

              {/* Clean Audits Dropdown for remaining 4 deep-dive modules */}
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => {
                    haptics.tap();
                    setDesktopMenuOpen((o) => !o);
                  }}
                  className={`touch-press inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                    isDropdownTabActive || desktopMenuOpen
                      ? 'bg-[#008751] text-white shadow-md shadow-emerald-950/35 ring-1 ring-emerald-300/30 dark:bg-gradient-to-b dark:from-[#00a862] dark:to-[#007a47]'
                      : 'text-slate-600 hover:bg-white/80 hover:text-[#005c37] dark:text-emerald-100/75 dark:hover:bg-emerald-900/45 dark:hover:text-white'
                  }`}
                >
                  <span>{isDropdownTabActive ? activeTabMeta.label : 'Audits & Tools'}</span>
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${desktopMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {desktopMenuOpen && (
                  <div className="animate-tab-in absolute top-full right-0 mt-2.5 w-80 overflow-hidden rounded-2xl border border-emerald-200 bg-white/98 p-2 shadow-2xl backdrop-blur-xl dark:border-emerald-500/25 dark:bg-[#061a12]/98">
                    <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-emerald-400/70">
                      Deep-Dive Accountability Modules
                    </div>
                    <div className="space-y-1">
                      {DESKTOP_DROPDOWN_TABS.map((id) => {
                        const tab = ALL_TABS.find((t) => t.id === id)!;
                        const Icon = tab.icon;
                        const isActive = activeTab === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => selectTab(id)}
                            className={`touch-press flex w-full items-start gap-3 rounded-xl p-2.5 text-left transition ${
                              isActive
                                ? 'bg-emerald-50 text-[#005c37] ring-1 ring-[#008751]/40 dark:bg-emerald-500/18 dark:text-white dark:ring-emerald-400/40'
                                : 'hover:bg-emerald-50/70 dark:hover:bg-emerald-900/40'
                            }`}
                          >
                            <div
                              className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                                isActive
                                  ? 'bg-[#008751] text-white'
                                  : 'bg-emerald-100 text-[#006b3f] dark:bg-emerald-500/15 dark:text-emerald-300'
                              }`}
                            >
                              <Icon className="h-4 w-4" />
                            </div>
                            <div>
                              <div className="text-xs font-bold text-slate-900 dark:text-white">{tab.label}</div>
                              <div className="text-[11px] leading-snug text-slate-500 dark:text-emerald-200/70">{tab.desc}</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </nav>

            {/* RIGHT: Purpose Info + Currency Pill + Tactile Light / Dark Switch */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  haptics.tap();
                  setPurposeOpen(true);
                }}
                title="Why KudinKatsina Exists — Mission & Purpose"
                aria-label="Open platform purpose and mission statement"
                className="touch-press inline-flex items-center gap-1 rounded-xl border border-emerald-200/90 bg-emerald-50/85 px-2 py-1.5 text-[11px] font-bold text-[#006b3f] hover:border-[#008751] dark:border-emerald-500/25 dark:bg-[#071c14] dark:text-emerald-300 dark:hover:border-emerald-400/50"
              >
                <Info className="h-3.5 w-3.5" />
                <span className="hidden 2xl:inline">Purpose</span>
              </button>

              {/* Mobile 1-tap currency pill */}
              <button
                type="button"
                onClick={cycleCurrencyMobile}
                aria-label="Switch currency unit"
                className="touch-press font-mono-num rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-[#006b3f] sm:hidden dark:border-emerald-500/25 dark:bg-emerald-950/80 dark:text-emerald-300"
              >
                {currencyMode === 'NGN_BN' ? '₦B' : currencyMode === 'NGN_M' ? '₦M' : 'USD'}
              </button>

              {/* Tablet/Desktop currency segmented pill */}
              <div className="hidden items-center rounded-xl border border-emerald-200/90 bg-emerald-50/80 p-0.5 text-[11px] sm:inline-flex dark:border-emerald-500/20 dark:bg-[#071c14]">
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
                    className={`font-mono-num rounded-lg px-2 py-1 font-bold transition ${
                      currencyMode === mode
                        ? 'bg-[#008751] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 dark:text-emerald-200/75 dark:hover:text-white'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              {currencyMode === 'USD_M' && (
                <label className="hidden items-center gap-1 rounded-xl border border-emerald-200 bg-white px-2 py-1 text-[11px] xl:flex dark:border-emerald-500/25 dark:bg-[#071c14]">
                  <span className="text-slate-500 dark:text-emerald-300/70">₦/$</span>
                  <input
                    type="number"
                    min={800}
                    max={2500}
                    step={50}
                    value={fxRate}
                    onChange={(e) => setFxRate(Math.max(400, Number(e.target.value) || 1550))}
                    className="font-mono-num w-12 bg-transparent text-right font-bold text-[#006b3f] focus:outline-none dark:text-emerald-300"
                  />
                </label>
              )}

              {/* Tactile Dual-Icon Light / Dark Mode Switch */}
              <div
                role="group"
                aria-label="Theme mode switch"
                className="inline-flex items-center rounded-xl border border-emerald-200/90 bg-emerald-50/90 p-0.5 dark:border-emerald-500/25 dark:bg-[#071c14]"
              >
                <button
                  type="button"
                  onClick={() => setThemeMode('dark')}
                  title="Dark Mode (Obsidian Emerald)"
                  aria-label="Switch to Dark Mode"
                  className={`touch-press inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                    isDark
                      ? 'bg-[#008751] text-white shadow-sm shadow-emerald-950/40'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" />
                  <span className="hidden xl:inline">Dark</span>
                </button>
                <button
                  type="button"
                  onClick={() => setThemeMode('light')}
                  title="Light Mode (Nigerian Green & White)"
                  aria-label="Switch to Light Mode"
                  className={`touch-press inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                    !isDark
                      ? 'bg-[#008751] text-white shadow-sm'
                      : 'text-emerald-300/65 hover:text-white'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  <span className="hidden xl:inline">Light</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1440px] px-3.5 py-5 sm:px-6 sm:py-6">
        {activeTab === 'simple' && (
          <SimpleGuideTab currencyMode={currencyMode} fxRate={fxRate} onNavigateTab={(t) => selectTab(t as TabId)} />
        )}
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
      </main>

      {/* Footer */}
      <footer className="mt-8 border-t border-emerald-200/80 bg-white/75 py-5 dark:border-emerald-500/15 dark:bg-[#04110c]/75">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 text-[11px] text-slate-600 sm:px-6 dark:text-emerald-300/70">
          <div className="flex flex-wrap items-center gap-2">
            <span>
              <strong className="text-[#005c37] dark:text-white">KudinKatsina</strong> (<span className="font-mono-num font-bold text-[#006b3f] dark:text-emerald-300">www.kudinkasina.com.ng</span>) · Non-Partisan Open-Source Public Finance Observatory · {LEDGER_DATA.summary_kpis.as_of_date}
            </span>
            <button
              type="button"
              onClick={() => {
                haptics.tap();
                setPurposeOpen(true);
              }}
              className="font-bold text-[#008751] underline underline-offset-2 hover:text-[#005c37] dark:text-emerald-300"
            >
              Why This Exists
            </button>
          </div>
          <div>
            25 Verified Source Groups · Katsina BPRs · NBS · FAAC · BudgIT · SolaceBase · WikkiTimes · NigeriaOpenData · OurNigeria · ACLED
          </div>
        </div>
      </footer>

      {/* CIVIC PURPOSE & MISSION WELCOME POPUP (English & Hausa) */}
      <PurposeModal
        open={purposeOpen}
        onClose={() => setPurposeOpen(false)}
        onNavigateTab={(t) => selectTab(t as TabId)}
      />

      {/* DESKTOP FLOATING QUICK-LAUNCH AI BUTTON (hidden on Ask AI tab & mobile where bottom bar has Ask AI) */}
      {activeTab !== 'chat' && (
        <button
          type="button"
          onClick={() => selectTab('chat')}
          aria-label="Open KudinKatsina Gemini AI Chat (Hausa & English)"
          className="touch-press fixed right-6 bottom-6 z-30 hidden items-center gap-2 rounded-full border border-emerald-300/40 bg-gradient-to-r from-[#00a862] via-[#008751] to-[#005c37] px-4 py-3 text-xs font-extrabold text-white shadow-2xl shadow-emerald-950/50 transition hover:scale-[1.03] lg:inline-flex"
        >
          <MessageSquareText className="h-4 w-4" />
          <span>Ask Gemini AI</span>
          <span className="rounded-full bg-white/20 px-1.5 py-0.5 font-mono-num text-[9.5px]">HA / EN</span>
        </button>
      )}

      {/* NATIVE MOBILE FIXED BOTTOM NAVIGATION BAR */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-emerald-200 bg-white/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_-12px_rgba(0,0,0,0.22)] backdrop-blur-xl lg:hidden dark:border-emerald-500/20 dark:bg-[#04120c]/95"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {MOBILE_PRIMARY_TABS.map((id) => {
            const tab = ALL_TABS.find((t) => t.id === id)!;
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
                  className={`relative flex h-7 w-12 items-center justify-center rounded-full transition ${
                    isActive
                      ? 'bg-[#008751] text-white shadow-sm shadow-emerald-950/40'
                      : 'text-slate-500 dark:text-emerald-300/65'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.isLive && (
                    <span className="absolute top-1 right-2.5 flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-80" />
                      <span className={`relative inline-flex h-2 w-2 rounded-full ${isActive ? 'bg-white' : 'bg-emerald-500'}`} />
                    </span>
                  )}
                </div>
                <span
                  className={`mt-0.5 text-[10px] font-bold ${
                    isActive ? 'text-[#006b3f] dark:text-emerald-300' : 'text-slate-500 dark:text-emerald-300/60'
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
              className={`flex h-7 w-12 items-center justify-center rounded-full transition ${
                isMoreTabActive || moreSheetOpen
                  ? 'bg-[#008751] text-white shadow-sm shadow-emerald-950/40'
                  : 'text-slate-500 dark:text-emerald-300/65'
              }`}
            >
              <Menu className="h-4 w-4" />
            </div>
            <span
              className={`mt-0.5 text-[10px] font-bold ${
                isMoreTabActive || moreSheetOpen ? 'text-[#006b3f] dark:text-emerald-300' : 'text-slate-500 dark:text-emerald-300/60'
              }`}
            >
              More
            </span>
          </button>
        </div>
      </nav>

      {/* NATIVE MOBILE SLIDE-UP "MORE SECTIONS" BOTTOM SHEET */}
      {moreSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={() => { haptics.tap(); setMoreSheetOpen(false); }}
        >
          <div
            className="w-full rounded-t-3xl border-t border-emerald-200 bg-white px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl dark:border-emerald-500/25 dark:bg-[#051811]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-emerald-200 dark:bg-emerald-800" />
            <div className="mb-3 flex items-center justify-between">
              <div>
                <div className="font-editorial text-lg font-bold text-slate-900 dark:text-white">All Audit Modules</div>
                <div className="text-[11px] text-slate-500 dark:text-emerald-300/70">Tap any section to jump directly</div>
              </div>
              <button
                onClick={() => { haptics.tap(); setMoreSheetOpen(false); }}
                className="rounded-xl bg-emerald-50 p-2 text-slate-600 dark:bg-emerald-900/50 dark:text-emerald-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              {MOBILE_MORE_TABS.map((id) => {
                const tab = ALL_TABS.find((t) => t.id === id)!;
                const Icon = tab.icon;
                const isActive = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => selectTab(id)}
                    className={`touch-press flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition ${
                      isActive
                        ? 'border-[#008751] bg-emerald-50 dark:border-emerald-400/60 dark:bg-emerald-500/18'
                        : 'border-emerald-100 bg-[#f7fbf8] dark:border-emerald-500/15 dark:bg-[#092118]'
                    }`}
                  >
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${isActive ? 'bg-[#008751] text-white' : 'bg-emerald-100 text-[#006b3f] dark:bg-emerald-500/15 dark:text-emerald-300'}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-slate-900 dark:text-white">{tab.label}</div>
                      <div className="text-[11px] text-slate-500 dark:text-emerald-300/75">{tab.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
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
