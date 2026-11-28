import React, { useState } from 'react';
import {
  Activity,
  Calculator,
  Database,
  FileSearch,
  Landmark,
  Map,
  Menu,
  Moon,
  Plane,
  ShieldAlert,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { LEDGER_DATA } from './data/ledgerData';
import type { CurrencyMode } from './utils/format';
import { ThemeProvider, useTheme } from './components/ThemeContext';
import { SourceProvider } from './components/SourceContext';
import { haptics } from './utils/haptics';
import { SimpleGuideTab } from './views/SimpleGuideTab';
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
}[] = [
  { id: 'simple', label: 'Plain English Guide', shortLabel: 'Simple', desc: 'Zero-jargon ₦100 breakdown & LGA lookup for everyone', icon: Sparkles, badge: 'Start' },
  { id: 'overview', label: 'Follow the Money', shortLabel: 'Money', desc: 'Interactive Sankey flows & zoomable capital treemap', icon: Activity },
  { id: 'lgas', label: '34 LGAs Map & FAAC', shortLabel: 'Map', desc: 'Katsina-locked Mapbox WebGL map & 31-month heatmap', icon: Map, badge: '34' },
  { id: 'fiscal', label: 'Budgets & Monthly FAAC', shortLabel: 'Budgets', desc: '2023–2026 annual budgets & 31-month State/LGA FAAC', icon: Landmark },
  { id: 'travels', label: 'Travels & Overheads', shortLabel: 'Travels', desc: 'Governor travel, catering, vehicles & Abuja lodges', icon: Plane },
  { id: 'security', label: 'Security Audit', shortLabel: 'Security', desc: '₦36.85B security spend, fleet estimator & frontline map', icon: ShieldAlert },
  { id: 'projects', label: 'Projects & Questions (?)', shortLabel: 'Projects', desc: '26 verified projects, unit costs & 41 open questions', icon: FileSearch },
  { id: 'benchmarks', label: 'Cost Simulator', shortLabel: 'Costs', desc: 'Road ₦/km comparator & Even-at-High-Cost stress test', icon: Calculator },
  { id: 'transparency', label: 'TSA & 25 Sources', shortLabel: 'Sources', desc: 'TSA pledge audit, BudgIT SFTL & CSV/JSON exports', icon: Database },
];

const MOBILE_PRIMARY_TABS: TabId[] = ['simple', 'overview', 'lgas', 'fiscal'];
const MOBILE_MORE_TABS: TabId[] = ['travels', 'security', 'projects', 'benchmarks', 'transparency'];

