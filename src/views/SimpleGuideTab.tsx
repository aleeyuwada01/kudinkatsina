import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  Calendar,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Coins,
  Compass,
  Gamepad2,
  Globe,
  HelpCircle,
  Landmark,
  Map as MapIcon,
  MapPin,
  Plane,
  Puzzle,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { LEDGER_DATA } from '../data/ledgerData';
import { INEC_2027_ELECTIONS } from '../data/dailyDecideCards';
import { ALT_REALITY_VISUALS, getSectorVisual, SITE_VISUALS } from '../data/projectVisuals';
import { useInecCountdown } from '../hooks/useInecCountdown';
import { useMyLga } from '../hooks/useMyLga';
import { FearItselfTagline } from '../components/FearItselfTagline';
import { KatsinaGlobe3D } from '../components/KatsinaGlobe3D';
import { KatsinaMapboxMap } from '../components/KatsinaMapboxMap';
import { ProminentLgaChecker } from '../components/ProminentLgaChecker';
import {
  OrionActivityBar,
  OrionDonutRingCard,
  OrionDynamicsStrip,
  OrionEqualizerCard,
  OrionHorizontalBarsCard,
  OrionIconStatTile,
} from '../components/OrionWidgets';
import { SourcePills } from '../components/SourcePills';
import { type CurrencyMode, formatMoneyBn } from '../utils/format';
import { haptics } from '../utils/haptics';

interface SimpleGuideTabProps {
  currencyMode: CurrencyMode;
  fxRate: number;
  onNavigateTab: (tab: string) => void;
}

const JARGON_ITEMS = [
  {
    term: 'FAAC (Federal Government Monthly Sharing)',
    simple:
      'Every month, Nigeria collects oil revenue, company taxes, and VAT into a national pot and shares it among the Federal Government, all 36 states, and all 774 Local Governments. For Katsina, FAAC is by far the biggest source of public money.',
    sourceIds: ['SRC-01', 'SRC-25'],
  },
  {
    term: 'IGR (Internally Generated Revenue)',
    simple:
      'Money Katsina State collects inside Katsina itself — taxes from salaries (PAYE), businesses, markets, licenses, and fees. Official Q4 2025 BPR recorded ₦46.60B Independent Revenue while NBS reported ₦64.29B consolidated 2025 IGR (a ₦17.69B reconciliation variance flagged for audit clarity).',
    sourceIds: ['SRC-27', 'SRC-06', 'SRC-11'],
  },
  {
    term: 'TSA (Treasury Single Account / "One Account")',
    simple:
      'Putting all government bank accounts into ONE central treasury account so money cannot hide in dozens of commercial bank accounts. Governor Radda signed this directive on July 3, 2023 — it works internally for government accounting, but there is NO public website where everyday citizens can watch payments live.',
    sourceIds: ['SRC-11', 'SRC-02'],
  },
  {
    term: 'Capital vs. Recurrent Spending',
    simple:
      'Recurrent = running government (salaries, pensions, fuel, travel, catering, debt repayments). Capital = building lasting things citizens use (roads, schools, hospitals, water pipes, tractors). Budgets promise 72%–81% Capital, but actual cash often hits Recurrent faster than Capital.',
    sourceIds: ['SRC-03', 'SRC-04'],
  },
  {
    term: 'BPR (Budget Performance Report)',
    simple:
      'A quarterly report card published by the state showing how much money ACTUALLY came in and how much was ACTUALLY spent — not just what politicians promised on paper. Katsina publishes these on time (16/16 on BudgIT).',
    sourceIds: ['SRC-02', 'SRC-03'],
  },
  {
    term: 'Open Contracting / e-Procurement (OCDS)',
    simple:
      'A public portal listing every single contract: who won it, how much it costs per kilometer or item, and whether it was finished. BudgIT gave Katsina only 5 out of 11 here — that is why hundreds of billions in capital spending cannot be verified project-by-project yet.',
    sourceIds: ['SRC-02'],
  },
  {
    term: 'SJLGA (State–Local Government Joint Account)',
    simple:
      'The shared account through which federal money for Katsina\'s 34 Local Governments passes. Even though Katsina\'s 34 councils received ₦555.66 billion Net (₦574.16B Gross-inclusive) from Abuja since June 2023, zero of the 34 councils publish quarterly spending reports online.',
    sourceIds: ['SRC-20', 'SRC-21', 'SRC-07'],
  },
  {
    term: 'Debt Servicing',
    simple:
      'Paying back old loans and interest every year. In the first 9 months of 2026, Katsina paid ₦24.24 billion in debt servicing — equal to 55.3% of all internal taxes (IGR) collected in that period.',
    sourceIds: ['SRC-04', 'SRC-08'],
  },
];

