import React, { useState } from 'react';
import {
  Activity,
  Calculator,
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
  | 'lgas'
  | 'cards'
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
  group: 'command' | 'audits';
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  isLive?: boolean;
}

const ALL_TABS: TabMeta[] = [
  { id: 'simple', label: 'Overview & Guide', shortLabel: 'Home', desc: 'Orion command stats, hex map & ₦100 plain guide', group: 'command', icon: Sparkles, badge: 'Start' },
  { id: 'lgas', label: '34-LGA Hex Map', shortLabel: 'Map', desc: 'Real Katsina ADM1/ADM2 borders & 31-month heatmap', group: 'command', icon: Map, badge: '34' },
  { id: 'cards', label: 'Share Cards', shortLabel: 'Cards', desc: '111+ viral Did You Know HD PNG puzzle cards', group: 'command', icon: Puzzle, badge: '111+' },
  { id: 'chat', label: 'Ask Gemini AI', shortLabel: 'Ask AI', desc: 'Bilingual Hausa & English AI + verified KB', group: 'command', icon: MessageSquareText, badge: 'HA/EN' },
  { id: 'live', label: 'Live Radar', shortLabel: 'Live', desc: 'Real-time burn-rate odometer & auto OSINT scraper', group: 'command', icon: Radio, badge: 'LIVE', isLive: true },
  { id: 'overview', label: 'Money Flow', shortLabel: 'Money', desc: 'Interactive Sankey flows & capital treemap', group: 'audits', icon: Activity },
  { id: 'fiscal', label: 'Budgets & FAAC', shortLabel: 'Budgets', desc: '2023–2026 budgets & monthly Abuja FAAC', group: 'audits', icon: Landmark },
  { id: 'travels', label: 'Travels & Overheads', shortLabel: 'Travels', desc: 'Governor travel, catering, vehicles & lodges', group: 'audits', icon: Plane },
  { id: 'security', label: 'Security Audit', shortLabel: 'Security', desc: '₦36.85B security spend, fleet & frontline map', group: 'audits', icon: ShieldAlert },
  { id: 'projects', label: 'Projects (?)', shortLabel: 'Projects', desc: '26 verified projects & 41 open questions', group: 'audits', icon: FileSearch, badge: '41?' },
  { id: 'benchmarks', label: 'Cost Simulator', shortLabel: 'Costs', desc: 'Road ₦/km & Even-at-High-Cost stress test', group: 'audits', icon: Calculator },
  { id: 'transparency', label: 'TSA & Sources', shortLabel: 'Sources', desc: 'TSA audit, BudgIT SFTL & CSV/JSON exports', group: 'audits', icon: Database },
];

const MOBILE_PRIMARY_TABS: TabId[] = ['simple', 'cards', 'chat', 'lgas'];
const MOBILE_MORE_TABS: TabId[] = ['live', 'overview', 'fiscal', 'travels', 'security', 'projects', 'benchmarks', 'transparency'];

