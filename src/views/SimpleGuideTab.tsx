import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  ChevronDown,
  ChevronUp,
  Coins,
  HelpCircle,
  MapPin,
  Plane,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import { LEDGER_DATA } from '../data/ledgerData';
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
      'Money Katsina State collects inside Katsina itself — taxes from salaries (PAYE), businesses, markets, licenses, and fees. Katsina IGR jumped to ₦64.29 billion in 2025 after cashless POS tax collection started.',
    sourceIds: ['SRC-06', 'SRC-11'],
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
      'The shared account through which federal money for Katsina\'s 34 Local Governments passes. Even though Katsina\'s 34 councils received over ₦574 billion from Abuja since mid-2023, zero councils publish quarterly spending reports online.',
    sourceIds: ['SRC-05', 'SRC-21', 'SRC-07'],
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
  const [myLgaName, setMyLgaName] = useState('Katsina');
  const [openJargon, setOpenJargon] = useState<number | null>(0);

  const k = LEDGER_DATA.summary_kpis;
  const totalProjPop = useMemo(
    () => LEDGER_DATA.lgas.reduce((acc, l) => acc + l.pop_proj, 0),
    []
  ); // ~10.36M projected residents across 34 LGAs

  const myLga = useMemo(
    () => LEDGER_DATA.lgas.find((l) => l.name === myLgaName) ?? LEDGER_DATA.lgas[0],
    [myLgaName]
  );

  // Per person & per household of 6 across ~10.36M projected residents
  const totalNaira = k.combined_inflow_envelope_bn * 1e9;
  const perPersonNgn = Math.round(totalNaira / totalProjPop);
  const perHouseholdNgn = perPersonNgn * 6;

  // "If Katsina's ₦2.10 Trillion Were ₦100"
  const naira100In = [
    { label: 'Abuja State FAAC', naira: 40, color: 'bg-[#008751]', desc: '₦851.8B sent to State Govt' },
    { label: 'Abuja 34-LGA FAAC', naira: 27, color: 'bg-emerald-500', desc: '₦574.2B sent for 34 LGAs' },
    { label: 'Grants / Loans / Bal', naira: 25, color: 'bg-sky-600', desc: '₦518.2B capital receipts & bal' },
    { label: 'Katsina Taxes (IGR)', naira: 8, color: 'bg-teal-500', desc: '₦160.5B local taxes' },
  ];

  const naira100Out = [
    { label: 'Unitemized State Capital (?)', naira: 30, color: 'bg-amber-500', desc: 'Spent in BPR, contracts not itemized' },
    { label: 'Unpublished 34-LGA Spend (?)', naira: 26, color: 'bg-violet-600', desc: '0/34 LGAs post quarterly BPRs' },
    { label: 'Salaries, Overheads & Debt', naira: 22, color: 'bg-slate-600', desc: '₦459.7B running govt & debt' },
    { label: 'Named Public Projects', naira: 15, color: 'bg-[#008751]', desc: 'Roads, Zobe, tractors, CDP, clinics' },
    { label: 'Carryover / Unreconciled (?)', naira: 5, color: 'bg-yellow-500', desc: 'Unspent cash / balance gap' },
    { label: 'Disclosed Security', naira: 2, color: 'bg-rose-600', desc: '₦36.85B KSCWC, APCs, Hilux, bikes' },
  ];

  return (
    <div className="animate-tab-in space-y-6">
      {/* Warm Welcome Hero Card in Nigerian Green–White–Green */}
      <div className="relative overflow-hidden rounded-3xl border border-[#008751]/30 bg-gradient-to-br from-[#006b3f] via-[#008751] to-[#045032] p-5 text-white shadow-xl sm:p-7">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold tracking-wide text-emerald-50 backdrop-blur-xs">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            PLAIN ENGLISH GUIDE — ZERO ACCOUNTING JARGON
          </div>
          <h2 className="font-editorial mt-3 text-2xl font-bold leading-tight tracking-tight sm:text-4xl">
            Everything About Katsina&apos;s Money Since May 2023 — Explained Simply in 2 Minutes
          </h2>
          <p className="mt-3 text-sm font-medium leading-relaxed text-emerald-50/95 sm:text-base">
            Billions and trillions of Naira are hard to picture. Here we translate Katsina State&apos;s official budgets, monthly Abuja FAAC transfers, 34 Local Government inflows, security spending, and executive travel bills into plain everyday numbers — with clickable proof on every fact.
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              onClick={() => {
                haptics.select();
                onNavigateTab('cards');
              }}
              className="touch-press inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-[#005c37] shadow-md hover:bg-emerald-50"
            >
              111+ Viral Share Cards <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => {
                haptics.select();
                onNavigateTab('chat');
              }}
              className="touch-press inline-flex items-center gap-1.5 rounded-xl bg-amber-300 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-md hover:bg-amber-200"
            >
              Ask Gemini AI (Hausa / EN)
            </button>
            <button
              onClick={() => {
                haptics.select();
                onNavigateTab('live');
              }}
              className="touch-press inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2.5 text-xs font-bold text-white ring-1 ring-white/35 hover:bg-white/25"
            >
              Live Spending Radar
            </button>
            <button
              onClick={() => {
                haptics.select();
                onNavigateTab('lgas');
              }}
              className="touch-press inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2.5 text-xs font-bold text-white ring-1 ring-white/35 hover:bg-white/25"
            >
              Explore 34-LGA Map
            </button>
          </div>
        </div>
      </div>

      {/* Interactive "If Katsina's Money Was ₦100" Breakdown */}
      <div className="civic-card rounded-2xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Coins className="h-5 w-5 text-[#008751] dark:text-emerald-400" />
              <h3 className="font-editorial text-xl font-bold text-slate-900 dark:text-white">
                If All ₦2.10 Trillion That Entered Katsina Were Just ₦100...
              </h3>
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-emerald-200/75">
              Every ₦100 that entered Katsina State + its 34 LGAs (2023–Q3 2026) came from these 4 pockets and went into these 6 buckets:
            </p>
          </div>
          <SourcePills ids={['SRC-03', 'SRC-20', 'SRC-21', 'SRC-25']} compact />
        </div>

        <div className="mt-5 space-y-5">
          {/* Where ₦100 Came From */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-slate-800 dark:text-emerald-100">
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
                <div key={item.label} className="rounded-xl border border-emerald-100 bg-[#f7fbf8] p-2.5 text-xs dark:border-emerald-900/60 dark:bg-emerald-950/35">
                  <div className="flex items-center gap-1.5">
                    <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
                    <span className="font-bold text-slate-900 dark:text-white">₦{item.naira} — {item.label}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-600 dark:text-emerald-200/70">{item.desc}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Where ₦100 Went */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-slate-800 dark:text-emerald-100">
              <span>2. WHERE EVERY ₦100 WENT (TRACKED vs. UNITEMIZED ?)</span>
              <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                ₦61 of ₦100 lacks contract/LGA line-item visibility (?)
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
                <div key={item.label} className="rounded-xl border border-emerald-100 bg-[#f7fbf8] p-2.5 text-xs dark:border-emerald-900/60 dark:bg-emerald-950/35">
                  <div className="flex items-center gap-1.5">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${item.color}`} />
                    <span className="font-bold text-slate-900 dark:text-white">₦{item.naira} — {item.label}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-600 dark:text-emerald-200/70">{item.desc}</div>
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
              <div className="inline-flex rounded-xl border border-emerald-200 bg-emerald-50 p-1 text-xs dark:border-emerald-800 dark:bg-emerald-950">
                <button
                  onClick={() => {
                    haptics.tap();
                    setFamilyMode('person');
                  }}
                  className={`rounded-lg px-2.5 py-1 font-semibold ${familyMode === 'person' ? 'bg-[#008751] text-white' : 'text-slate-600 dark:text-emerald-200'}`}
                >
                  1 Person
                </button>
                <button
                  onClick={() => {
                    haptics.tap();
                    setFamilyMode('household');
                  }}
                  className={`rounded-lg px-2.5 py-1 font-semibold ${familyMode === 'household' ? 'bg-[#008751] text-white' : 'text-slate-600 dark:text-emerald-200'}`}
                >
                  Family of 6
                </button>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-[#008751]/25 bg-emerald-50/70 p-4 dark:border-emerald-700/40 dark:bg-emerald-950/40">
              <div className="text-xs font-semibold text-emerald-900 dark:text-emerald-300">
                Public Money Received by Katsina State + 34 LGAs (2023–Q3 2026)
              </div>
              <div className="font-mono-num mt-1 text-3xl font-extrabold text-[#006b3f] dark:text-emerald-300">
                ₦{(familyMode === 'household' ? perHouseholdNgn : perPersonNgn).toLocaleString()}
              </div>
              <div className="mt-1 text-xs text-slate-600 dark:text-emerald-200/80">
                per {familyMode === 'household' ? 'average Katsina household (6 people)' : 'resident'} across ~{(totalProjPop / 1e6).toFixed(2)} million projected residents (NPC baseline).
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-emerald-200/75">
              This does <em>not</em> mean cash was meant to be handed to families — it funds roads, teachers, clinics, waterworks, security, and civil-service salaries. It simply puts ₦2.10 trillion in everyday human terms so citizens can ask: <strong>&ldquo;Do we see that value in our ward&apos;s schools, roads, water, and safety?&rdquo;</strong>
            </p>
          </div>
          <div className="mt-3 border-t border-emerald-100 pt-2.5 dark:border-emerald-900/50">
            <SourcePills ids={['SRC-03', 'SRC-23', 'SRC-25']} />
          </div>
        </div>

        {/* Check My Local Government Card */}
        <div className="civic-card flex flex-col justify-between rounded-2xl p-5">
          <div>
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-[#008751] dark:text-emerald-400" />
              <h3 className="font-editorial text-lg font-bold text-slate-900 dark:text-white">
                Check Your Own Local Government&apos;s Money
              </h3>
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-emerald-200/75">
              Pick your LGA below to see how much Federal FAAC money Abuja sent for your council since mid-2023:
            </p>

            <select
              value={myLgaName}
              onChange={(e) => {
                haptics.select();
                setMyLgaName(e.target.value);
              }}
              className="mt-3 w-full rounded-xl border-2 border-[#008751]/40 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-900 focus:border-[#008751] focus:outline-none dark:border-emerald-700 dark:bg-emerald-950 dark:text-white"
            >
              {[...LEDGER_DATA.lgas]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((l) => (
                  <option key={l.name} value={l.name}>
                    {l.name} LGA ({l.zone} · {l.wards} wards)
                  </option>
                ))}
            </select>

            <div className="mt-3 grid grid-cols-2 gap-3 rounded-2xl border border-emerald-100 bg-[#f7fbf8] p-3.5 dark:border-emerald-900/60 dark:bg-emerald-950/35">
              <div>
                <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-emerald-300/70">38-Month Abuja Inflow</div>
                <div className="font-mono-num mt-0.5 text-xl font-extrabold text-[#006b3f] dark:text-emerald-300">
                  {formatMoneyBn(myLga.cum_38m_net_bn, currencyMode, fxRate)}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-emerald-300/70">Recent Monthly Avg (25–26)</div>
                <div className="font-mono-num mt-0.5 text-xl font-extrabold text-slate-900 dark:text-white">
                  ₦{myLga.avg_monthly_25_26_m}M<span className="text-xs font-normal text-slate-500">/mo</span>
                </div>
              </div>
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-emerald-200/80">
              <strong>{myLga.name} LGA</strong> ({myLga.wards} wards) also got a floor of <strong>₦{myLga.cdp_phase1_m}M</strong> in Phase 1 Ward CDP grants. Tracked projects here: <em>{myLga.key_projects.slice(0, 3).join(', ')}</em>.
            </p>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-emerald-100 pt-2.5 dark:border-emerald-900/50">
            <SourcePills ids={myLga.source_ids.slice(0, 2)} compact />
            <button
              onClick={() => {
                haptics.select();
                onNavigateTab('lgas');
              }}
              className="touch-press inline-flex items-center gap-1 text-xs font-bold text-[#008751] hover:underline dark:text-emerald-300"
            >
              See all 31 months for {myLga.name} <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 4 Plain-English Quick Story Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="civic-card rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#008751] dark:text-emerald-400">
              <BookOpenCheck className="h-4 w-4" /> Story 1 · The &ldquo;One Account&rdquo; (TSA) Promise
            </span>
            <SourcePills ids={['SRC-11', 'SRC-02']} compact />
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-emerald-100/85">
            <strong>What happened?</strong> Governor Radda DID sign a Treasury Single Account (TSA) directive on July 3, 2023 and banned cash tax collection — helping Katsina&apos;s tax collection (IGR) climb to <strong>₦64.29B in 2025</strong> (NBS). <strong>What is missing?</strong> The TSA is only an internal government bank pool; everyday citizens cannot view payments live, and BudgIT scored Katsina&apos;s contract portal just <strong>5/11</strong>.
          </p>
        </div>

        <div className="civic-card rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 dark:text-rose-400">
              <ShieldAlert className="h-4 w-4" /> Story 2 · Security Money vs. Village Safety
            </span>
            <SourcePills ids={['SRC-09', 'SRC-10']} compact />
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-emerald-100/85">
            <strong>What was spent?</strong> State officials say <strong>₦36.8B+</strong> (State + 34 LGAs) bought 10 APCs, 65–70 Hilux pickups, 700+ motorcycles, and trained 2,000+ Community Watch Corps operatives. <strong>What are the open questions?</strong> Independent trackers (ACLED, SBM) still log deadly raids and ambushes killing Watch Corps fighters across the 8 frontline LGAs, and no public receipt splits hardware vs. security votes.
          </p>
        </div>

        <div className="civic-card rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-400">
              <Plane className="h-4 w-4" /> Story 3 · Travels, Cars &amp; Catering vs. Water &amp; Clinics
            </span>
            <SourcePills ids={['SRC-22', 'SRC-05', 'SRC-04']} compact />
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-emerald-100/85">
            <strong>What do official reports show?</strong> SolaceBase and WikkiTimes audits of Katsina&apos;s own BPRs show <strong>₦1.69B</strong> spent on Governor&apos;s travel in 9 months of 2025 (₦3B budgeted for 2026), <strong>₦1.80B</strong> on foodstuffs/catering in 2024 (4.6× the rural water agency&apos;s ₦390M capital), and <strong>₦9.39B</strong> budgeted in 2025 for vehicles &amp; lodges — while Health, Education &amp; Water capital lagged below 25% in H1 2025.
          </p>
        </div>

        <div className="civic-card rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700 dark:text-sky-400">
              <HelpCircle className="h-4 w-4" /> Story 4 · Why Do Road Prices Differ So Much?
            </span>
            <SourcePills ids={['SRC-12', 'SRC-16']} compact />
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-emerald-100/85">
            In Funtua, Tsohuwar Kasuwa road cost <strong>₦0.53B per km</strong> (matching standard state asphalt), while the nearby 5.9 km Funtua–Sokoto dualization cost <strong>₦2.17B per km</strong> and Mashi–Daura cost <strong>₦1.80B per km</strong>. Dual lanes, drainage, streetlights, and demolition payouts raise costs — but without published Bills of Quantities (BOQs), citizens cannot verify why.
          </p>
        </div>
      </div>

      {/* Jargon Buster Accordion */}
      <div className="civic-card overflow-hidden rounded-2xl">
        <div className="border-b border-emerald-100 px-5 py-4 dark:border-emerald-900/60">
          <h3 className="font-editorial text-lg font-bold text-slate-900 dark:text-white">
            Government Finance Jargon Buster (Tap Any Term)
          </h3>
          <p className="text-xs text-slate-500 dark:text-emerald-300/70">
            Simple 1-sentence explanations of every government finance term used in this observatory.
          </p>
        </div>
        <div className="divide-y divide-emerald-100 dark:divide-emerald-900/60">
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
                  className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-emerald-50/60 dark:hover:bg-emerald-950/40"
                >
                  <span className="text-sm font-bold text-slate-900 dark:text-white">{j.term}</span>
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-[#008751] dark:text-emerald-400" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                  )}
                </button>
                {isOpen && (
                  <div className="bg-[#f7fbf8] px-5 pb-4 pt-1 text-xs leading-relaxed text-slate-700 dark:bg-emerald-950/30 dark:text-emerald-100/85">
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