export const SimpleGuideTab: React.FC<SimpleGuideTabProps> = ({
  currencyMode,
  fxRate,
  onNavigateTab,
}) => {
  const [familyMode, setFamilyMode] = useState<'person' | 'household'>('household');
  const { lga: myLga, setMyLga: setMyLgaName } = useMyLga();
  const [heroVisual, setHeroVisual] = useState<'globe' | 'map'>('globe');
  const [heroMapMode, setHeroMapMode] = useState<'faac' | 'security' | 'zone' | 'projects'>('faac');
  const [openJargon, setOpenJargon] = useState<number | null>(0);
  // Live 1-second INEC countdown: day count drops automatically at midnight WAT
  const govCountdown = useInecCountdown('governorship', 1000);
  const pad2 = (n: number) => String(n).padStart(2, '0');

  const k = LEDGER_DATA.summary_kpis;
  const totalProjPop = useMemo(
    () => LEDGER_DATA.lgas.reduce((acc, l) => acc + l.pop_proj, 0),
    []
  ); // ~10.36M projected residents across 34 LGAs

  // Per person & per household of 6 across ~10.36M projected residents
  const totalNaira = k.combined_inflow_envelope_bn * 1e9;
  const perPersonNgn = Math.round(totalNaira / totalProjPop);
  const perHouseholdNgn = perPersonNgn * 6;

  // "If Katsina's ₦2.09 Trillion De-Duplicated Inflows Were ₦100"
  const naira100In = [
    { label: 'Abuja State FAAC', naira: 46, color: 'bg-[#008751]', desc: '₦960.0B sent to State Govt' },
    { label: 'Abuja 34-LGA Net FAAC', naira: 27, color: 'bg-emerald-500', desc: '₦555.7B net sent for 34 LGAs' },
    { label: 'Grants & Cap Receipts', naira: 21, color: 'bg-sky-600', desc: '₦435.9B grants, aid & CDF (excl. OB)' },
    { label: 'Katsina BPR IGR', naira: 6, color: 'bg-teal-500', desc: '₦138.2B local BPR revenue' },
  ];

  const naira100Out = [
    { label: 'State Capital Cash (BPR)', naira: 44, color: 'bg-[#008751]', desc: '₦913.3B post-inaug (₦892.5B FY24–Q3 26)' },
    { label: 'Unverified 34-LGA Spend (?)', naira: 26, color: 'bg-violet-600', desc: '₦555.7B net inflows · 0/34 LGA BPRs' },
    { label: 'Salaries, Overheads & Debt', naira: 20, color: 'bg-slate-600', desc: '₦410.5B post-inaug recurrent cash' },
    { label: 'Cash Bal & Carryover Var (?)', naira: 10, color: 'bg-amber-500', desc: '₦210.3B incl. ₦144.0B Closing→Opening gap' },
  ];

  const fy25MonthlyBars = useMemo(
    () => LEDGER_DATA.lga_monthly_series.filter((m) => m.year === 2025).map((m) => m.gross_bn),
    []
  );

  const verifiedInflowPct = Number(((k.strict_verified_inflows_bn / k.combined_inflow_envelope_bn) * 100).toFixed(1));
  const capPctOfPostInaug = Number(((k.state_capital_actual_2023_2026q3_bn / k.post_inaug_state_exp_bn) * 100).toFixed(1));

  return (
    <div className="animate-tab-in space-y-6">
      {/* OFFICIAL INEC 2027 ELECTION COUNTDOWN CALLOUT STRIP */}
      <div className="civic-card flex flex-col justify-between gap-3 rounded-2xl border-l-4 border-l-[#008751] p-4 sm:flex-row sm:items-center sm:px-5">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#008751]/12 text-[#008751] dark:text-emerald-400">
            <Calendar className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-num text-sm font-bold text-slate-950 dark:text-white">
                {govCountdown.totalDaysLeft} Days to Katsina Governorship Election
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono-num text-[11px] font-semibold text-slate-600 dark:bg-white/8 dark:text-slate-300">
                {INEC_2027_ELECTIONS.governorship.displayDateEn}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              {govCountdown.totalDaysLeft} daily &ldquo;Decide&rdquo; poster cards synced to INEC&apos;s official timetable — every download is stamped with today&apos;s live date &amp; countdown.
            </p>

            {/* LIVE TICKING TIMER — days drop by one automatically at midnight (WAT) */}
            <div className="mt-3 grid max-w-sm grid-cols-4 gap-1.5 sm:flex sm:max-w-none sm:flex-wrap sm:items-center sm:gap-2" role="timer" aria-label={`${govCountdown.totalDaysLeft} days to the Katsina governorship election`}>
              {[
                { label: 'Days', value: String(govCountdown.totalDaysLeft), strong: true },
                { label: 'Hrs', value: pad2(govCountdown.rollover.hours), strong: false },
                { label: 'Min', value: pad2(govCountdown.rollover.minutes), strong: false },
                { label: 'Sec', value: pad2(govCountdown.rollover.seconds), strong: false },
              ].map((t) => (
                <div
                  key={t.label}
                  className={`flex min-w-0 flex-col items-center rounded-xl border px-1.5 py-1.5 sm:min-w-[54px] sm:px-2.5 ${
                    t.strong
                      ? 'border-[#008751]/45 bg-[#008751]/10'
                      : 'border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-white/[0.04]'
                  }`}
                >
                  <span className="font-mono-num text-base leading-none font-bold text-slate-950 tabular-nums sm:text-lg dark:text-white">
                    {t.value}
                  </span>
                  <span className="mt-1 text-[8.5px] font-semibold tracking-wider text-slate-500 uppercase sm:text-[9px] dark:text-slate-400">
                    {t.label}
                  </span>
                </div>
              ))}
              <span className="col-span-4 mt-1 text-[11px] leading-snug text-slate-500 sm:ml-1 sm:mt-0 sm:max-w-[210px] dark:text-slate-400">
                Next daily card unlocks at midnight (WAT) · polls open 8:30 AM
              </span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            haptics.select();
            onNavigateTab('decide');
          }}
          className="touch-press inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#008751] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#006b3f]"
        >
          <span>Open Daily Decide Deck ({govCountdown.totalDaysLeft})</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* THE FIFTH ESTATE OPENING BROADCAST TAGLINE (FDR 1933) + ALTERNATE REALITY KATSINA HERO SHOWCASE */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <FearItselfTagline variant="hero" />
        </div>

        <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl border-2 border-emerald-400/45 bg-slate-950 p-5 text-white shadow-xl sm:p-7 lg:col-span-5">
          <img
            src={ALT_REALITY_VISUALS.solar}
            alt="Alternate Reality Katsina community solar mini-grid preview"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/70 to-slate-950/45" />

          <div className="relative z-10 space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/50 bg-emerald-500/25 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-emerald-200">
              <Compass className="h-3.5 w-3.5" />
              <span>Alternate Reality Katsina · 7-Sector Model</span>
            </span>
            <h2 className="font-editorial text-2xl leading-tight font-extrabold text-white sm:text-[26px]">
              How ₦892.49B Could Be Spread Across 7 Core Katsina Sectors
            </h2>
            <p className="text-sm leading-relaxed text-slate-100/95 sm:text-[15px]">
              Non-partisan budget allocation model across 7 priorities: <strong className="text-rose-300">₦120B frontline security</strong> (85 outposts &amp; fleet), <strong className="text-amber-300">520 community solar grids</strong> (12–16 hr/day), <strong className="text-emerald-300">361 Ward PHCs</strong>, <strong className="text-sky-300">10,800 classrooms</strong>, <strong className="text-cyan-300">3,249 boreholes</strong> &amp; <strong className="text-white">180 km farm roads</strong>.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              haptics.select();
              onNavigateTab('alternate');
            }}
            className="touch-press relative z-10 mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 px-5 py-3.5 text-sm font-black text-slate-950 shadow-lg hover:bg-amber-300"
          >
            <span>Explore Alternate Reality Katsina</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* EDITORIAL MORAL & CIVIC CALL TO ACTION (PROPHETIC HADITH + EINSTEIN) */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Prophetic Hadith Sanctuary Card */}
        <figure className="relative overflow-hidden rounded-2xl border border-amber-400/35 bg-gradient-to-br from-[#06241b] via-[#051d16] to-[#03130e] p-5 text-white shadow-sm sm:p-6 lg:col-span-7">
          <div className="pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full bg-amber-400/10 blur-2xl" />
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/12 px-3 py-0.5 text-[11px] font-bold tracking-wider text-amber-200 uppercase">
              <span>ﷺ Prophetic Guidance</span>
            </span>
            <span className="text-xs font-medium text-emerald-200/80">Sahih Muslim 49</span>
          </div>
          <blockquote className="font-editorial text-base leading-relaxed font-semibold text-white sm:text-lg">
            “Whoever among you sees an evil, let him change it with his hand; and if he is not able to do so, then with his tongue; and if he is not able to do so, then with his heart — and that is the weakest of faith.”
          </blockquote>
          <figcaption className="mt-3 text-sm font-bold text-amber-300">
            — Prophet Muhammad (ﷺ)
          </figcaption>
        </figure>

        {/* Albert Einstein Civic Action Card */}
        <figure className="civic-card relative flex flex-col justify-between overflow-hidden rounded-2xl border-l-4 border-l-amber-500 p-5 sm:p-6 lg:col-span-5">
          <div>
            <span className="inline-flex items-center rounded-full bg-amber-500/15 px-3 py-0.5 text-[11px] font-bold tracking-wider text-amber-800 uppercase dark:text-amber-300">
              Why Citizens Must Act
            </span>
            <blockquote className="font-editorial mt-2.5 text-base leading-relaxed font-semibold text-slate-900 italic sm:text-lg dark:text-slate-100">
              “The world is a dangerous place to live; not because of the people who are evil, but because of the people who don&apos;t do anything about it.”
            </blockquote>
          </div>
          <figcaption className="mt-3 flex items-center justify-between text-sm font-bold text-slate-700 dark:text-amber-300">
            <span>— Albert Einstein</span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Speak with facts · Act peacefully
            </span>
          </figcaption>
        </figure>
      </section>

      {/* EDITORIAL GENERAL STATISTICS + INTERACTIVE 3D GLOBE / KATSINA BORDERS HERO */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* LEFT COLUMN (General Statistics Panel) */}
        <div className="civic-card flex flex-col justify-between rounded-2xl p-5 sm:p-6 xl:col-span-4">
          <div className="space-y-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  General Statistics · 2023–2026
                </span>
                <button
                  type="button"
                  onClick={() => {
                    haptics.tap();
                    onNavigateTab('overview');
                  }}
                  className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#008751] hover:underline dark:text-emerald-400"
                >
                  Detail <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                De-Duplicated Post-Inauguration Public Inflows (NOT Total Spend)
              </div>
              <div className="font-mono-num mt-1 text-4xl font-bold tracking-tight text-slate-950 dark:text-white">
                {formatMoneyBn(k.combined_inflow_envelope_bn, currencyMode, fxRate)}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                <strong className="text-[#006b3f] dark:text-emerald-300">{formatMoneyBn(k.verified_state_exp_fy24_q326_bn, currencyMode, fxRate)}</strong> verified State cash exp (FY24–Q3 26; <strong>{formatMoneyBn(k.post_inaug_state_exp_bn, currencyMode, fxRate)}</strong> post-inaug). Excludes ₦80.36B Opening Balances &amp; pre-Radda H1 2023.
              </p>
            </div>

            <OrionActivityBar
              title={`De-Duplicated Inflow Split (${formatMoneyBn(k.combined_inflow_envelope_bn, currencyMode, fxRate)})`}
              sourceIds={['SRC-03', 'SRC-27', 'SRC-24', 'SRC-21']}
              segments={[
                { label: 'Abuja State FAAC', valueText: formatMoneyBn(960.03, currencyMode, fxRate), pct: 46, color: '#008751' },
                { label: '34-LGA Net FAAC', valueText: formatMoneyBn(555.66, currencyMode, fxRate), pct: 27, color: '#0284c7' },
                { label: 'Grants & CDF', valueText: formatMoneyBn(435.92, currencyMode, fxRate), pct: 21, color: '#4f46e5' },
                { label: 'Katsina BPR IGR', valueText: formatMoneyBn(138.17, currencyMode, fxRate), pct: 6, color: '#d97706' },
              ]}
            />
          </div>

          <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-1">
            <OrionIconStatTile
              icon={<Landmark className="h-4.5 w-4.5" />}
              variant="emerald"
              label="State Capital Actuals"
              valueText={formatMoneyBn(k.state_capital_actual_2023_2026q3_bn, currencyMode, fxRate)}
              subtext="Sankey flow & capital treemap"
              onClick={() => onNavigateTab('overview')}
            />
            <OrionIconStatTile
              icon={<ShieldAlert className="h-4.5 w-4.5" />}
              variant="rose"
              label="Disclosed Security Spend"
              valueText={formatMoneyBn(k.security_cumulative_bn, currencyMode, fxRate)}
              subtext="KSCWC · APCs · Hilux · 8 Frontline LGAs"
              onClick={() => onNavigateTab('security')}
            />
            <OrionIconStatTile
              icon={<Puzzle className="h-4.5 w-4.5" />}
              variant="violet"
              label="111+ Shareable Fact Cards"
              valueText="Download HD PNG"
              subtext="kudinkatsina.com · EN & Hausa"
              onClick={() => onNavigateTab('cards')}
            />
            <OrionIconStatTile
              icon={<Gamepad2 className="h-4.5 w-4.5" />}
              variant="cyan"
              label="Learn A–Z (3D Game)"
              valueText="Play 3D Money Road"
              subtext="Feynman method · Kid-friendly EN & Hausa"
              onClick={() => onNavigateTab('learn')}
            />
          </div>
        </div>

        {/* CENTER / RIGHT COLUMN (8 cols): INTERACTIVE 3D GLOBE <-> REAL KATSINA 34-LGA MAP */}
        <div className="space-y-5 xl:col-span-8">
          <div className="civic-card rounded-2xl p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {heroVisual === 'globe'
                    ? 'Interactive 3D WebGL Globe · Drag to Rotate'
                    : 'Authentic Katsina ADM1 & 34-LGA Borders · Click Any LGA'}
                </div>
                <h2 className="font-editorial text-lg font-bold text-slate-950 sm:text-xl dark:text-white">
                  {heroVisual === 'globe'
                    ? 'Katsina Public Finance Observatory — 3D Geographic View'
                    : 'Katsina State 34-LGA Borders & Hex-Matrix Map'}
                </h2>
              </div>

              {/* Clean Segmented Toggle: 3D Globe | 34-LGA Borders Map */}
              <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100/80 p-1 dark:border-white/10 dark:bg-white/[0.05]">
                <button
                  type="button"
                  onClick={() => {
                    haptics.tap();
                    setHeroVisual('globe');
                  }}
                  className={`touch-press inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    heroVisual === 'globe'
                      ? 'bg-white text-slate-950 shadow-xs dark:bg-white/12 dark:text-white'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>3D Globe</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    haptics.tap();
                    setHeroVisual('map');
                  }}
                  className={`touch-press inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    heroVisual === 'map'
                      ? 'bg-white text-slate-950 shadow-xs dark:bg-white/12 dark:text-white'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <MapIcon className="h-3.5 w-3.5" />
                  <span>34-LGA Map</span>
                </button>
              </div>
            </div>

            {heroVisual === 'globe' ? (
              <KatsinaGlobe3D
                selectedLga={myLga}
                onSelectLga={(lga) => setMyLgaName(lga.name)}
                onOpenFullMap={() => setHeroVisual('map')}
              />
            ) : (
              <>
                <div className="mb-3 flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      ['faac', 'FAAC Heat'],
                      ['security', 'Security'],
                      ['zone', 'Zones'],
                      ['projects', 'Projects'],
                    ] as const
                  ).map(([m, lbl]) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        haptics.tap();
                        setHeroMapMode(m);
                      }}
                      className={`touch-press rounded-lg px-3 py-1 text-xs font-semibold transition ${
                        heroMapMode === m
                          ? 'bg-[#008751] text-white'
                          : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                <KatsinaMapboxMap
                  selectedLga={myLga}
                  onSelectLga={(lga) => setMyLgaName(lga.name)}
                  colorMode={heroMapMode}
                  compact
                />

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-white/10 dark:bg-white/[0.04]">
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-bold text-slate-950 dark:text-white">
                      <MapPin className="h-4 w-4 text-[#008751] dark:text-emerald-400" />
                      {myLga.name} LGA ({myLga.wards} Wards)
                    </span>
                    <span className="font-mono-num font-semibold text-[#006b3f] dark:text-emerald-400">
                      38-Mo FAAC: {formatMoneyBn(myLga.cum_38m_net_bn, currencyMode, fxRate)}
                    </span>
                    <span className="font-mono-num text-slate-600 dark:text-slate-300">
                      Avg: ₦{myLga.avg_monthly_25_26_m}M/mo
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      haptics.select();
                      onNavigateTab('lgas');
                    }}
                    className="touch-press inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950"
                  >
                    Full 34-LGA Heatmap <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </>
            )}
          </div>

          {/* 3 Clean Radial Progress Rings */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <OrionDonutRingCard
              pct={verifiedInflowPct}
              label="Strictly Verified Inflows"
              valueText={formatMoneyBn(k.strict_verified_inflows_bn, currencyMode, fxRate)}
              subtext="+₦303.4B partial · ₦1.25T Exp"
              strokeColor="#008751"
              onClick={() => onNavigateTab('transparency')}
            />
            <OrionDonutRingCard
              pct={83.1}
              label="FY25 2202 Overheads"
              valueText={formatMoneyBn(38.37, currencyMode, fxRate)}
              subtext="33m travel ₦6.86B · meals ₦6.66B"
              strokeColor="#d97706"
              onClick={() => onNavigateTab('travels')}
            />
            <OrionDonutRingCard
              pct={capPctOfPostInaug}
              label="Cost Discrepancy Audits"
              valueText={formatMoneyBn(k.cost_discrepancy_total_bn, currencyMode, fxRate)}
              subtext={`${k.cost_discrepancy_projects_count} flagged · ${k.open_questions_count} open Qs (?)`}
              strokeColor="#e11d48"
              onClick={() => onNavigateTab('projects')}
            />
          </div>
        </div>
      </section>

      {/* CLEAN EDITORIAL DYNAMICS STRIP */}
      <OrionDynamicsStrip
        label="Katsina Audited Cash Expenditure (May 2023 → Q3 2026)"
        headline={`${formatMoneyBn(k.verified_state_exp_fy24_q326_bn, currencyMode, fxRate)} Verified FY24–Q3 26`}
        sublabel={`₦1.32T Post-Inaug State Exp · FY25 Run-Rate: ₦15,297/sec · BudgIT: ${k.budgit_sftl_rank}`}
        badgeText="30 Primary Sources"
        onAction={() => onNavigateTab('live')}
      />

      {/* EQUALIZER BAR + EXECUTION COMPARISON ROW */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <OrionEqualizerCard
          title="2025 34-LGA Monthly FAAC Inflows"
          valueText={formatMoneyBn(208.6, currencyMode, fxRate)}
          deltaText="+52.6% vs 2024 Net"
          subtext="Exact 12-month Jan–Dec 2025 federal inflows to 34 Katsina LGAs (0/34 BPRs)"
          bars={fy25MonthlyBars}
          sourceIds={['SRC-21', 'SRC-20']}
          rows={[
            { label: 'H.E. Official Travel (33m BPR)', col1: '₦208M/mo', col2: '₦6.86B', trend: 'up' },
            { label: '9M 2026 Debt Servicing', col1: '55.3% of IGR', col2: '₦24.24B', trend: 'down' },
            { label: 'Domestic Debt Stock (DMO)', col1: '₦62B → ₦14B', col2: '₦14.11B', trend: 'up' },
          ]}
        />

        <OrionHorizontalBarsCard
          title="Key Fiscal & Transparency Benchmarks"
          headline={`${formatMoneyBn(736.77, currencyMode, fxRate)} New FY2025 Inflows`}
          delta="State ₦528.2B + LGAs ₦208.6B"
          subtext="Comparing primary BPR execution velocity & BudgIT SFTL Q2 2026 scores"
          sourceIds={['SRC-27', 'SRC-02', 'SRC-24']}
          items={[
            { label: 'FY2025 Statewide 2202 Overheads', valueText: '83.1% (₦38.37B)', pct: 83.1, gradient: '#d97706' },
            { label: 'FY2024 Capital Budget Execution', valueText: '76.2% (₦304.44B)', pct: 76.2, gradient: '#0284c7' },
            { label: 'FY2025 Capital Budget Execution', valueText: '64.1% (₦342.56B)', pct: 64.1, gradient: '#008751' },
            { label: 'BudgIT e-Procurement Openness (OCDS)', valueText: '5 / 11 (45%)', pct: 45, gradient: '#e11d48' },
          ]}
        />
      </section>

      {/* CLEAN ACTION FOOTER BANNER */}
      <div className="civic-card flex flex-col justify-between gap-3 rounded-2xl p-5 sm:flex-row sm:items-center">
        <div>
          <div className="text-sm font-bold text-slate-950 dark:text-white">
            Ask questions in Hausa or English, or download daily election countdown posters
          </div>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            Every card and AI answer cites direct primary PDFs &amp; canonical URLs (SRC-01–SRC-30).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              haptics.select();
              onNavigateTab('decide');
            }}
            className="touch-press inline-flex items-center gap-1.5 rounded-xl bg-[#008751] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#006b3f]"
          >
            Daily Decide ({govCountdown.totalDaysLeft} Days) <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              haptics.select();
              onNavigateTab('chat');
            }}
            className="touch-press inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950"
          >
            Ask Gemini AI (Hausa / EN)
          </button>
        </div>
      </div>

      {/* PROMINENT 34-LGA SPENDING & ACCOUNTABILITY CHECKER — below the globe/stats hero */}
      <ProminentLgaChecker
        currencyMode={currencyMode}
        fxRate={fxRate}
        onNavigateTab={onNavigateTab}
      />

      {/* Interactive "If Katsina's Money Was ₦100" Breakdown */}
      <div className="civic-card rounded-2xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Coins className="h-5 w-5 text-[#008751] dark:text-emerald-400" />
              <h3 className="font-editorial text-xl font-bold text-slate-900 dark:text-white">
                If All ₦2.09 Trillion in De-Duplicated Inflows Were Just ₦100...
              </h3>
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Every ₦100 of new public money entering Katsina State + its 34 LGAs (H2 2023–Q3 2026, excl. Opening Balances) came from these 4 pockets and went into these 4 audited buckets:
            </p>
          </div>
          <SourcePills ids={['SRC-03', 'SRC-20', 'SRC-21', 'SRC-25']} compact />
        </div>

        <div className="mt-5 space-y-5">
          {/* Where ₦100 Came From */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-100">
              <span>1. WHERE EVERY ₦100 CAME FROM (INFLOWS)</span>
              <span className="font-mono-num text-[#008751] dark:text-emerald-400">
                Total = {formatMoneyBn(k.combined_inflow_envelope_bn, currencyMode, fxRate)}
              </span>
            </div>
            <div className="flex h-10 w-full overflow-hidden rounded-xl shadow-inner">
              {naira100In.map((item) => (
                <div
                  key={item.label}
                  style={{ width: `${item.naira}%` }}
                  className={`${item.color} flex items-center justify-center px-1 text-[11px] font-bold text-white`}
                  title={`${item.label}: ₦${item.naira} of ₦100 (${item.desc})`}
                >
                  ₦{item.naira}
                </div>
              ))}
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {naira100In.map((item) => (
                <div key={item.label} className="rounded-xl border border-emerald-100 bg-[#f7fbf8] p-2.5 text-xs dark:border-white/[0.08] dark:bg-[#161922]">
                  <div className="flex items-center gap-1.5">
                    <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
                    <span className="font-bold text-slate-900 dark:text-white">₦{item.naira} — {item.label}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">{item.desc}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Where ₦100 Went */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-100">
              <span>2. WHERE EVERY ₦100 WENT (AUDITED STATE CASH vs. UNVERIFIED LGA/BALANCES)</span>
              <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                ₦36 of ₦100 sits in unverified 34-LGA inflows or cash/carryover balances (?)
              </span>
            </div>
            <div className="flex h-10 w-full overflow-hidden rounded-xl shadow-inner">
              {naira100Out.map((item) => (
                <div
                  key={item.label}
                  style={{ width: `${item.naira}%` }}
                  className={`${item.color} flex items-center justify-center px-0.5 text-[11px] font-bold text-white`}
                  title={`${item.label}: ₦${item.naira} of ₦100 (${item.desc})`}
                >
                  {item.naira >= 5 ? `₦${item.naira}` : ''}
                </div>
              ))}
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {naira100Out.map((item) => (
                <div key={item.label} className="rounded-xl border border-emerald-100 bg-[#f7fbf8] p-2.5 text-xs dark:border-white/[0.08] dark:bg-[#161922]">
                  <div className="flex items-center gap-1.5">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${item.color}`} />
                    <span className="font-bold text-slate-900 dark:text-white">₦{item.naira} — {item.label}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">{item.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Two Interactive Citizen Cards: Per-Household Math + Check My Local Government */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Per Citizen / Family Calculator */}
        <div className="civic-card flex flex-col justify-between rounded-2xl p-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-[#008751] dark:text-emerald-400" />
                <h3 className="font-editorial text-lg font-bold text-slate-900 dark:text-white">
                  How Much Is That Per Citizen?
                </h3>
              </div>
              <div className="inline-flex rounded-xl border border-emerald-200 bg-emerald-50 p-1 text-xs dark:border-white/[0.1] dark:bg-[#161922]">
                <button
                  onClick={() => {
                    haptics.tap();
                    setFamilyMode('person');
                  }}
                  className={`rounded-lg px-2.5 py-1 font-semibold ${familyMode === 'person' ? 'bg-[#008751] text-white' : 'text-slate-600 dark:text-slate-300'}`}
                >
                  1 Person
                </button>
                <button
                  onClick={() => {
                    haptics.tap();
                    setFamilyMode('household');
                  }}
                  className={`rounded-lg px-2.5 py-1 font-semibold ${familyMode === 'household' ? 'bg-[#008751] text-white' : 'text-slate-600 dark:text-slate-300'}`}
                >
                  Family of 6
                </button>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-[#008751]/25 bg-emerald-50/70 p-4 dark:border-white/[0.12] dark:bg-[#161922]">
              <div className="text-xs font-semibold text-emerald-900 dark:text-emerald-300">
                Public Money Received by Katsina State + 34 LGAs (2023–Q3 2026)
              </div>
              <div className="font-mono-num mt-1 text-3xl font-extrabold text-[#006b3f] dark:text-emerald-300">
                ₦{(familyMode === 'household' ? perHouseholdNgn : perPersonNgn).toLocaleString()}
              </div>
              <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                per {familyMode === 'household' ? 'average Katsina household (6 people)' : 'resident'} across ~{(totalProjPop / 1e6).toFixed(2)} million projected residents (NPC baseline).
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              This does <em>not</em> mean cash was meant to be handed to families — it funds roads, teachers, clinics, waterworks, security, and civil-service salaries. It simply puts ₦2.09 trillion in de-duplicated post-inauguration inflows in everyday human terms so citizens can ask: <strong>&ldquo;Do we see that value in our ward&apos;s schools, roads, water, and safety?&rdquo;</strong>
            </p>
          </div>
          <div className="mt-3 border-t border-emerald-100 pt-2.5 dark:border-white/[0.08]">
            <SourcePills ids={['SRC-03', 'SRC-23', 'SRC-25']} />
          </div>
        </div>

        {/* Grassroots Civic Action & Local Council Accountability Card */}
        <div className="civic-card flex flex-col justify-between rounded-2xl p-5">
          <div>
            <div className="flex items-center gap-2">
              <Landmark className="h-5 w-5 text-[#008751] dark:text-emerald-400" />
              <h3 className="font-editorial text-lg font-bold text-slate-900 dark:text-white">
                Demand Accountability in Your Local Council
              </h3>
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Between June 2023 and July 2026, <strong>₦555.66 Billion Net</strong> (₦574.16B Gross-incl.) in federal allocations went to Katsina&apos;s 34 Local Government Councils. Yet <strong>0 out of 34 councils publish quarterly budgets online</strong>.
            </p>

            <div className="mt-3 space-y-2 rounded-2xl border border-emerald-100 bg-[#f7fbf8] p-3.5 text-xs text-slate-700 dark:border-white/[0.08] dark:bg-[#161922] dark:text-slate-300">
              <div className="flex items-start gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#008751] text-[10px] font-bold text-white">1</span>
                <span><strong>Check your council&apos;s numbers:</strong> Use the prominent tracker at the top to see inflows and projects in your LGA.</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#008751] text-[10px] font-bold text-white">2</span>
                <span><strong>Share with neighbors:</strong> Copy your council&apos;s direct link on WhatsApp and social media.</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#008751] text-[10px] font-bold text-white">3</span>
                <span><strong>Submit an FOI request:</strong> Under Nigeria&apos;s FOI Act 2011, your council has 7 days to provide records of contracts awarded in your ward.</span>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-emerald-100 pt-3 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => {
                haptics.tap();
                const el = document.getElementById('check-my-lga');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="touch-press inline-flex items-center gap-1.5 rounded-xl bg-[#008751] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#006b3f]"
            >
              <span>Check {myLga.name} Inflows &amp; Projects</span>
              <ChevronUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                haptics.select();
                onNavigateTab('lgas');
              }}
              className="touch-press inline-flex items-center gap-1 text-xs font-bold text-[#008751] hover:underline dark:text-emerald-300"
            >
              <span>Explore all 34 LGAs</span> <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Visual Sector Projects Gallery (Horizontal Native Swipe on Mobile, 4-Col Grid on Desktop) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#008751] dark:text-emerald-400">
              Visual Sector Explorer
            </div>
            <h3 className="font-editorial text-lg font-bold text-slate-900 sm:text-xl dark:text-white">
              Where Public Projects &amp; Open Questions Sit
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              haptics.select();
              onNavigateTab('projects');
            }}
            className="touch-press inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-[#006b3f] hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
          >
            <span>Open All 26 Projects</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="no-scrollbar -mx-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-3 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
          {[
            'Works & Roads',
            'Agriculture & Food Security',
            'Security & Home Affairs',
            'Water & Sanitation',
            'Health',
            'Grassroots & LGA Dev',
            'Economy & Energy',
            'Education',
          ].map((sectorName) => {
            const vis = getSectorVisual(sectorName);
            const Icon = vis.icon;
            const sectorProjects = LEDGER_DATA.projects.filter((p) => p.sector === sectorName);
            const sectorSum = sectorProjects.reduce((acc, p) => acc + (p.disclosed_cost_bn ?? 0), 0);
            const openQs = sectorProjects.reduce((acc, p) => acc + p.open_questions.length, 0);
            return (
              <button
                key={sectorName}
                type="button"
                onClick={() => {
                  haptics.select();
                  onNavigateTab('projects');
                }}
                className="civic-card civic-card-interactive touch-press group relative w-[240px] shrink-0 snap-start overflow-hidden rounded-2xl text-left sm:w-auto"
              >
                <div className="relative h-28 w-full overflow-hidden bg-slate-900">
                  <img
                    src={vis.image}
                    alt={vis.alt}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                  <div className="absolute top-2.5 left-2.5">
                    <span className={`flex h-7 w-7 items-center justify-center rounded-lg shadow-sm ${vis.iconBgClass}`}>
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  <div className="absolute right-2.5 bottom-2 left-2.5 flex items-end justify-between gap-2">
                    <span className="font-editorial text-sm font-bold text-white">
                      {vis.shortLabel}
                    </span>
                    <span className="font-mono-num rounded bg-black/55 px-1.5 py-0.5 text-[10.5px] font-bold text-emerald-300 backdrop-blur-sm">
                      {sectorSum > 0 ? formatMoneyBn(sectorSum, currencyMode, fxRate) : `${sectorProjects.length} prog.`}
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between px-3 py-2.5 text-[11px]">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {sectorProjects.length} program{sectorProjects.length === 1 ? '' : 's'}
                  </span>
                  <span className="font-semibold text-amber-700 dark:text-amber-300">
                    {openQs} question{openQs === 1 ? '' : 's'} (?)
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4 Plain-English Quick Story Cards with Editorial Photography */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="civic-card overflow-hidden rounded-2xl">
          <div className="relative h-28 w-full overflow-hidden bg-slate-900">
            <img src={SITE_VISUALS.katsinaHero} alt="Illustrative Katsina civic skyline" loading="lazy" decoding="async" className="h-full w-full object-cover object-center" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="absolute right-3 bottom-2.5 left-3 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-200">
                <BookOpenCheck className="h-4 w-4" /> Story 1 · The &ldquo;One Account&rdquo; (TSA) Promise
              </span>
            </div>
          </div>
          <div className="p-4">
            <div className="mb-2">
              <SourcePills ids={['SRC-11', 'SRC-02']} compact />
            </div>
            <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
              <strong>What happened?</strong> Governor Radda DID sign a Treasury Single Account (TSA) directive on July 3, 2023 and banned cash tax collection — helping Katsina&apos;s tax collection (IGR) climb to <strong>₦64.29B in 2025</strong> (NBS). <strong>What is missing?</strong> The TSA is only an internal government bank pool; everyday citizens cannot view payments live, and BudgIT scored Katsina&apos;s contract portal just <strong>5/11</strong>.
            </p>
          </div>
        </div>

        <div className="civic-card overflow-hidden rounded-2xl">
          <div className="relative h-28 w-full overflow-hidden bg-slate-900">
            <img src={SITE_VISUALS.security} alt="Illustrative frontline community safety outpost" loading="lazy" decoding="async" className="h-full w-full object-cover object-center" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="absolute right-3 bottom-2.5 left-3 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-200">
                <ShieldAlert className="h-4 w-4" /> Story 2 · Security Money vs. Village Safety
              </span>
            </div>
          </div>
          <div className="p-4">
            <div className="mb-2">
              <SourcePills ids={['SRC-09', 'SRC-10']} compact />
            </div>
            <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
              <strong>What was spent?</strong> State officials say <strong>₦36.8B+</strong> (State + 34 LGAs) bought 10 APCs, 65–70 Hilux pickups, 700+ motorcycles, and trained 2,000+ Community Watch Corps operatives. <strong>What are the open questions?</strong> Independent trackers (ACLED, SBM) still log deadly raids and ambushes killing Watch Corps fighters across the 8 frontline LGAs, and no public receipt splits hardware vs. security votes.
            </p>
          </div>
        </div>

        <div className="civic-card overflow-hidden rounded-2xl">
          <div className="relative h-28 w-full overflow-hidden bg-slate-900">
            <img src={SITE_VISUALS.water} alt="Illustrative community water supply station" loading="lazy" decoding="async" className="h-full w-full object-cover object-center" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="absolute right-3 bottom-2.5 left-3 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-200">
                <Plane className="h-4 w-4" /> Story 3 · Travels, Cars &amp; Catering vs. Water &amp; Clinics
              </span>
            </div>
          </div>
          <div className="p-4">
            <div className="mb-2">
              <SourcePills ids={['SRC-22', 'SRC-05', 'SRC-04']} compact />
            </div>
            <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
              <strong>What do primary BPR PDFs show?</strong> Direct Table 9 extractions across Q4 2024, Q4 2025, and Q3 2026 BPRs show <strong>₦6.86B</strong> spent on H.E. official travel across 33 months (₦2.41B FY24 + ₦2.61B FY25 + ₦1.84B 9M26), <strong>₦6.66B</strong> on foodstuffs &amp; refreshments (<strong>4.4×</strong> RUWASSA&apos;s ₦1.52B rural water capital), and OHCS official vehicles revised up to <strong>₦9.30B</strong> in FY26.
            </p>
          </div>
        </div>

        <div className="civic-card overflow-hidden rounded-2xl">
          <div className="relative h-28 w-full overflow-hidden bg-slate-900">
            <img src={SITE_VISUALS.roads} alt="Illustrative asphalt dual carriageway road in Northern Nigeria" loading="lazy" decoding="async" className="h-full w-full object-cover object-center" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="absolute right-3 bottom-2.5 left-3 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-200">
                <HelpCircle className="h-4 w-4" /> Story 4 · Why Do Road Prices Differ So Much?
              </span>
            </div>
          </div>
          <div className="p-4">
            <div className="mb-2">
              <SourcePills ids={['SRC-12', 'SRC-16']} compact />
            </div>
            <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
              In Funtua, Tsohuwar Kasuwa road cost <strong>₦0.53B/km</strong> (standard state asphalt), while the 5.9 km Funtua–Sokoto dualization cost <strong>₦2.17B/km</strong> and the 1.45 km Kofar Soro–Kofar Guga dualization cost <strong>₦2.43B/km</strong>. Dual lanes, drainage, and right-of-way compensation raise costs — but without published Bills of Quantities (BOQs), our cost audit flags <strong>₦12.56B</strong> in potential discrepancies across 6 projects.
            </p>
          </div>
        </div>
      </div>

      {/* Jargon Buster Accordion */}
      <div className="civic-card overflow-hidden rounded-2xl">
        <div className="border-b border-emerald-100 px-5 py-4 dark:border-white/[0.08]">
          <h3 className="font-editorial text-lg font-bold text-slate-900 dark:text-white">
            Government Finance Jargon Buster (Tap Any Term)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Simple 1-sentence explanations of every government finance term used in this observatory.
          </p>
        </div>
        <div className="divide-y divide-emerald-100 dark:divide-white/[0.07]">
          {JARGON_ITEMS.map((j, idx) => {
            const isOpen = openJargon === idx;
            return (
              <div key={j.term}>
                <button
                  type="button"
                  onClick={() => {
                    haptics.tap();
                    setOpenJargon(isOpen ? null : idx);
                  }}
                  className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-emerald-50/60 dark:hover:bg-white/[0.05]"
                >
                  <span className="text-sm font-bold text-slate-900 dark:text-white">{j.term}</span>
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-[#008751] dark:text-emerald-400" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                  )}
                </button>
                {isOpen && (
                  <div className="bg-[#f7fbf8] px-5 pb-4 pt-1 text-xs leading-relaxed text-slate-700 dark:bg-[#161922] dark:text-slate-200">
                    <p>{j.simple}</p>
                    <div className="mt-2">
                      <SourcePills ids={j.sourceIds} />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

