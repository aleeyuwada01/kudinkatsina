import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Coins,
  Compass,
  Flame,
  Gamepad2,
  HelpCircle,
  Landmark,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  FEYNMAN_AZ_GLOSSARY,
  FEYNMAN_STATIONS,
} from '../data/feynmanJourneyData';
import { KATSINA_GATES, type KatsinaGateInfo } from '../data/katsinaGatesData';
import { LEDGER_DATA } from '../data/ledgerData';
import { MoneyJourney3D, TOTAL_ROAD_COINS } from '../components/MoneyJourney3D';
import { SourcePills } from '../components/SourcePills';
import { useTheme } from '../components/ThemeContext';
import { haptics } from '../utils/haptics';
import { fdrAudioManager } from '../utils/fdrAudio';
import { gameAudio, useGameAudioState, type GameSoundMode } from '../utils/gameAudio';
import {
  ConfettiBurst,
  GameStartScreen,
  GameToast,
  VictoryModal,
  type GameToastData,
} from '../components/GameCelebrations';
import { trackEvent } from '../utils/tracker';

interface FeynmanGameTabProps {
  onNavigateTab?: (tab: string) => void;
}

const BUCKET_SLICES = [
  {
    id: 'state-faac',
    naira: '₦46',
    pct: 46,
    color: 'bg-[#008751]',
    labelEn: 'State FAAC (Abuja)',
    labelHa: 'FAAC na Jiha (Abuja)',
    tipEn: '₦960.03B in post-inauguration Abuja federation sharing — the biggest pipe into Katsina State.',
    tipHa: '₦960.03B daga asusun tarayya na Abuja (bayan Mayu 2023) — babban bututun kuɗin Jihar Katsina.',
  },
  {
    id: 'lga-faac',
    naira: '₦27',
    pct: 27,
    color: 'bg-emerald-500',
    labelEn: '34-LGA Net FAAC',
    labelHa: 'FAAC na LGAs 34',
    tipEn: '₦555.66B Net (₦574.16B Gross-incl.) meant for Katsina’s 34 Local Governments (0/34 publish quarterly BPRs online).',
    tipHa: '₦555.66B Net (₦574.16B Gross) na Ƙananan Hukumomi 34 (amma 0/34 ne ke wallafa BPR a yanar gizo).',
  },
  {
    id: 'grants',
    naira: '₦21',
    pct: 21,
    color: 'bg-sky-500',
    labelEn: 'Grants & CDF',
    labelHa: 'Tallafi & CDF',
    tipEn: '₦435.92B from grants, aid, and capital receipts (strictly excluding ₦80.36B carried-over Opening Balances).',
    tipHa: '₦435.92B daga tallafi da kuɗin ayyuka (ba tare da maimaita ₦80.36B na Opening Balances ba).',
  },
  {
    id: 'igr',
    naira: '₦6',
    pct: 6,
    color: 'bg-amber-500',
    labelEn: 'Katsina BPR IGR',
    labelHa: 'Harajin IGR (BPR)',
    tipEn: '₦138.17B BPR Independent Revenue raised inside Katsina (FY25 BPR = ₦46.60B vs. NBS ₦64.29B — ₦17.69B variance).',
    tipHa: '₦138.17B harajin cikin gida a BPR (FY25 BPR = ₦46.60B; NBS = ₦64.29B — bambancin ₦17.69B).',
  },
];

function getKatsinaRank(solvedCount: number, isHa: boolean) {
  if (solvedCount >= 8) {
    return {
      title: isHa ? 'Sarkin Gaskiya 🏆' : 'Sarkin Gaskiya · Master Auditor 🏆',
      badge: 'bg-amber-500/20 text-amber-800 border-amber-400/50 dark:text-amber-300',
    };
  }
  if (solvedCount >= 6) {
    return {
      title: isHa ? 'Wakilin Mazaba' : 'Wakilin Mazaba · Ward Champion',
      badge: 'bg-emerald-500/20 text-[#006b3f] border-emerald-500/40 dark:text-emerald-300',
    };
  }
  if (solvedCount >= 4) {
    return {
      title: isHa ? 'Gwarzon Gobarau' : 'Gwarzon Gobarau · Watchkeeper',
      badge: 'bg-sky-500/15 text-sky-800 border-sky-400/40 dark:text-sky-300',
    };
  }
  if (solvedCount >= 2) {
    return {
      title: isHa ? 'Mai Bincike' : 'Mai Bincike · Kofar Soro Scout',
      badge: 'bg-amber-500/15 text-amber-900 border-amber-500/30 dark:text-amber-200',
    };
  }
  return {
    title: isHa ? 'Ɗan Koyo' : 'Ɗan Koyo · Katsina Explorer',
    badge: 'bg-slate-100 text-slate-700 border-slate-300/60 dark:bg-white/10 dark:text-slate-200 dark:border-white/15',
  };
}

