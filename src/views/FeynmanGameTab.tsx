import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Coins,
  Compass,
  Gamepad2,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  FEYNMAN_AZ_GLOSSARY,
  FEYNMAN_STATIONS,
} from '../data/feynmanJourneyData';
import { MoneyJourney3D } from '../components/MoneyJourney3D';
import { SourcePills } from '../components/SourcePills';
import { useTheme } from '../components/ThemeContext';
import { haptics } from '../utils/haptics';
import { trackEvent } from '../utils/tracker';

interface FeynmanGameTabProps {
  onNavigateTab?: (tab: string) => void;
}

export const FeynmanGameTab: React.FC<FeynmanGameTabProps> = ({ onNavigateTab }) => {
  const { isDark } = useTheme();
  const [lang, setLang] = useState<'en' | 'ha'>('en');
  const [activeIndex, setActiveIndex] = useState(0);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [activeLetter, setActiveLetter] = useState<string>('A');

  const isHa = lang === 'ha';
  const station = FEYNMAN_STATIONS[activeIndex];
  const chosenOpt = selectedAnswers[station.id];
  const isCorrect = chosenOpt === station.quiz.correctIndex;
  const totalCoins = completedIds.length * 100;
  const allComplete = completedIds.length === FEYNMAN_STATIONS.length;

  const activeAz = useMemo(
    () => FEYNMAN_AZ_GLOSSARY.find((item) => item.letter === activeLetter) ?? FEYNMAN_AZ_GLOSSARY[0],
    [activeLetter]
  );

  const handleSelectStation = (idx: number) => {
    const clamped = Math.max(0, Math.min(FEYNMAN_STATIONS.length - 1, idx));
    haptics.tap();
    setActiveIndex(clamped);
  };

  const handleAnswer = (optIdx: number) => {
    setSelectedAnswers((prev) => ({ ...prev, [station.id]: optIdx }));
    if (optIdx === station.quiz.correctIndex) {
      haptics.success();
      setCompletedIds((prev) => (prev.includes(station.id) ? prev : [...prev, station.id]));
      trackEvent('feynman_quiz', 'learn', `Solved ${station.id} (${station.letters})`);
    } else {
      haptics.tap();
    }
  };

  const handleResetGame = () => {
    haptics.tap();
    setActiveIndex(0);
    setCompletedIds([]);
    setSelectedAnswers({});
  };

  return (
    <div className="animate-tab-in space-y-5">
      {/* GAME HEADER & SCOREBOARD HUD (Compact for 320px+) */}
      <section className="civic-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10.5px] font-bold text-[#006b3f] dark:text-emerald-300">
              <Gamepad2 className="h-3.5 w-3.5" />
              <span>{isHa ? 'Wasan Koyo A–Z (Hanyar Feynman)' : 'Interactive 3D Feynman Method · A to Z'}</span>
            </div>
            <h1 className="font-editorial mt-1.5 text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl dark:text-white">
              {isHa
                ? 'Tafiyar Naira 3D — Fahimci Tiriliyan ₦2.10 Cikin Sauƙi'
                : 'The 3D Katsina Money Road — Understand ₦2.10T Like a Game'}
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {isHa
                ? 'Tuƙa motar Naira ta 3D daga Abuja har zuwa mazabarka. Kowane tasha yana bayani a sauƙaƙe kamar ga yaro ɗan shekara 10.'
                : 'Drive the 3D Naira Explorer Truck from Abuja all the way to your street. Every stop uses the Feynman Method — simple everyday analogies anyone (even a 10-year-old) can grasp in 60 seconds.'}
            </p>
          </div>

          {/* Right HUD Controls */}
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/12 px-3 py-1.5">
              <Coins className="h-4 w-4 text-amber-500" />
              <span className="font-mono-num text-xs font-extrabold text-amber-800 dark:text-amber-300">
                {totalCoins} / 800
              </span>
            </div>

            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-0.5 text-[11px] dark:border-white/10 dark:bg-white/[0.05]">
              <button
                type="button"
                onClick={() => {
                  haptics.tap();
                  setLang('en');
                }}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  lang === 'en'
                    ? 'bg-white text-slate-950 shadow-xs dark:bg-white/15 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => {
                  haptics.tap();
                  setLang('ha');
                }}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  lang === 'ha'
                    ? 'bg-white text-slate-950 shadow-xs dark:bg-white/15 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Hausa
              </button>
            </div>

            {completedIds.length > 0 && (
              <button
                type="button"
                onClick={handleResetGame}
                title="Restart journey"
                className="touch-press flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Road Progress Bar */}
        <div className="mt-3.5">
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <span>
              {isHa ? `Tasha ${activeIndex + 1} cikin 8 (${station.letters})` : `Stop ${activeIndex + 1} of 8 (${station.letters})`}
            </span>
            <span className="text-[#008751] dark:text-emerald-400">
              {completedIds.length}/8 {isHa ? 'An Kammala' : 'Badges Unlocked'}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#008751] to-emerald-400 transition-all duration-500"
              style={{ width: `${((activeIndex + 1) / FEYNMAN_STATIONS.length) * 100}%` }}
            />
          </div>
        </div>
      </section>

      {/* MAIN 3D GAME VIEWPORT + ACTIVE STATION FEYNMAN CARD */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left/Top: Three.js 3D Road Canvas + Drive Controls */}
        <div className="space-y-3 lg:col-span-7">
          <MoneyJourney3D
            stations={FEYNMAN_STATIONS}
            activeIndex={activeIndex}
            completedIds={completedIds}
            onSelectStation={handleSelectStation}
            isDark={isDark}
          />

          {/* Tactile Drive Controls */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={activeIndex === 0}
              onClick={() => handleSelectStation(activeIndex - 1)}
              className="touch-press inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 disabled:opacity-40 dark:border-white/10 dark:bg-[#111318] dark:text-slate-200"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{isHa ? 'Tashar Baya' : 'Previous Stop'}</span>
            </button>

            <button
              type="button"
              disabled={activeIndex === FEYNMAN_STATIONS.length - 1}
              onClick={() => handleSelectStation(activeIndex + 1)}
              className="touch-press inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#008751] px-3 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#006b3f] disabled:opacity-40"
            >
              <span>{isHa ? 'Tuƙa Gaba' : 'Drive Next Stop'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Station Jump Pills (Horizontal Swipe on Small Phones) */}
          <div className="no-scrollbar flex snap-x snap-mandatory gap-1.5 overflow-x-auto pb-1">
            {FEYNMAN_STATIONS.map((st, idx) => {
              const isAct = idx === activeIndex;
              const isDone = completedIds.includes(st.id);
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleSelectStation(idx)}
                  className={`touch-press inline-flex shrink-0 snap-start items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${
                    isAct
                      ? 'border-[#008751] bg-[#008751] text-white'
                      : isDone
                        ? 'border-emerald-500/40 bg-emerald-500/12 text-[#006b3f] dark:text-emerald-300'
                        : 'border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-[#111318] dark:text-slate-300'
                  }`}
                >
                  {isDone ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <span className="font-mono-num text-[10px] font-bold">{idx + 1}.</span>
                  )}
                  <span>{st.letters}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right/Bottom: Active Station Feynman Explanation & Mini-Quiz */}
        <div className="civic-card flex flex-col justify-between space-y-4 rounded-2xl p-4 sm:p-5 lg:col-span-5">
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono-num rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[10.5px] font-bold text-[#006b3f] dark:text-emerald-300">
                {station.badgeText} · {station.letters}
              </span>
              <span className="font-mono-num text-xs font-extrabold text-slate-900 dark:text-emerald-300">
                {station.headlineStat}
              </span>
            </div>

            <h2 className="font-editorial text-lg font-extrabold text-slate-950 sm:text-xl dark:text-white">
              {isHa ? station.titleHa : station.titleEn}
            </h2>

            {/* Step 1: Feynman Everyday Analogy */}
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-50/70 p-3.5 dark:bg-emerald-500/10">
              <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#006b3f] dark:text-emerald-300">
                <Lightbulb className="h-3.5 w-3.5" />
                <span>{isHa ? 'Bayani Mai Sauƙi (Kamar Ga Yaro)' : 'Feynman Simple Analogy'}</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-800 sm:text-[13px] dark:text-slate-100">
                {isHa ? station.analogyHa : station.analogyEn}
              </p>
            </div>

            {/* Step 2: Real Verified Katsina Fact */}
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/[0.08] dark:bg-[#161922]">
              <div className="mb-1 text-[10.5px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {isHa ? 'Sahihin Adadi a Katsina' : 'Real Verified Katsina Data'}
              </div>
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {isHa ? station.realKatsinaHa : station.realKatsinaEn}
              </p>
              <div className="mt-2">
                <SourcePills ids={station.sourceIds} compact />
              </div>
            </div>

            {/* Step 3: Teach It Back */}
            <div className="flex items-start gap-2 rounded-xl border border-sky-500/25 bg-sky-500/10 px-3 py-2.5 text-xs text-sky-950 dark:text-sky-100">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-sky-500" />
              <span className="font-medium">{isHa ? station.teachBackHa : station.teachBackEn}</span>
            </div>

            {/* Step 4: Quick Coin Mini-Quiz */}
            <div className="rounded-xl border border-amber-500/30 bg-amber-50/70 p-3.5 dark:bg-amber-950/20">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>{isHa ? 'Tambayar Wasa (+100 Coins)' : 'Quick Check (+100 Coins)'}</span>
                </span>
                {completedIds.includes(station.id) && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" /> Unlocked
                  </span>
                )}
              </div>

              <div className="text-xs font-bold text-slate-900 dark:text-white">
                {isHa ? station.quiz.questionHa : station.quiz.questionEn}
              </div>

              <div className="mt-2.5 space-y-1.5">
                {(isHa ? station.quiz.optionsHa : station.quiz.optionsEn).map((opt, oIdx) => {
                  const isPicked = chosenOpt === oIdx;
                  const isRightOpt = oIdx === station.quiz.correctIndex;
                  const btnClass =
                    chosenOpt === undefined
                      ? 'border-slate-200 bg-white text-slate-800 hover:border-[#008751] dark:border-white/10 dark:bg-[#111318] dark:text-slate-100'
                      : isPicked && isRightOpt
                        ? 'border-emerald-500 bg-emerald-500/20 text-emerald-950 dark:text-emerald-200'
                        : isPicked && !isRightOpt
                          ? 'border-rose-500 bg-rose-500/20 text-rose-950 dark:text-rose-200'
                          : isRightOpt
                            ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                            : 'border-slate-200/70 bg-white/60 text-slate-500 dark:border-white/[0.06] dark:bg-white/[0.02] dark:text-slate-400';

                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleAnswer(oIdx)}
                      className={`touch-press flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${btnClass}`}
                    >
                      <span>{opt}</span>
                      {chosenOpt !== undefined && isRightOpt && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                      )}
                    </button>
                  );
                })}
              </div>

              {chosenOpt !== undefined && (
                <div
                  className={`mt-2.5 rounded-lg px-2.5 py-2 text-[11.5px] font-semibold ${
                    isCorrect
                      ? 'bg-emerald-500/15 text-emerald-900 dark:text-emerald-200'
                      : 'bg-rose-500/15 text-rose-900 dark:text-rose-200'
                  }`}
                >
                  {isCorrect
                    ? isHa
                      ? station.quiz.feedbackCorrectHa
                      : station.quiz.feedbackCorrectEn
                    : isHa
                      ? station.quiz.feedbackWrongHa
                      : station.quiz.feedbackWrongEn}
                </div>
              )}
            </div>
          </div>

          {/* All 8 Stations Celebration Card */}
          {allComplete && (
            <div className="rounded-2xl border border-emerald-400/50 bg-gradient-to-r from-[#008751] to-emerald-600 p-4 text-white shadow-md">
              <div className="flex items-center gap-2.5">
                <Trophy className="h-6 w-6 shrink-0 text-amber-300" />
                <div>
                  <div className="font-editorial text-sm font-extrabold">
                    {isHa ? 'Gwarzon Binciken Kuɗin Katsina (800/800)!' : 'Certified Katsina Citizen Auditor (800/800)!'}
                  </div>
                  <div className="text-[11px] text-emerald-50">
                    {isHa
                      ? 'Yanzu za ka iya duba ƙaramar hukumarka ko tattauna da KudinKatsina AI.'
                      : 'You mastered Katsina’s ₦2.10T public ledger from A to Z!'}
                  </div>
                </div>
              </div>
              {onNavigateTab && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigateTab('simple')}
                    className="touch-press rounded-lg bg-white px-3 py-1.5 text-[11px] font-bold text-[#006b3f]"
                  >
                    Check My LGA →
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('chat')}
                    className="touch-press rounded-lg bg-black/25 px-3 py-1.5 text-[11px] font-bold text-white"
                  >
                    Ask AI (114 Prompts) →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* COMPLETE INTERACTIVE A–Z FEYNMAN CIVIC ALPHABET */}
      <section className="civic-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#008751] dark:text-emerald-400">
              <Compass className="h-3.5 w-3.5" />
              <span>{isHa ? 'Haruffan Fahimtar Kuɗi A–Z' : 'Complete A–Z Feynman Money Dictionary'}</span>
            </div>
            <h3 className="font-editorial text-lg font-bold text-slate-950 sm:text-xl dark:text-white">
              {isHa ? 'Latsa Kowace Harafi (A zuwa Z) Don Ganin Misali Mai Sauƙi' : 'Tap Any Letter (A to Z) for a Kid-Friendly Explanation'}
            </h3>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[10.5px] font-semibold text-slate-600 dark:bg-white/[0.06] dark:text-slate-300">
            <Award className="h-3.5 w-3.5 text-[#008751]" /> 26 Letters · EN &amp; Hausa
          </span>
        </div>

        {/* 26 Alphabet Pills */}
        <div className="mt-3.5 grid grid-cols-7 gap-1.5 sm:grid-cols-13">
          {FEYNMAN_AZ_GLOSSARY.map((item) => {
            const active = item.letter === activeLetter;
            return (
              <button
                key={item.letter}
                type="button"
                onClick={() => {
                  haptics.tap();
                  setActiveLetter(item.letter);
                }}
                className={`touch-press flex h-9 items-center justify-center rounded-xl font-mono-num text-xs font-extrabold transition ${
                  active
                    ? 'bg-[#008751] text-white shadow-sm'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-[#008751]/50 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200'
                }`}
              >
                {item.letter}
              </button>
            );
          })}
        </div>

        {/* Active Letter Detail Card */}
        <div className="mt-4 rounded-2xl border border-emerald-500/25 bg-[#f7fbf8] p-4 dark:border-white/10 dark:bg-[#161922]">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#008751] font-editorial text-xl font-extrabold text-white shadow-xs">
              {activeAz.letter}
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-editorial text-base font-bold text-slate-950 sm:text-lg dark:text-white">
                  {activeAz.letter} is for {isHa ? activeAz.termHa : activeAz.termEn}
                </h4>
                <SourcePills ids={activeAz.sourceIds} compact />
              </div>
              <p className="text-xs leading-relaxed text-slate-700 sm:text-[13px] dark:text-slate-200">
                <strong className="text-[#006b3f] dark:text-emerald-300">
                  {isHa ? 'Misali Mai Sauƙi: ' : 'Simple Analogy: '}
                </strong>
                {isHa ? activeAz.analogyHa : activeAz.analogyEn}
              </p>
              <p className="text-xs font-semibold text-slate-900 dark:text-emerald-200">
                <strong className="text-amber-700 dark:text-amber-300">
                  {isHa ? 'Gaskiyar Katsina: ' : 'Real Katsina Number: '}
                </strong>
                {isHa ? activeAz.factHa : activeAz.factEn}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default FeynmanGameTab;