const Shell: React.FC = () => {
  const { isDark, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<TabId>('simple');
  const [currencyMode, setCurrencyMode] = useState<CurrencyMode>('NGN_BN');
  const [fxRate, setFxRate] = useState<number>(LEDGER_DATA.metadata.default_fx_ngn_per_usd);
  const [projectSearchSeed, setProjectSearchSeed] = useState('');
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);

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

  return (
    <div className="bg-naija-canvas min-h-screen pb-24 text-slate-900 lg:pb-8 dark:text-emerald-50">
      {/* Official Nigerian Flag Ribbon (Green - White - Green) */}
      <div className="naija-flag-ribbon sticky top-0 z-40 h-1.5 w-full" />

      {/* Top Native-Style Civic Header */}
      <header className="sticky top-1.5 z-30 border-b border-emerald-200/90 bg-white/92 backdrop-blur-md dark:border-emerald-900/70 dark:bg-[#04120c]/92">
        <div className="mx-auto max-w-[1440px] px-3.5 py-2.5 sm:px-6 sm:py-3.5">
          <div className="flex items-center justify-between gap-2">
            {/* Brand Emblem */}
            <button
              type="button"
              onClick={() => selectTab('simple')}
              className="touch-press flex items-center gap-2.5 text-left"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#008751] text-white shadow-md shadow-emerald-900/20 sm:h-10 sm:w-10">
                <span className="font-editorial text-lg font-extrabold leading-none">K₦</span>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-editorial text-lg font-extrabold tracking-tight text-[#005c37] sm:text-xl dark:text-white">
                    KudinKatsina
                  </span>
                  <span className="hidden rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-[#006b3f] sm:inline dark:bg-emerald-500/20 dark:text-emerald-300">
                    OSINT · 2023–2026
                  </span>
                </div>
                <p className="text-[10.5px] font-medium text-slate-500 sm:text-xs dark:text-emerald-300/75">
                  Katsina State &amp; 34 LGAs Public Money Observatory
                </p>
              </div>
            </button>

            {/* Compact Native Right Controls */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Mobile 1-tap currency cycle */}
              <button
                type="button"
                onClick={cycleCurrencyMobile}
                className="touch-press font-mono-num rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-xs font-bold text-[#006b3f] sm:hidden dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
              >
                {currencyMode === 'NGN_BN' ? '₦B' : currencyMode === 'NGN_M' ? '₦M' : 'USD'}
              </button>

              {/* Desktop currency segmented control */}
              <div className="hidden rounded-xl border border-emerald-200 bg-emerald-50/80 p-1 text-xs sm:inline-flex dark:border-emerald-800/80 dark:bg-emerald-950">
                {(
                  [
                    ['NGN_BN', '₦ Billions'],
                    ['NGN_M', '₦ Millions'],
                    ['USD_M', 'USD'],
                  ] as const
                ).map(([mode, lbl]) => (
                  <button
                    key={mode}
                    onClick={() => { haptics.tap(); setCurrencyMode(mode); }}
                    className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                      currencyMode === mode
                        ? 'bg-[#008751] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 dark:text-emerald-200'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              {currencyMode === 'USD_M' && (
                <label className="hidden items-center gap-1 rounded-xl border border-emerald-200 bg-white px-2.5 py-1.5 text-xs sm:flex dark:border-emerald-800 dark:bg-emerald-950">
                  <span className="text-slate-500 dark:text-emerald-300/70">₦/$:</span>
                  <input
                    type="number"
                    min={800}
                    max={2500}
                    step={50}
                    value={fxRate}
                    onChange={(e) => setFxRate(Math.max(400, Number(e.target.value) || 1550))}
                    className="font-mono-num w-14 bg-transparent text-right font-bold text-[#006b3f] focus:outline-none dark:text-emerald-300"
                  />
                </label>
              )}

              {/* Daylight Nigerian Green-White / Night Mode Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle Light/Dark theme"
                className="touch-press flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-[#006b3f] hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Desktop 9-Tab Civic Navigation Rail */}
          <nav className="no-scrollbar mt-3 hidden gap-1.5 overflow-x-auto pb-0.5 lg:flex" aria-label="Primary Navigation">
            {ALL_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => selectTab(tab.id)}
                  className={`touch-press inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                    isActive
                      ? 'bg-[#008751] text-white shadow-sm shadow-emerald-900/20'
                      : 'text-slate-600 hover:bg-emerald-50 hover:text-[#005c37] dark:text-emerald-200/80 dark:hover:bg-emerald-950/70 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span
                      className={`font-mono-num rounded-md px-1.5 py-0.5 text-[9px] font-bold ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-emerald-100 text-[#006b3f] dark:bg-emerald-500/20 dark:text-emerald-300'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Mobile Quick Active Section Pill Strip */}
          <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto lg:hidden">
            {ALL_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => selectTab(tab.id)}
                  className={`touch-press shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    isActive
                      ? 'bg-[#008751] text-white'
                      : 'border border-emerald-200 bg-white text-slate-600 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-200'
                  }`}
                >
                  {tab.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1440px] px-3.5 py-5 sm:px-6 sm:py-6">
        {activeTab === 'simple' && (
          <SimpleGuideTab currencyMode={currencyMode} fxRate={fxRate} onNavigateTab={(t) => selectTab(t as TabId)} />
        )}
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

      {/* Desktop Footer */}
      <footer className="mt-8 border-t border-emerald-200/80 bg-white/80 py-5 dark:border-emerald-900/60 dark:bg-[#04120c]/80">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 text-[11px] text-slate-600 sm:px-6 dark:text-emerald-300/70">
          <div>
            <strong className="text-[#005c37] dark:text-white">KudinKatsina</strong> · Non-Partisan Open-Source Public Finance Observatory · {LEDGER_DATA.summary_kpis.as_of_date}
          </div>
          <div>
            25 Verified Source Groups · Katsina BPRs · NBS · FAAC · BudgIT · SolaceBase · WikkiTimes · NigeriaOpenData · OurNigeria · ACLED
          </div>
        </div>
      </footer>

      {/* NATIVE MOBILE FIXED BOTTOM NAVIGATION BAR (Thumb-Ergonomic + Haptic) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-emerald-200 bg-white/96 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-8px_28px_-12px_rgba(0,66,37,0.18)] backdrop-blur-lg lg:hidden dark:border-emerald-900/80 dark:bg-[#04140d]/96"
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
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition ${
                    isActive
                      ? 'bg-[#008751] text-white shadow-xs'
                      : 'text-slate-500 dark:text-emerald-300/70'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <span
                  className={`mt-0.5 text-[10px] font-bold ${
                    isActive ? 'text-[#006b3f] dark:text-emerald-300' : 'text-slate-500 dark:text-emerald-300/65'
                  }`}
                >
                  {tab.shortLabel}
                </span>
              </button>
            );
          })}

          {/* More Sheet Button */}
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
                  ? 'bg-[#008751] text-white shadow-xs'
                  : 'text-slate-500 dark:text-emerald-300/70'
              }`}
            >
              <Menu className="h-4 w-4" />
            </div>
            <span
              className={`mt-0.5 text-[10px] font-bold ${
                isMoreTabActive || moreSheetOpen ? 'text-[#006b3f] dark:text-emerald-300' : 'text-slate-500 dark:text-emerald-300/65'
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
          className="fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-xs lg:hidden"
          onClick={() => { haptics.tap(); setMoreSheetOpen(false); }}
        >
          <div
            className="w-full rounded-t-3xl border-t border-emerald-200 bg-white px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl dark:border-emerald-800 dark:bg-[#061811]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-emerald-200 dark:bg-emerald-800" />
            <div className="mb-3 flex items-center justify-between">
              <div>
                <div className="font-editorial text-lg font-bold text-slate-900 dark:text-white">Explore All Modules</div>
                <div className="text-[11px] text-slate-500 dark:text-emerald-300/70">Tap any audit section to jump directly</div>
              </div>
              <button
                onClick={() => { haptics.tap(); setMoreSheetOpen(false); }}
                className="rounded-xl bg-emerald-50 p-2 text-slate-600 dark:bg-emerald-950 dark:text-emerald-200"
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
                        ? 'border-[#008751] bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-900/40'
                        : 'border-emerald-100 bg-[#f7fbf8] dark:border-emerald-900/60 dark:bg-emerald-950/40'
                    }`}
                  >
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${isActive ? 'bg-[#008751] text-white' : 'bg-emerald-100 text-[#006b3f] dark:bg-emerald-900/60 dark:text-emerald-300'}`}>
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