const FEYNMAN_STORAGE_KEY = 'kudinkatsina-feynman-progress-v1';

interface SavedFeynmanProgress {
  activeIndex: number;
  completedIds: string[];
  collectedRoadCoins: number[];
  selectedAnswers: Record<string, number>;
  streak: number;
  bestStreak: number;
}

function loadSavedProgress(): SavedFeynmanProgress {
  const fallback: SavedFeynmanProgress = {
    activeIndex: 0,
    completedIds: [],
    collectedRoadCoins: [],
    selectedAnswers: {},
    streak: 0,
    bestStreak: 0,
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(FEYNMAN_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SavedFeynmanProgress>;
    return {
      activeIndex:
        typeof parsed.activeIndex === 'number'
          ? Math.max(0, Math.min(FEYNMAN_STATIONS.length - 1, parsed.activeIndex))
          : 0,
      completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds : [],
      collectedRoadCoins: Array.isArray(parsed.collectedRoadCoins)
        ? parsed.collectedRoadCoins.filter((n): n is number => typeof n === 'number' && n >= 0 && n < TOTAL_ROAD_COINS)
        : [],
      selectedAnswers:
        parsed.selectedAnswers && typeof parsed.selectedAnswers === 'object'
          ? parsed.selectedAnswers
          : {},
      streak: typeof parsed.streak === 'number' && parsed.streak >= 0 ? parsed.streak : 0,
      bestStreak:
        typeof parsed.bestStreak === 'number' && parsed.bestStreak >= 0 ? parsed.bestStreak : 0,
    };
  } catch {
    return fallback;
  }
}

export const FeynmanGameTab: React.FC<FeynmanGameTabProps> = ({ onNavigateTab }) => {
  const { isDark } = useTheme();
  const initial = useMemo(() => loadSavedProgress(), []);
  const [lang, setLang] = useState<'en' | 'ha'>('en');
  const [activeIndex, setActiveIndex] = useState(initial.activeIndex);
  const [completedIds, setCompletedIds] = useState<string[]>(initial.completedIds);
  const [collectedRoadCoins, setCollectedRoadCoins] = useState<number[]>(initial.collectedRoadCoins);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>(initial.selectedAnswers);
  const [activeLetter, setActiveLetter] = useState<string>('A');
  const [streak, setStreak] = useState(initial.streak);
  const [bestStreak, setBestStreak] = useState(initial.bestStreak);
  const [celebrateTick, setCelebrateTick] = useState(0);
  const [turboTick, setTurboTick] = useState(0);
  const [resetTick, setResetTick] = useState(0);
  const [activeSliceId, setActiveSliceId] = useState<string>('state-faac');
  const [activeGateId, setActiveGateId] = useState<KatsinaGateInfo['id']>('kofar-soro');
  const [focusGateT, setFocusGateT] = useState<number | null>(null);
  const [selectedGateLga, setSelectedGateLga] = useState<string | null>(null);
  const audioState = useGameAudioState();
  const soundMode: GameSoundMode = !audioState.globalEnabled ? 'muted' : audioState.mode;
  const soundOn = soundMode !== 'muted';
  const [started, setStarted] = useState(false);
  const [confettiTick, setConfettiTick] = useState(0);
  const [bigConfetti, setBigConfetti] = useState(false);
  const [toast, setToast] = useState<GameToastData | null>(null);
  const [showVictory, setShowVictory] = useState(false);

  const handleStartGame = () => {
    haptics.success();
    fdrAudioManager.pause(true);
    // Clean single-stream handoff from Global Ambient -> 3D Game (zero overlap!)
    gameAudio.setGameSessionActive(true);
    gameAudio.playEngineStart();
    setStarted(true);
    trackEvent('feynman_play', 'learn', 'Pressed Start Driving');
  };

  const handleCycleSoundMode = () => {
    haptics.tap();
    if (!audioState.globalEnabled) {
      gameAudio.setGlobalEnabled(true);
      gameAudio.setMode('full');
      gameAudio.playGameStart(true);
      return;
    }
    const next = gameAudio.cycleMode();
    if (next === 'full') {
      fdrAudioManager.pause(true);
      gameAudio.playGameStart(true);
    } else if (next === 'sfx') {
      gameAudio.playDriveStep();
    }
  };

  const handleToggleSoundFromStart = () => {
    haptics.tap();
    if (!soundOn) {
      gameAudio.setGlobalEnabled(true);
      gameAudio.setMode('full');
      gameAudio.playGameStart(true);
    } else {
      gameAudio.setMode('muted');
    }
  };

  const handleCollectRoadCoin = (coinIdx: number, combo: number) => {
    if (collectedRoadCoins.includes(coinIdx)) return;
    const nextCount = collectedRoadCoins.length + 1;
    setCollectedRoadCoins((prev) => (prev.includes(coinIdx) ? prev : [...prev, coinIdx]));
    if (nextCount === TOTAL_ROAD_COINS) {
      gameAudio.playRankUp();
      fireConfetti(true);
      setToast({
        id: Date.now(),
        emoji: '🪙',
        title: lang === 'ha' ? 'Dukkan Tsabar Hanya 20/20!' : 'All 20 Road Coins Collected!',
        subtitle: lang === 'ha' ? '+200 Kari akan maki! Gwarzon Tuƙi!' : '+200 Road Bonus unlocked — Katsina Road Master!',
      });
    } else if (nextCount === 10) {
      setToast({
        id: Date.now(),
        emoji: '⚡',
        title: lang === 'ha' ? 'Rabin Hanya (10/20)!' : 'Halfway Road Coins (10/20)!',
        subtitle: combo >= 3 ? `🔥 x${combo} Coin Combo!` : 'Keep driving with GAS / TURBO!',
      });
    }
  };

  const fireConfetti = (big: boolean) => {
    setBigConfetti(big);
    setConfettiTick((t) => t + 1);
  };

  // Hand audio cleanly from Global Ambient -> 3D Game on entering tab, and back to Global Ambient on exit (zero overlap!)
  useEffect(() => {
    fdrAudioManager.pause(true);
    gameAudio.setGameSessionActive(true);
    return () => {
      gameAudio.setGameSessionActive(false);
    };
  }, []);

  // Persist streak, best streak, road coins, unlocked badges & active station in localStorage
  useEffect(() => {
    try {
      const payload: SavedFeynmanProgress = {
        activeIndex,
        completedIds,
        collectedRoadCoins,
        selectedAnswers,
        streak,
        bestStreak,
      };
      localStorage.setItem(FEYNMAN_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore private-mode storage failures
    }
  }, [activeIndex, completedIds, collectedRoadCoins, selectedAnswers, streak, bestStreak]);

  const isHa = lang === 'ha';
  const station = FEYNMAN_STATIONS[activeIndex];
  const chosenOpt = selectedAnswers[station.id];
  const isCorrect = chosenOpt === station.quiz.correctIndex;
  const totalCoins = completedIds.length * 100 + collectedRoadCoins.length * 10;
  const allComplete = completedIds.length === FEYNMAN_STATIONS.length;
  const rank = getKatsinaRank(completedIds.length, isHa);

  const activeSlice = useMemo(
    () => BUCKET_SLICES.find((s) => s.id === activeSliceId) ?? BUCKET_SLICES[0],
    [activeSliceId]
  );

  const activeAz = useMemo(
    () => FEYNMAN_AZ_GLOSSARY.find((item) => item.letter === activeLetter) ?? FEYNMAN_AZ_GLOSSARY[0],
    [activeLetter]
  );

  const activeGate = useMemo(
    () => KATSINA_GATES.find((g) => g.id === activeGateId) ?? KATSINA_GATES[0],
    [activeGateId]
  );

  const gateLgas = useMemo(() => {
    const byName = new Map<string, (typeof LEDGER_DATA.lgas)[number]>(
      LEDGER_DATA.lgas.map((l) => [l.name, l])
    );
    return activeGate.lgas
      .map((name) => byName.get(name))
      .filter((x): x is (typeof LEDGER_DATA.lgas)[number] => Boolean(x));
  }, [activeGate]);

  const gateTotalBn = useMemo(
    () => gateLgas.reduce((sum, l) => sum + l.cum_38m_net_bn, 0),
    [gateLgas]
  );

  const handleSelectStation = (idx: number) => {
    const clamped = Math.max(0, Math.min(FEYNMAN_STATIONS.length - 1, idx));
    haptics.tap();
    gameAudio.playDriveStep();
    setFocusGateT(null);
    setSelectedGateLga(null);
    setActiveIndex(clamped);
    const target = FEYNMAN_STATIONS[clamped];
    trackEvent('feynman_play', 'learn', `Stop ${clamped + 1}: ${target.heritageTagEn}`);
  };

  const handleDriveToGate = (gate: KatsinaGateInfo, lgaName?: string) => {
    haptics.tap();
    gameAudio.playDriveStep();
    setActiveGateId(gate.id);
    setFocusGateT(gate.roadT);
    setSelectedGateLga(lgaName ?? null);
    trackEvent(
      'feynman_play',
      'learn',
      lgaName ? `${gate.name} → ${lgaName} LGA` : `Gate: ${gate.name}`
    );
  };

  const handleAnswer = (optIdx: number) => {
    const alreadySolved = completedIds.includes(station.id);
    setSelectedAnswers((prev) => ({ ...prev, [station.id]: optIdx }));
    if (optIdx === station.quiz.correctIndex) {
      haptics.success();
      if (!alreadySolved) {
        const nextCompleted = [...completedIds, station.id];
        const nextStreak = streak + 1;
        setCompletedIds(nextCompleted);
        setStreak(nextStreak);
        setBestStreak((b) => Math.max(b, nextStreak));
        setCelebrateTick((t) => t + 1);

        const isRankUp = [2, 4, 6, 8].includes(nextCompleted.length);
        if (nextCompleted.length === FEYNMAN_STATIONS.length) {
          haptics.celebrate();
          gameAudio.playVictoryFanfare();
          fireConfetti(true);
          setShowVictory(true);
          trackEvent('feynman_complete', 'learn', 'Completed 8/8 Katsina Landmarks (800/800)');
        } else if (isRankUp) {
          haptics.celebrate();
          gameAudio.playRankUp();
          fireConfetti(false);
          const newRank = getKatsinaRank(nextCompleted.length, isHa);
          setToast({
            id: Date.now(),
            emoji: '🎖️',
            title: isHa ? 'Sabon Matsayi!' : 'Rank Up!',
            subtitle: newRank.title,
          });
        } else if ([3, 5].includes(nextStreak)) {
          gameAudio.playCoinCollect();
          gameAudio.playStreakSpark();
          fireConfetti(false);
          setToast({
            id: Date.now(),
            emoji: '🔥',
            title: isHa ? `Jere x${nextStreak}!` : `${nextStreak}-Answer Streak!`,
            subtitle: isHa ? 'Ci gaba haka!' : 'You are on fire — keep going!',
          });
        } else {
          gameAudio.playCoinCollect();
          fireConfetti(false);
        }
      } else {
        gameAudio.playCoinCollect();
      }
      trackEvent('feynman_quiz', 'learn', `Solved ${station.heritageTagEn} (${station.letters})`);
    } else {
      haptics.error();
      gameAudio.playWrongTap();
      if (!alreadySolved) setStreak(0);
    }
  };

  const handleTurboNext = () => {
    const nextIdx = activeIndex < FEYNMAN_STATIONS.length - 1 ? activeIndex + 1 : 0;
    haptics.select();
    gameAudio.playTurboBoost();
    setFocusGateT(null);
    setSelectedGateLga(null);
    setTurboTick((t) => t + 1);
    setActiveIndex(nextIdx);
    const target = FEYNMAN_STATIONS[nextIdx];
    trackEvent('feynman_play', 'learn', `Turbo Stop ${nextIdx + 1}: ${target.heritageTagEn}`);
  };

  const handleResetGame = () => {
    haptics.tap();
    setStarted(false);
    setResetTick((r) => r + 1);
    setActiveIndex(0);
    setCompletedIds([]);
    setCollectedRoadCoins([]);
    setSelectedAnswers({});
    setStreak(0);
    setShowVictory(false);
    setConfettiTick(0);
    setToast(null);
    setFocusGateT(null);
    setSelectedGateLga(null);
    // Keep bestStreak across resets (it's a lifetime record)
    try {
      localStorage.setItem(
        FEYNMAN_STORAGE_KEY,
        JSON.stringify({
          activeIndex: 0,
          completedIds: [],
          collectedRoadCoins: [],
          selectedAnswers: {},
          streak: 0,
          bestStreak,
        })
      );
    } catch {
      // ignore
    }
  };

  return (
    <div className="animate-tab-in space-y-5">
      <ConfettiBurst tick={confettiTick} big={bigConfetti} />
      <GameToast toast={toast} onDone={() => setToast(null)} />
      <GameStartScreen
        open={!started}
        isHa={isHa}
        hasProgress={completedIds.length > 0}
        solved={completedIds.length}
        total={FEYNMAN_STATIONS.length}
        soundOn={soundOn}
        onToggleSound={handleToggleSoundFromStart}
        onStart={handleStartGame}
      />
      <VictoryModal
        open={showVictory}
        isHa={isHa}
        bestStreak={bestStreak}
        totalCoins={totalCoins}
        onClose={() => setShowVictory(false)}
        onShare={() => {
          const text = isHa
            ? `Na zama Sarkin Gaskiya (${totalCoins}/1000) a wasan Kuɗin Katsina! Gwada ka ma: https://kudinkatsina.com`
            : `I became Sarkin Gaskiya (${totalCoins}/1000) in the KudinKatsina Money Road 3D game! Try it: https://kudinkatsina.com`;
          trackEvent('card_share', 'learn', 'Shared Sarkin Gaskiya victory');
          window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
        }}
        onCheckLga={
          onNavigateTab
            ? () => {
                setShowVictory(false);
                onNavigateTab('simple');
              }
            : undefined
        }
      />
      <section className="civic-card relative overflow-hidden rounded-2xl p-4 sm:p-5">
        {/* Subtle Hausa Terracotta-Gold-Emerald Cultural Top Ribbon */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#b45309] via-[#fbbf24] to-[#008751]"
        />

        <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10.5px] font-bold text-amber-800 dark:text-amber-300">
                <Landmark className="h-3.5 w-3.5" />
                <span>{isHa ? 'Al’adar Katsina · Hasumiyar Gobarau' : 'Katsina Heritage · Gobarau Minaret 3D'}</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10.5px] font-bold text-[#006b3f] dark:text-emerald-300">
                <Gamepad2 className="h-3 w-3" />
                <span>{isHa ? 'Hanyar Feynman A–Z' : 'Feynman A–Z'}</span>
              </span>
            </div>

            <h1 className="font-editorial mt-1.5 text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl dark:text-white">
              {isHa
                ? 'Tafiyar Gobarau 3D — Fahimci Kuɗin Katsina (₦2.09T Inflows · ₦1.25T Kashewa)'
                : 'The Gobarau Money Road — Play & Master Katsina’s Audited Ledger'}
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {isHa
                ? 'Tuƙa motar Naira ta wuce Kofar Soro, Gidajen Tubali, da Hasumiyar Gobarau (1348). Kowane tasha yana bayani a sauƙaƙe kamar ga yaro.'
                : 'Drive past Kofar Soro Gate, Hausa Tubali homes, Durbar flags & the 1348 Gobarau Minaret. Every stop breaks down public money with kid-simple analogies and coins.'}
            </p>
          </div>

          {/* Right HUD: Rank + Coins + Streak + Language */}
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/45 bg-amber-500/15 px-3 py-1.5">
              <Coins className="h-4 w-4 text-amber-500" />
              <span className="font-mono-num text-xs font-black text-amber-900 dark:text-amber-300">
                {totalCoins}/1000
              </span>
            </div>

            {(streak > 0 || bestStreak > 0) && (
              <div
                title={bestStreak > streak ? `Best saved streak: x${bestStreak}` : 'Saved streak'}
                className="inline-flex items-center gap-1 rounded-xl border border-orange-400/40 bg-orange-500/15 px-2.5 py-1.5"
              >
                <Flame className="h-3.5 w-3.5 text-orange-500" />
                <span className="font-mono-num text-xs font-extrabold text-orange-800 dark:text-orange-300">
                  x{streak}
                  {bestStreak > streak ? ` · Best x${bestStreak}` : ''}
                </span>
              </div>
            )}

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
                EN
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

            <button
              type="button"
              onClick={handleCycleSoundMode}
              title="Switch sound mode: Afro-Kalimba Music + SFX / SFX Only / Muted"
              className={`touch-press inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
                soundMode === 'full'
                  ? 'border-emerald-500/45 bg-emerald-500/15 text-[#006b3f] dark:text-emerald-300'
                  : soundMode === 'sfx'
                    ? 'border-amber-500/45 bg-amber-500/15 text-amber-900 dark:text-amber-300'
                    : 'border-slate-200 bg-white text-slate-400 dark:border-white/10 dark:bg-white/5'
              }`}
            >
              {soundMode === 'muted' ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              <span>{soundMode === 'full' ? 'Music + SFX' : soundMode === 'sfx' ? 'SFX Only' : 'Muted'}</span>
            </button>

            {(completedIds.length > 0 || collectedRoadCoins.length > 0) && (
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

        {/* Katsina Citizen Rank & Road Progress */}
        <div className="mt-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${rank.badge}`}>
              <Award className="h-3 w-3" />
              {rank.title}
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              {isHa ? `Tasha ${activeIndex + 1}/8` : `Landmark ${activeIndex + 1}/8`} ·{' '}
              <strong className="text-[#008751] dark:text-emerald-400">{completedIds.length}/8</strong>
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#b45309] via-[#fbbf24] to-[#008751] transition-all duration-500"
              style={{ width: `${((activeIndex + 1) / FEYNMAN_STATIONS.length) * 100}%` }}
            />
          </div>
        </div>
      </section>

      {/* MAIN 3D KATSINA HERITAGE VIEWPORT + STATION FEYNMAN CARD */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left/Top: 3D Katsina World + Drive Controls + Interactive ₦100 Bucket */}
        <div className="space-y-3 lg:col-span-7">
          <MoneyJourney3D
            stations={FEYNMAN_STATIONS}
            activeIndex={activeIndex}
            completedIds={completedIds}
            onSelectStation={handleSelectStation}
            isDark={isDark}
            celebrateTick={celebrateTick}
            turboTick={turboTick}
            resetTick={resetTick}
            paused={!started}
            collectedRoadCoins={collectedRoadCoins}
            onCollectRoadCoin={handleCollectRoadCoin}
            focusGateT={focusGateT}
            landmarkLabel={
              selectedGateLga
                ? `${activeGate.name} · ${selectedGateLga} LGA`
                : focusGateT !== null
                  ? isHa
                    ? activeGate.hausaTitle
                    : `${activeGate.name} · ${activeGate.directionEn}`
                  : isHa
                    ? station.heritageTagHa
                    : station.heritageTagEn
            }
          />

          {/* Tactile Drive & Turbo Boost Controls */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={activeIndex === 0}
              onClick={() => handleSelectStation(activeIndex - 1)}
              className="touch-press inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-extrabold text-slate-700 disabled:opacity-40 dark:border-white/10 dark:bg-[#111318] dark:text-slate-200"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{isHa ? 'Baya' : 'Previous'}</span>
            </button>

            <button
              type="button"
              onClick={handleTurboNext}
              className="touch-press inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 px-3 py-2.5 text-xs font-black text-slate-950 shadow-sm hover:brightness-110"
            >
              <span>🔥 {isHa ? 'Turbo Gaba' : 'Turbo Boost'}</span>
            </button>

            <button
              type="button"
              disabled={activeIndex === FEYNMAN_STATIONS.length - 1}
              onClick={() => handleSelectStation(activeIndex + 1)}
              className="touch-press inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#008751] to-emerald-600 px-3 py-2.5 text-xs font-extrabold text-white shadow-xs hover:brightness-105 disabled:opacity-40"
            >
              <span>{isHa ? 'Tasha Ta Gaba' : 'Next Stop'}</span>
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
                      ? 'border-amber-500 bg-amber-500 text-slate-950 shadow-xs'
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

          {/* Interactive Mini-Toy: Katsina's ₦2.09T De-Duplicated Inflows Shrunk to a ₦100 Note */}
          <div className="civic-card rounded-2xl p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100">
                {isHa ? 'Danna Ka Ga Yadda ₦2.09T na Kuɗin Shiga Ya Zama ₦100:' : 'Tap to Split Katsina’s ₦2.09T Inflows into One ₦100 Note:'}
              </span>
              <span className="font-mono-num text-[10.5px] font-bold text-amber-700 dark:text-amber-300">
                {activeSlice.naira} / ₦100
              </span>
            </div>

            <div className="flex h-8 w-full overflow-hidden rounded-xl border border-slate-200/80 dark:border-white/10">
              {BUCKET_SLICES.map((sl) => {
                const isSelected = sl.id === activeSlice.id;
                return (
                  <button
                    key={sl.id}
                    type="button"
                    onClick={() => {
                      haptics.tap();
                      setActiveSliceId(sl.id);
                    }}
                    style={{ width: `${sl.pct}%` }}
                    className={`${sl.color} flex items-center justify-center font-mono-num text-[10.5px] font-extrabold text-white transition ${
                      isSelected ? 'ring-2 ring-inset ring-white brightness-110' : 'opacity-80 hover:opacity-100'
                    }`}
                  >
                    {sl.naira}
                  </button>
                );
              })}
            </div>

            <div className="mt-2 rounded-lg bg-slate-50 px-2.5 py-2 text-[11.5px] text-slate-700 dark:bg-white/[0.04] dark:text-slate-200">
              <strong className="text-slate-950 dark:text-white">
                {isHa ? activeSlice.labelHa : activeSlice.labelEn} ({activeSlice.naira}):
              </strong>{' '}
              {isHa ? activeSlice.tipHa : activeSlice.tipEn}
            </div>
          </div>
        </div>

        {/* Right/Bottom: Active Station Feynman Explanation & Mini-Quiz */}
        <div className="civic-card flex flex-col justify-between space-y-4 rounded-2xl p-4 sm:p-5 lg:col-span-5">
          <div className="space-y-3.5">
            {/* Cultural Landmark + Stat Header */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2.5 py-1 text-[10.5px] font-bold text-amber-900 dark:text-amber-300">
                <Landmark className="h-3 w-3" />
                <span>{isHa ? station.heritageTagHa : station.heritageTagEn}</span>
              </span>
              <span className="font-mono-num text-xs font-extrabold text-[#006b3f] dark:text-emerald-300">
                {station.headlineStat}
              </span>
            </div>

            <h2 className="font-editorial text-lg font-extrabold text-slate-950 sm:text-xl dark:text-white">
              {isHa ? station.titleHa : station.titleEn}
            </h2>

            {/* Step 1: Feynman Everyday Analogy */}
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-50/75 p-3.5 dark:bg-emerald-500/10">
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
            <div className="rounded-xl border border-amber-500/35 bg-amber-50/75 p-3.5 dark:bg-amber-950/20">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>{isHa ? 'Tambayar Wasa (+100 Coins)' : 'Landmark Challenge (+100 Coins)'}</span>
                </span>
                {completedIds.includes(station.id) && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" /> +100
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
                      ? 'border-slate-200 bg-white text-slate-800 hover:border-amber-500 dark:border-white/10 dark:bg-[#111318] dark:text-slate-100'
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
                  className={`mt-2.5 space-y-2 rounded-xl px-3 py-2.5 text-[11.5px] font-semibold ${
                    isCorrect
                      ? 'bg-emerald-500/15 text-emerald-900 dark:text-emerald-200'
                      : 'bg-rose-500/15 text-rose-900 dark:text-rose-200'
                  }`}
                >
                  <div>
                    {isCorrect
                      ? isHa
                        ? station.quiz.feedbackCorrectHa
                        : station.quiz.feedbackCorrectEn
                      : isHa
                        ? station.quiz.feedbackWrongHa
                        : station.quiz.feedbackWrongEn}
                  </div>
                  {isCorrect && activeIndex < FEYNMAN_STATIONS.length - 1 && (
                    <button
                      type="button"
                      onClick={() => handleSelectStation(activeIndex + 1)}
                      className="touch-press inline-flex items-center gap-1.5 rounded-lg bg-[#008751] px-3 py-1.5 text-[11px] font-bold text-white shadow-xs"
                    >
                      <span>{isHa ? 'Tuƙa Zuwa Tasha Ta Gaba' : 'Drive to Next Katsina Landmark'}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* All 8 Stations Celebration Card */}
          {allComplete && (
            <div className="rounded-2xl border border-amber-400/50 bg-gradient-to-r from-[#008751] via-emerald-700 to-[#b45309] p-4 text-white shadow-md">
              <div className="flex items-center gap-2.5">
                <Trophy className="h-6 w-6 shrink-0 text-amber-300" />
                <div>
                  <div className="font-editorial text-sm font-extrabold">
                    {isHa ? 'Sarkin Gaskiya · Gwarzon Gobarau (800/800)!' : 'Sarkin Gaskiya · Katsina Master Auditor (800/800)!'}
                  </div>
                  <div className="text-[11px] text-amber-50">
                    {isHa
                      ? 'Ka kammala dukkan tashoshin al’adar Katsina daga Kofar Soro zuwa Hasumiyar Gobarau!'
                      : 'You conquered every Katsina landmark from Kofar Soro to Gobarau Minaret!'}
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

      {/* HISTORIC KATSINA CITY GATES (ƘOFOFIN KATSINA) & 34-LGA COSTS EXPLORER */}
      <section className="civic-card overflow-hidden rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
              <Landmark className="h-3.5 w-3.5" />
              <span>{isHa ? 'Ƙofofin Katsina Masu Tarihi & Kuɗin LGAs 34' : 'Ancient Gates of Katsina (Ƙofofin Katsina) & 34-LGA Costs'}</span>
            </div>
            <h3 className="font-editorial text-lg font-extrabold text-slate-950 sm:text-xl dark:text-white">
              {isHa
                ? 'Zaɓi Ƙofar Katsina Don Tuƙa Motar 3D & Ganin Kuɗin Kowane LGA'
                : 'Tap Any Katsina City Gate to Drive There in 3D & See Every LGA’s FAAC Cost'}
            </h3>
          </div>
          <span className="font-mono-num inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/12 px-3 py-1.5 text-xs font-extrabold text-amber-900 dark:text-amber-300">
            {activeGate.name}: ₦{gateTotalBn.toFixed(2)}B ({gateLgas.length} LGAs)
          </span>
        </div>

        {/* 4 Historic Katsina City Gate Tabs */}
        <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {KATSINA_GATES.map((gate) => {
            const isSel = gate.id === activeGate.id;
            return (
              <button
                key={gate.id}
                type="button"
                onClick={() => handleDriveToGate(gate)}
                className={`touch-press rounded-xl border p-2.5 text-left transition ${
                  isSel
                    ? 'border-amber-500 bg-gradient-to-br from-amber-500/18 to-emerald-500/12 shadow-xs dark:border-amber-400'
                    : 'border-slate-200 bg-white hover:border-amber-400/60 dark:border-white/10 dark:bg-[#111318]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-editorial text-xs font-extrabold text-slate-950 sm:text-sm dark:text-white">
                    {gate.name}
                  </span>
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: gate.accentHex }}
                  />
                </div>
                <div className="mt-0.5 truncate text-[10.5px] font-medium text-slate-500 dark:text-slate-400">
                  {isHa ? gate.directionHa : gate.directionEn}
                </div>
                <div className="font-mono-num mt-1 text-[10px] font-bold text-[#006b3f] dark:text-emerald-300">
                  {gate.lgas.length} LGAs
                </div>
              </button>
            );
          })}
        </div>

        {/* Cultural Story Banner for Selected Gate */}
        <div className="mt-3 rounded-xl border border-amber-400/30 bg-amber-50/70 px-3.5 py-2.5 text-xs text-slate-800 dark:bg-amber-950/20 dark:text-amber-100">
          <strong className="text-amber-900 dark:text-amber-300">
            {isHa ? activeGate.hausaTitle : `${activeGate.name} (${activeGate.directionEn})`}:
          </strong>{' '}
          {isHa ? activeGate.cultureNoteHa : activeGate.cultureNoteEn}
        </div>

        {/* Local Government Cost Cards Behind This Gate */}
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {gateLgas.map((lga) => {
            const isPicked = selectedGateLga === lga.name;
            const perCapita = Math.round((lga.cum_38m_net_bn * 1e9) / Math.max(1, lga.pop_proj));
            return (
              <button
                key={lga.name}
                type="button"
                onClick={() => handleDriveToGate(activeGate, lga.name)}
                className={`touch-press flex flex-col justify-between rounded-xl border p-3 text-left transition ${
                  isPicked
                    ? 'border-[#008751] bg-emerald-500/12 ring-1 ring-[#008751] dark:bg-emerald-500/15'
                    : 'border-slate-200/80 bg-slate-50/70 hover:border-[#008751]/60 dark:border-white/[0.08] dark:bg-[#161922]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-editorial text-sm font-extrabold text-slate-950 dark:text-white">
                      {lga.name} LGA
                    </div>
                    <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                      {lga.wards} Wards · {lga.zone.split(' ')[0]}
                    </div>
                  </div>
                  <span className="font-mono-num rounded-lg bg-[#008751]/15 px-2 py-0.5 text-xs font-extrabold text-[#006b3f] dark:text-emerald-300">
                    ₦{lga.cum_38m_net_bn.toFixed(2)}B
                  </span>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 border-t border-slate-200/70 pt-2 font-mono-num text-[10.5px] text-slate-600 dark:border-white/[0.07] dark:text-slate-300">
                  <span>~₦{lga.avg_monthly_25_26_m.toFixed(0)}M/mo</span>
                  <span>~₦{perCapita.toLocaleString()}/person</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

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

        {/* 26 Letter Tiles Grid: 7 cols on small phones -> 13 cols (2 clean rows) on sm+ */}
        <div className="mt-3.5 grid grid-cols-7 gap-1.5 sm:[grid-template-columns:repeat(13,minmax(0,1fr))]">
          {FEYNMAN_AZ_GLOSSARY.map((item) => {
            const isSel = item.letter === activeAz.letter;
            return (
              <button
                key={item.letter}
                type="button"
                onClick={() => {
                  haptics.tap();
                  setActiveLetter(item.letter);
                }}
                className={`touch-press flex h-9 items-center justify-center rounded-xl border font-mono-num text-xs font-extrabold transition ${
                  isSel
                    ? 'border-[#008751] bg-[#008751] text-white shadow-xs'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-amber-500/60 dark:border-white/10 dark:bg-[#111318] dark:text-slate-200'
                }`}
              >
                {item.letter}
              </button>
            );
          })}
        </div>

        {/* Active Letter Detail Card */}
        <div className="mt-4 rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-emerald-50/80 via-white to-amber-50/40 p-4 dark:from-emerald-950/25 dark:via-[#111318] dark:to-[#111318]">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#008751] to-[#b45309] font-mono-num text-xl font-black text-white shadow-xs">
              {activeAz.letter}
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="font-editorial text-base font-extrabold text-slate-950 dark:text-white">
                {isHa ? activeAz.termHa : activeAz.termEn}
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-slate-700 sm:text-[13px] dark:text-slate-200">
                <strong className="text-[#006b3f] dark:text-emerald-300">
                  {isHa ? 'Misali Mai Sauƙi:' : 'Simple Analogy:'}
                </strong>{' '}
                {isHa ? activeAz.analogyHa : activeAz.analogyEn}
              </p>
              <p className="mt-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                <strong className="text-slate-900 dark:text-white">
                  {isHa ? 'A Katsina:' : 'Verified Katsina Fact:'}
                </strong>{' '}
                {isHa ? activeAz.factHa : activeAz.factEn}
              </p>
              <div className="mt-2.5">
                <SourcePills ids={activeAz.sourceIds} compact />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default FeynmanGameTab;