const Shell: React.FC = () => {
  const { isDark, setThemeMode } = useTheme();
  const [activeTab, setActiveTab] = useState<TabId>('simple');
  const [currencyMode, setCurrencyMode] = useState<CurrencyMode>('NGN_BN');
  const [fxRate, setFxRate] = useState<number>(LEDGER_DATA.metadata.default_fx_ngn_per_usd);
  const [projectSearchSeed, setProjectSearchSeed] = useState('');
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [purposeOpen, setPurposeOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem(PURPOSE_SEEN_KEY) !== '1';
    } catch {
      return true;
    }
  });

  const selectTab = (tab: TabId) => {
    haptics.tap();
    setActiveTab(tab);
    setMoreSheetOpen(false);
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
  const activeTabMeta = ALL_TABS.find((t) => t.id === activeTab)!;
  const commandTabs = ALL_TABS.filter((t) => t.group === 'command');
  const auditTabs = ALL_TABS.filter((t) => t.group === 'audits');

  return (
    <div className="bg-naija-canvas min-h-screen text-[#17173b] dark:text-[#f4f5ff]">
      {/* Slim Luminous Orion × Nigerian Flag Crown */}
      <div className="naija-flag-ribbon sticky top-0 z-50 h-[3px] w-full" />

      <div className="flex min-h-[calc(100vh-3px)]">
        {/* DESKTOP ORION LEFT SIDEBAR RAIL (Matches Images #2 & #3!) */}
        <aside
          aria-label="Orion Primary Sidebar"
          className="sticky top-[3px] hidden h-[calc(100vh-3px)] w-[76px] shrink-0 flex-col justify-between border-r border-indigo-200/70 bg-white/92 px-2.5 py-4 backdrop-blur-xl transition-colors lg:flex xl:w-[238px] xl:px-3.5 dark:border-indigo-500/18 dark:bg-[#0b0b1d]/92"
        >
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto no-scrollbar">
            {/* Orion Glowing Orb Brand Mark */}
            <button
              type="button"
              onClick={() => selectTab('simple')}
              className="touch-press group mb-6 flex items-center justify-center gap-3 rounded-2xl p-1 text-left xl:justify-start"
            >
              <div className="orion-orb relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full p-[3px] transition group-hover:scale-105">
                <div className="flex h-full w-full items-center justify-center rounded-full bg-white text-xs font-extrabold text-[#17173b] dark:bg-[#0b0b1d] dark:text-white">
                  K₦
                </div>
              </div>
              <div className="hidden min-w-0 leading-tight xl:block">
                <div className="font-editorial truncate text-lg font-extrabold tracking-tight text-[#17173b] dark:text-white">
                  KudinKatsina
                </div>
                <div className="font-mono-num truncate text-[10px] font-bold text-indigo-600 dark:text-[#00e5ff]">
                  www.kudinkasina.com.ng
                </div>
              </div>
            </button>

            {/* Group 1: Command Center */}
            <div className="mb-1.5 hidden px-2.5 text-[10px] font-bold uppercase tracking-widest text-slate-400 xl:block dark:text-indigo-300/55">
              Command Center
            </div>
            <nav className="space-y-1">
              {commandTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    title={tab.label}
                    onClick={() => selectTab(tab.id)}
                    className={`touch-press relative flex w-full items-center justify-center gap-2.5 rounded-2xl px-2.5 py-2.5 text-xs font-bold transition xl:justify-start xl:px-3 ${
                      isActive
                        ? 'bg-gradient-to-r from-[#8676ff] to-[#5e50f5] text-white shadow-lg shadow-indigo-600/35'
                        : 'text-slate-600 hover:bg-indigo-50 hover:text-[#17173b] dark:text-indigo-200/75 dark:hover:bg-white/6 dark:hover:text-white'
                    }`}
                  >
                    {tab.isLive ? (
                      <span className="relative flex h-4 w-4 shrink-0 items-center justify-center">
                        <span className="absolute inline-flex h-3 w-3 animate-ping rounded-full bg-[#10f5a8] opacity-75" />
                        <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${isActive ? 'bg-white' : 'bg-[#10f5a8]'}`} />
                      </span>
                    ) : (
                      <Icon className="h-4 w-4 shrink-0" />
                    )}
                    <span className="hidden flex-1 truncate text-left xl:inline">{tab.label}</span>
                    {tab.badge && (
                      <span
                        className={`font-mono-num hidden rounded-md px-1.5 py-0.5 text-[9.5px] font-bold xl:inline ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-indigo-500/12 text-indigo-700 dark:bg-indigo-500/20 dark:text-[#00e5ff]'
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Group 2: Deep-Dive Audits */}
            <div className="mt-5 mb-1.5 hidden px-2.5 text-[10px] font-bold uppercase tracking-widest text-slate-400 xl:block dark:text-indigo-300/55">
              Accountability Audits
            </div>
            <div className="my-3 h-px bg-indigo-200/60 xl:hidden dark:bg-indigo-500/20" />
            <nav className="space-y-1">
              {auditTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    title={tab.label}
                    onClick={() => selectTab(tab.id)}
                    className={`touch-press relative flex w-full items-center justify-center gap-2.5 rounded-2xl px-2.5 py-2.5 text-xs font-bold transition xl:justify-start xl:px-3 ${
                      isActive
                        ? 'bg-gradient-to-r from-[#8676ff] to-[#5e50f5] text-white shadow-lg shadow-indigo-600/35'
                        : 'text-slate-600 hover:bg-indigo-50 hover:text-[#17173b] dark:text-indigo-200/75 dark:hover:bg-white/6 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="hidden flex-1 truncate text-left xl:inline">{tab.label}</span>
                    {tab.badge && (
                      <span
                        className={`font-mono-num hidden rounded-md px-1.5 py-0.5 text-[9.5px] font-bold xl:inline ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-rose-500/15 text-rose-700 dark:text-[#ff477e]'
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

          {/* Sidebar Footer: Purpose + Compact Status */}
          <div className="mt-3 border-t border-indigo-200/70 pt-3 dark:border-indigo-500/18">
            <button
              type="button"
              onClick={() => {
                haptics.tap();
                setPurposeOpen(true);
              }}
              title="Why KudinKatsina Exists"
              className="touch-press flex w-full items-center justify-center gap-2 rounded-2xl border border-indigo-200/80 bg-indigo-50/70 px-2.5 py-2 text-xs font-bold text-indigo-700 hover:border-[#8676ff] xl:justify-start xl:px-3 dark:border-indigo-500/25 dark:bg-[#13132c] dark:text-indigo-200"
            >
              <Info className="h-4 w-4 shrink-0 text-[#8676ff] dark:text-[#00e5ff]" />
              <span className="hidden truncate xl:inline">Why This Exists</span>
            </button>
          </div>
        </aside>

        {/* RIGHT MAIN WORKSPACE COLUMN */}
        <div className="flex min-w-0 flex-1 flex-col pb-24 lg:pb-8">
          {/* Sleek Floating Top Utility Header */}
          <header className="sticky top-[3px] z-40 border-b border-indigo-200/70 bg-white/85 backdrop-blur-xl transition-colors dark:border-indigo-500/18 dark:bg-[#080818]/85">
            <div className="mx-auto flex h-15 max-w-[1440px] items-center justify-between gap-3 px-3.5 sm:px-6">
              {/* Mobile Brand OR Desktop Active Module Breadcrumb */}
              <div className="flex min-w-0 items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => selectTab('simple')}
                  className="touch-press flex items-center gap-2 lg:hidden"
                >
                  <div className="orion-orb flex h-9 w-9 shrink-0 items-center justify-center rounded-full p-[2.5px]">
                    <div className="flex h-full w-full items-center justify-center rounded-full bg-white text-xs font-extrabold text-[#17173b] dark:bg-[#0b0b1d] dark:text-white">
                      K₦
                    </div>
                  </div>
                  <div className="leading-tight text-left">
                    <div className="font-editorial text-base font-extrabold text-[#17173b] dark:text-white">KudinKatsina</div>
                    <div className="text-[10px] font-semibold text-indigo-600 dark:text-[#00e5ff]">{activeTabMeta.label}</div>
                  </div>
                </button>

                <div className="hidden min-w-0 items-center gap-3 lg:flex">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-editorial truncate text-base font-extrabold text-[#17173b] dark:text-white">
                        {activeTabMeta.label}
                      </span>
                      <span className="rounded-full border border-indigo-400/30 bg-indigo-500/12 px-2.5 py-0.5 font-mono-num text-[10px] font-bold text-indigo-700 dark:text-[#10f5a8]">
                        {formatMoneyBn(LEDGER_DATA.summary_kpis.combined_inflow_envelope_bn, currencyMode, fxRate)} TRACKED
                      </span>
                    </div>
                    <p className="truncate text-[11px] font-medium text-slate-500 dark:text-indigo-300/70">
                      {activeTabMeta.desc}
                    </p>
                  </div>
                </div>
              </div>

              {/* RIGHT CONTROLS: Purpose (Mobile) + Currency + Tactile Dark/Light Orion Switch */}
              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => {
                    haptics.tap();
                    setPurposeOpen(true);
                  }}
                  aria-label="Open platform purpose"
                  className="touch-press inline-flex items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50/80 p-1.5 text-indigo-700 lg:hidden dark:border-indigo-500/25 dark:bg-[#13132b] dark:text-[#00e5ff]"
                >
                  <Info className="h-4 w-4" />
                </button>

                {/* Mobile 1-tap currency pill */}
                <button
                  type="button"
                  onClick={cycleCurrencyMobile}
                  aria-label="Switch currency unit"
                  className="touch-press font-mono-num rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-bold text-indigo-700 sm:hidden dark:border-indigo-500/25 dark:bg-[#13132b] dark:text-[#00e5ff]"
                >
                  {currencyMode === 'NGN_BN' ? '₦B' : currencyMode === 'NGN_M' ? '₦M' : 'USD'}
                </button>

                {/* Tablet/Desktop currency segmented pill */}
                <div className="hidden items-center rounded-xl border border-indigo-200/90 bg-indigo-50/80 p-0.5 text-[11px] sm:inline-flex dark:border-indigo-500/25 dark:bg-[#111128]">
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
                      className={`font-mono-num rounded-lg px-2.5 py-1 font-bold transition ${
                        currencyMode === mode
                          ? 'bg-gradient-to-r from-[#8676ff] to-[#5e50f5] text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 dark:text-indigo-200/75 dark:hover:text-white'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                {currencyMode === 'USD_M' && (
                  <label className="hidden items-center gap-1 rounded-xl border border-indigo-200 bg-white px-2 py-1 text-[11px] xl:flex dark:border-indigo-500/25 dark:bg-[#111128]">
                    <span className="text-slate-500 dark:text-indigo-300/70">₦/$</span>
                    <input
                      type="number"
                      min={800}
                      max={2500}
                      step={50}
                      value={fxRate}
                      onChange={(e) => setFxRate(Math.max(400, Number(e.target.value) || 1550))}
                      className="font-mono-num w-12 bg-transparent text-right font-bold text-indigo-700 focus:outline-none dark:text-[#00e5ff]"
                    />
                  </label>
                )}

                {/* Orion Dual Dark / Light Switch */}
                <div
                  role="group"
                  aria-label="Theme mode switch"
                  className="inline-flex items-center rounded-xl border border-indigo-200/90 bg-indigo-50/90 p-0.5 dark:border-indigo-500/25 dark:bg-[#111128]"
                >
                  <button
                    type="button"
                    onClick={() => setThemeMode('dark')}
                    title="Orion Cosmic Dark Mode"
                    aria-label="Switch to Dark Mode"
                    className={`touch-press inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                      isDark
                        ? 'bg-gradient-to-r from-[#8676ff] to-[#5e50f5] text-white shadow-sm'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <Moon className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Dark</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setThemeMode('light')}
                    title="Orion Frost Light Mode"
                    aria-label="Switch to Light Mode"
                    className={`touch-press inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                      !isDark
                        ? 'bg-gradient-to-r from-[#8676ff] to-[#5e50f5] text-white shadow-sm'
                        : 'text-indigo-300/70 hover:text-white'
                    }`}
                  >
                    <Sun className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Light</span>
                  </button>
                </div>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="mx-auto w-full max-w-[1440px] flex-1 px-3.5 py-5 sm:px-6 sm:py-6">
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
          <footer className="mt-8 border-t border-indigo-200/70 bg-white/70 py-5 dark:border-indigo-500/18 dark:bg-[#080818]/75">
            <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 text-[11px] text-slate-600 sm:px-6 dark:text-indigo-300/75">
              <div className="flex flex-wrap items-center gap-2">
                <span>
                  <strong className="text-[#17173b] dark:text-white">KudinKatsina</strong> (
                  <span className="font-mono-num font-bold text-indigo-700 dark:text-[#00e5ff]">www.kudinkasina.com.ng</span>) · Non-Partisan Open-Source Observatory · {LEDGER_DATA.summary_kpis.as_of_date}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    haptics.tap();
                    setPurposeOpen(true);
                  }}
                  className="font-bold text-indigo-700 underline underline-offset-2 hover:text-indigo-500 dark:text-[#10f5a8]"
                >
                  Why This Exists
                </button>
              </div>
              <div>
                25 Verified Source Groups · Katsina BPRs · NBS · FAAC · BudgIT · SolaceBase · geoBoundaries ADM1/ADM2 · ACLED
              </div>
            </div>
          </footer>
        </div>
      </div>

      {/* CIVIC PURPOSE & MISSION WELCOME POPUP (English & Hausa) */}
      <PurposeModal
        open={purposeOpen}
        onClose={() => setPurposeOpen(false)}
        onNavigateTab={(t) => selectTab(t as TabId)}
      />

      {/* DESKTOP FLOATING QUICK-LAUNCH AI BUTTON */}
      {activeTab !== 'chat' && (
        <button
          type="button"
          onClick={() => selectTab('chat')}
          aria-label="Open KudinKatsina Gemini AI Chat (Hausa & English)"
          className="touch-press fixed right-6 bottom-6 z-30 hidden items-center gap-2 rounded-full border border-cyan-300/40 bg-gradient-to-r from-[#8676ff] via-[#5e50f5] to-[#00b4d8] px-4 py-3 text-xs font-extrabold text-white shadow-2xl shadow-indigo-950/60 transition hover:scale-[1.03] lg:inline-flex"
        >
          <MessageSquareText className="h-4 w-4" />
          <span>Ask Gemini AI</span>
          <span className="rounded-full bg-white/20 px-1.5 py-0.5 font-mono-num text-[9.5px]">HA / EN</span>
        </button>
      )}

      {/* NATIVE MOBILE FIXED BOTTOM NAVIGATION BAR */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-indigo-200/80 bg-white/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_-12px_rgba(23,23,59,0.22)] backdrop-blur-xl lg:hidden dark:border-indigo-500/20 dark:bg-[#09091c]/95"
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
                      ? 'bg-gradient-to-r from-[#8676ff] to-[#00b4d8] text-white shadow-md shadow-indigo-900/40'
                      : 'text-slate-500 dark:text-indigo-300/70'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <span
                  className={`mt-0.5 text-[10px] font-bold ${
                    isActive ? 'text-indigo-700 dark:text-[#00e5ff]' : 'text-slate-500 dark:text-indigo-300/65'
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
                  ? 'bg-gradient-to-r from-[#8676ff] to-[#00b4d8] text-white shadow-md'
                  : 'text-slate-500 dark:text-indigo-300/70'
              }`}
            >
              <Menu className="h-4 w-4" />
            </div>
            <span
              className={`mt-0.5 text-[10px] font-bold ${
                isMoreTabActive || moreSheetOpen ? 'text-indigo-700 dark:text-[#00e5ff]' : 'text-slate-500 dark:text-indigo-300/65'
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
          className="fixed inset-0 z-50 flex items-end bg-black/65 backdrop-blur-xs lg:hidden"
          onClick={() => {
            haptics.tap();
            setMoreSheetOpen(false);
          }}
        >
          <div
            className="max-h-[82vh] w-full overflow-y-auto rounded-t-3xl border-t border-indigo-200 bg-white px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl dark:border-indigo-500/25 dark:bg-[#0d0d22]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-indigo-200 dark:bg-indigo-800" />
            <div className="mb-3 flex items-center justify-between">
              <div>
                <div className="font-editorial text-lg font-bold text-slate-900 dark:text-white">All Audit Modules</div>
                <div className="text-[11px] text-slate-500 dark:text-indigo-300/70">Tap any section to jump directly</div>
              </div>
              <button
                onClick={() => {
                  haptics.tap();
                  setMoreSheetOpen(false);
                }}
                className="rounded-xl bg-indigo-50 p-2 text-slate-600 dark:bg-indigo-900/50 dark:text-indigo-200"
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
                        ? 'border-[#8676ff] bg-indigo-50 dark:border-[#00e5ff]/60 dark:bg-indigo-500/20'
                        : 'border-indigo-100 bg-[#f6f8ff] dark:border-indigo-500/18 dark:bg-[#13132c]'
                    }`}
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        isActive
                          ? 'bg-gradient-to-r from-[#8676ff] to-[#00b4d8] text-white'
                          : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/18 dark:text-[#00e5ff]'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-slate-900 dark:text-white">{tab.label}</div>
                      <div className="text-[11px] text-slate-500 dark:text-indigo-300/75">{tab.desc}</div>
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
