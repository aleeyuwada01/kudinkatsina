import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Calendar,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Languages,
  Loader2,
  Palette,
  Search,
  Share2,
  X,
} from 'lucide-react';
import {
  buildDailyDecideCards,
  getWatDayIndex,
  INEC_2027_ELECTIONS,
  resolveLiveDecideStamp,
  type DailyDecideCard,
  type ElectionTrack,
} from '../data/dailyDecideCards';
import { useInecCountdown } from '../hooks/useInecCountdown';
import {
  downloadDecidePosterPng,
  renderDecidePosterToBlob,
  type DecidePosterTheme,
} from '../utils/decidePosterCanvas';
import { SITE_DISPLAY_URL, type ShareCardSector } from '../data/shareCardsData';
import { SITE_VISUALS } from '../data/projectVisuals';
import { SourcePills } from '../components/SourcePills';
import { haptics } from '../utils/haptics';
import { trackEvent } from '../utils/tracker';

const THEMES: { id: DecidePosterTheme; label: string; dot: string }[] = [
  { id: 'carbon', label: 'Carbon Dark', dot: 'bg-[#12151c] border-emerald-400' },
  { id: 'naija', label: 'Naija Green', dot: 'bg-[#005c37] border-white' },
  { id: 'paper', label: 'Editorial White', dot: 'bg-white border-slate-900' },
];

const SECTORS: ('All' | ShareCardSector)[] = [
  'All',
  'Travels & Overheads',
  'Transparency & Gap (?)',
  '34 Local Governments',
  'Security & Frontline',
  'Roads & Infrastructure',
  'Health, Water & Schools',
  'Budgets, FAAC & Debt',
  'Agriculture & Energy',
];

/** Clean SVG Katsina State Heritage Emblem (Gobarau Minaret + Heraldic Shield) */
const KatsinaCrestSvg: React.FC<{ className?: string }> = ({ className = 'h-9 w-9' }) => (
  <svg viewBox="0 0 64 64" className={className} aria-label="Katsina State Heritage Emblem">
    <circle cx="32" cy="32" r="30" fill="#005c37" stroke="#fbbf24" strokeWidth="2.5" />
    <path
      d="M16 16 H48 V33 C48 45 32 51 32 51 C32 51 16 45 16 33 Z"
      fill="#008751"
      stroke="#ffffff"
      strokeWidth="1.6"
    />
    <path d="M25 43 L28 21 H36 L39 43 Z" fill="#fef3c7" />
    <rect x="27" y="17" width="10" height="4" fill="#fef3c7" />
    <rect x="30" y="14" width="4" height="3" fill="#fef3c7" />
    <rect x="26.5" y="28" width="11" height="2" fill="#005c37" />
    <rect x="25.5" y="34" width="13" height="2" fill="#005c37" />
  </svg>
);

/** Crisp Official Nigerian Flag SVG */
const NigerianFlagSvg: React.FC<{ className?: string }> = ({ className = 'h-6 w-10' }) => (
  <svg viewBox="0 0 60 36" className={`${className} overflow-hidden rounded border border-black/15 dark:border-white/20`} aria-label="Flag of Nigeria">
    <rect x="0" y="0" width="20" height="36" fill="#008751" />
    <rect x="20" y="0" width="20" height="36" fill="#ffffff" />
    <rect x="40" y="0" width="20" height="36" fill="#008751" />
  </svg>
);

function buildDecideCaption(card: DailyDecideCard, lang: 'en' | 'ha', nowMs = Date.now()): string {
  const isHa = lang === 'ha';
  const schedule = INEC_2027_ELECTIONS[card.electionTrack];
  const live = resolveLiveDecideStamp(card, nowMs);
  const banner = isHa ? live.decideBannerHa : live.decideBannerEn;
  return [
    `🇳🇬 ${banner}`,
    `🗓 ${isHa ? schedule.labelHa : schedule.labelEn} (${isHa ? schedule.displayDateHa : schedule.displayDateEn})`,
    `⏱ ${isHa ? 'Agogon Zaɓe (WAT):' : 'Live Timer (WAT):'} ${live.timerReadout}`,
    '',
    `📊 ${card.baseCard.statHighlight}`,
    `"${isHa ? card.baseCard.quoteHa : card.baseCard.quote}"`,
    '',
    `${isHa ? '✅ DA AN KASHE DA GASKIYA:' : '✅ IF SPENT RESPONSIBLY:'} ${isHa ? card.baseCard.ifSpentTrulyHa : card.baseCard.ifSpentTruly}`,
    `${isHa ? '⚠️ A YAU:' : '⚠️ TODAY:'} ${isHa ? card.baseCard.insteadWeGotHa : card.baseCard.insteadWeGot}`,
    '',
    `Sources: ${card.baseCard.sourceIds.join(', ')} · Official INEC Timetable`,
    `Verify every Naira: https://${SITE_DISPLAY_URL}`,
    '#KatsinaDecides2027 #KudinKatsina #NigeriaDecides2027',
  ].join('\n');
}

export const DailyDecideTab: React.FC = () => {
  const [track, setTrack] = useState<ElectionTrack>('governorship');
  const [lang, setLang] = useState<'en' | 'ha'>('en');
  const [theme, setTheme] = useState<DecidePosterTheme>('naija');
  const [sector, setSector] = useState<'All' | ShareCardSector>('All');
  const [search, setSearch] = useState('');
  const [visibleCount, setVisibleCount] = useState(12);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [previewCard, setPreviewCard] = useState<DailyDecideCard | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  // Live 1-second official INEC countdown synced identically with Overview & card downloads
  const countdown = useInecCountdown(track, 1000);
  const schedule = INEC_2027_ELECTIONS[track];
  const watDayKey = getWatDayIndex(countdown.nowMs);
  const liveMinuteKey = Math.floor(countdown.nowMs / 60_000);

  // Dynamically generates EXACTLY `max(1, totalDaysLeft)` unique cards synced to today's INEC calendar date (WAT)
  const allDailyCards = useMemo(
    () => buildDailyDecideCards(track, countdown.nowMs),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [track, watDayKey]
  );
  const todayCard = allDailyCards[0];

  const filteredDeck = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allDailyCards.filter((c) => {
      if (sector !== 'All' && c.baseCard.sector !== sector) return false;
      if (!q) return true;
      return `${c.cardNumber} card ${countdown.totalDaysLeft} day ${c.postDateLabelEn} ${c.baseCard.statHighlight} ${c.baseCard.quote} ${c.baseCard.quoteHa} ${c.baseCard.sector}`
        .toLowerCase()
        .includes(q);
    });
  }, [allDailyCards, sector, search, countdown.totalDaysLeft]);

  const visibleDeck = useMemo(() => filteredDeck.slice(0, visibleCount), [filteredDeck, visibleCount]);
  const remaining = Math.max(0, filteredDeck.length - visibleDeck.length);

  // Escape + scroll lock while HD modal is open
  useEffect(() => {
    if (!previewCard) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewCard(null);
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [previewCard]);

  // Live preview render for HD modal (refreshes cleanly with the live minute & date)
  useEffect(() => {
    if (!previewCard) {
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      return;
    }
    let cancelled = false;
    setPreviewLoading((prev) => prev || !previewUrl);
    renderDecidePosterToBlob(previewCard, { theme, lang })
      .then((blob) => {
        if (cancelled) return;
        const url = URL.createObjectURL(blob);
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
      })
      .finally(() => {
        if (!cancelled) setPreviewLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewCard, theme, lang, liveMinuteKey]);

  const handleDownload = async (card: DailyDecideCard) => {
    setBusyId(card.id);
    try {
      await downloadDecidePosterPng(card, { theme, lang });
      haptics.success();
      trackEvent('daily_poster_download', 'decide', `Day #${card.cardNumber} (${card.electionTrack}): ${card.baseCard.statHighlight}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleShareImage = async (card: DailyDecideCard) => {
    setBusyId(card.id);
    const nowMs = Date.now();
    const live = resolveLiveDecideStamp(card, nowMs);
    const caption = buildDecideCaption(card, lang, nowMs);
    try {
      const blob = await renderDecidePosterToBlob(card, { theme, lang, nowMs });
      const file = new File(
        [blob],
        `kudinkatsina_decide_${card.electionTrack.slice(0, 3)}_d${String(live.dayNumber).padStart(3, '0')}_c${String(card.cardNumber).padStart(2, '0')}_${lang}.png`,
        { type: 'image/png' }
      );
      if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title: live.decideBannerEn, text: caption, files: [file] });
        haptics.success();
        trackEvent('daily_poster_share', 'decide', `Day #${card.cardNumber} (${card.electionTrack}): ${card.baseCard.statHighlight}`);
        return;
      }
      await downloadDecidePosterPng(card, { theme, lang });
      window.open(`https://wa.me/?text=${encodeURIComponent(caption)}`, '_blank', 'noopener,noreferrer');
      haptics.success();
      trackEvent('daily_poster_share', 'decide', `WhatsApp Day #${card.cardNumber}: ${card.baseCard.statHighlight}`);
    } catch {
      // Cancelled
    } finally {
      setBusyId(null);
    }
  };

  const handleCopy = (card: DailyDecideCard) => {
    navigator.clipboard?.writeText(buildDecideCaption(card, lang)).catch(() => undefined);
    setCopiedId(card.id);
    haptics.success();
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const isHa = lang === 'ha';
  const liveSpotlightStamp = todayCard ? resolveLiveDecideStamp(todayCard, countdown.nowMs) : null;
  const livePreviewStamp = previewCard ? resolveLiveDecideStamp(previewCard, countdown.nowMs) : null;

  return (
    <div className="animate-tab-in space-y-6">
      {/* OFFICIAL INEC 2027 COUNTDOWN HEADER */}
      <section className="relative overflow-hidden rounded-2xl border border-emerald-500/30 bg-[#042419] p-4 text-white shadow-lg sm:p-7">
        <img
          src={SITE_VISUALS.dailyDecideBg}
          alt="Nigerian emerald and golden African unity geometric background"
          loading="lazy"
          decoding="async"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-55"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#031f15]/90 via-[#042b1d]/75 to-[#063826]/85" />
        <div className="relative z-10 flex flex-col justify-between gap-4 sm:gap-5 lg:flex-row lg:items-start">
          <div className="space-y-2.5 sm:space-y-3">
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <KatsinaCrestSvg className="h-8 w-8 shrink-0 sm:h-10 sm:w-10" />
              <NigerianFlagSvg className="h-6 w-9 shrink-0 sm:h-7 sm:w-11" />
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300 sm:text-[11px]">
                  {schedule.sourceLabel} · {schedule.pollingWindow}
                </div>
                <h1 className="font-editorial text-xl font-bold tracking-tight text-white sm:text-3xl">
                  {isHa
                    ? `Kwanaki ${countdown.totalDaysLeft} Zuwa Zaɓe — Katunan "Yi Shawara" Na Kullum`
                    : `${countdown.totalDaysLeft} Days To Election — Daily "Decide" Poster Deck`}
                </h1>
              </div>
            </div>

            <p className="max-w-2xl text-sm leading-relaxed text-emerald-50/90">
              {isHa
                ? `Wannan sabon sashe ne na musamman (ba tare da taɓa katuna 111 na baya ba) wanda ke ƙirƙirar kati ${allDailyCards.length} daidai da kwanakin da suka rage zuwa ${schedule.displayDateHa}. Duk katunan da aka sauke suna nuna ainihin agogon zaɓen yau kai tsaye.`
                : `A dedicated daily countdown deck — separate from the original 111 Share Cards — automatically synced to INEC’s official 2027 timetable. Exactly ${allDailyCards.length} unique posters are generated (matching the days left until ${schedule.displayDateEn}), and every download stamps the live election timer & current date.`}
            </p>

            {/* Election Track Switcher (Governorship vs. Presidential) */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {(Object.keys(INEC_2027_ELECTIONS) as ElectionTrack[]).map((key) => {
                const item = INEC_2027_ELECTIONS[key];
                const active = track === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      haptics.select();
                      setTrack(key);
                      setVisibleCount(12);
                    }}
                    className={`touch-press rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      active
                        ? 'bg-[#008751] text-white shadow-xs'
                        : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-white/10 dark:bg-white/5 dark:text-slate-200'
                    }`}
                  >
                    {item.shortLabel}
                  </button>
                );
              })}

              <a
                href={schedule.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-semibold text-slate-500 hover:text-[#008751] dark:text-slate-400 dark:hover:text-emerald-400"
              >
                <span>INEC Timetable</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          {/* Crisp Live Countdown Clock Block (synced identically with Overview & card downloads) */}
          <div className="shrink-0 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-[#0b0d12]">
            <div className="mb-2 flex items-center justify-between gap-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <span>{isHa ? 'AGOGON ZAƁE NA YANZU (WAT)' : 'LIVE ELECTION TIMER (WAT)'}</span>
              <span className="font-mono-num text-[#008751] dark:text-emerald-400">{allDailyCards.length} Cards</span>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center" role="timer" aria-label={`${countdown.totalDaysLeft} days remaining to election`}>
              {[
                [String(countdown.totalDaysLeft).padStart(2, '0'), isHa ? 'Kwana' : 'Days'],
                [String(countdown.rollover.hours).padStart(2, '0'), isHa ? 'Awa' : 'Hrs'],
                [String(countdown.rollover.minutes).padStart(2, '0'), isHa ? 'Minti' : 'Min'],
                [String(countdown.rollover.seconds).padStart(2, '0'), isHa ? 'Daƙiƙa' : 'Sec'],
              ].map(([val, lbl]) => (
                <div
                  key={lbl}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-white/10 dark:bg-[#14171f]"
                >
                  <div className="font-mono-num text-xl font-bold text-slate-950 tabular-nums sm:text-2xl dark:text-white">{val}</div>
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {lbl}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-2 text-center font-mono-num text-[10px] font-medium text-slate-500 dark:text-slate-400">
              {isHa
                ? 'Kowace siffa da aka sauke tana ɗaukar wannan agogon zaɓe na yau'
                : 'Every downloaded card stamps this exact live election timer & date'}
            </div>
          </div>
        </div>

        {/* Language, Poster Theme & Search Bar */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-4 dark:border-white/[0.08]">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-white/10 dark:bg-white/5">
              {(['en', 'ha'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    haptics.tap();
                    setLang(code);
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    lang === code
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {code === 'en' && <Languages className="h-3.5 w-3.5" />}
                  {code === 'en' ? 'English' : 'Hausa'}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 dark:border-white/10 dark:bg-white/5">
              <Palette className="h-3.5 w-3.5 text-slate-500" />
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Poster:</span>
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  title={t.label}
                  onClick={() => {
                    haptics.tap();
                    setTheme(t.id);
                  }}
                  className={`h-4.5 w-4.5 rounded-full border-2 transition ${t.dot} ${
                    theme === t.id ? 'scale-110 ring-2 ring-[#008751] ring-offset-2 dark:ring-offset-[#111318]' : 'opacity-65 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="daily-decide-search"
              name="dailyDecideSearch"
              aria-label="Search daily countdown cards"
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setVisibleCount(12);
              }}
              placeholder={isHa ? 'Nemo kati, LGA ko fanni...' : 'Search by card #, date, LGA or sector...'}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs font-medium text-slate-900 placeholder-slate-400 focus:border-[#008751] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/5 dark:text-white"
            />
          </div>
        </div>
      </section>

      {/* TODAY'S DAILY POST SPOTLIGHT */}
      {todayCard && liveSpotlightStamp && (
        <section className="civic-card overflow-hidden rounded-2xl border-l-4 border-l-[#008751]">
          <div className="flex flex-col justify-between gap-5 p-5 sm:p-6 lg:flex-row lg:items-center">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-[#008751] px-2.5 py-1 font-mono-num text-[11px] font-bold text-white">
                  {isHa ? 'KATIN YAU (POST TODAY)' : "TODAY'S DAILY POST"}
                </span>
                <span className="inline-flex items-center gap-1 font-mono-num text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <Calendar className="h-3.5 w-3.5 text-[#008751] dark:text-emerald-400" />
                  {isHa ? liveSpotlightStamp.postDateLabelHa : liveSpotlightStamp.postDateLabelEn}
                </span>
                <span className="font-mono-num text-xs font-bold text-slate-900 dark:text-white">
                  · {isHa ? liveSpotlightStamp.decideBannerHa : liveSpotlightStamp.decideBannerEn}
                </span>
              </div>

              <h2 className="font-editorial text-xl font-bold text-slate-950 sm:text-2xl dark:text-white">
                {todayCard.baseCard.statHighlight}
              </h2>
              <p className="max-w-3xl text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                “{isHa ? todayCard.baseCard.quoteHa : todayCard.baseCard.quote}”
              </p>
              <div className="pt-1">
                <SourcePills ids={todayCard.baseCard.sourceIds} label="Verified:" compact />
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setPreviewCard(todayCard)}
                className="touch-press inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 hover:border-slate-300 dark:border-white/12 dark:bg-white/6 dark:text-white"
              >
                <Eye className="h-4 w-4" />
                <span>Preview HD</span>
              </button>
              <button
                type="button"
                disabled={busyId === todayCard.id}
                onClick={() => void handleDownload(todayCard)}
                className="touch-press inline-flex items-center gap-1.5 rounded-xl bg-[#008751] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#006b3f]"
              >
                {busyId === todayCard.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                <span>Download Today&apos;s PNG</span>
              </button>
              <button
                type="button"
                onClick={() => void handleShareImage(todayCard)}
                className="touch-press inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950"
              >
                <Share2 className="h-4 w-4" />
                <span>Post Now</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* SECTOR FILTER CHIPS */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
        {SECTORS.map((sec) => {
          const count = sec === 'All' ? allDailyCards.length : allDailyCards.filter((c) => c.baseCard.sector === sec).length;
          if (sec !== 'All' && count === 0) return null;
          const active = sector === sec;
          return (
            <button
              key={sec}
              type="button"
              onClick={() => {
                haptics.tap();
                setSector(sec);
                setVisibleCount(12);
              }}
              className={`touch-press inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-white/10 dark:bg-[#111318] dark:text-slate-300'
              }`}
            >
              <span>{sec}</span>
              <span className="font-mono-num text-[10.5px] opacity-70">{count}</span>
            </button>
          );
        })}
      </div>

      {/* DAILY COUNTDOWN CARDS GRID */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {visibleDeck.map((card) => {
          const isBusy = busyId === card.id;
          const liveDays = liveSpotlightStamp ? liveSpotlightStamp.dayNumber : countdown.totalDaysLeft;
          const liveDateLabel = liveSpotlightStamp
            ? isHa
              ? liveSpotlightStamp.postDateLabelHa
              : liveSpotlightStamp.postDateLabelEn
            : card.postDateLabelEn;
          const liveBannerEn = liveSpotlightStamp ? liveSpotlightStamp.decideBannerEn : card.decideBannerEn;
          const caption = buildDecideCaption(card, lang, countdown.nowMs);
          return (
            <article key={card.id} className="civic-card flex flex-col justify-between overflow-hidden rounded-2xl">
              {/* Authentic Nigerian Flag Top Bar */}
              <div className="naija-flag-ribbon h-1 w-full" />

              <div className="flex flex-1 flex-col justify-between p-5">
                <div className="space-y-3.5">
                  {/* Card Top Identity: Katsina Crest + Nigerian Flag + Live Date */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <KatsinaCrestSvg className="h-8 w-8 shrink-0" />
                      <div className="leading-tight">
                        <div className="text-[11px] font-bold text-slate-900 dark:text-white">Katsina State</div>
                        <div className="font-mono-num text-[10px] text-slate-500 dark:text-slate-400">
                          {liveDateLabel} · #{String(card.cardNumber).padStart(2, '0')}/{allDailyCards.length}
                        </div>
                      </div>
                    </div>
                    <NigerianFlagSvg className="h-5 w-8 shrink-0" />
                  </div>

                  {/* Bold Live INEC Countdown & DECIDE Strip */}
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-[#008751] px-3.5 py-2.5 text-white">
                    <div>
                      <div className="font-mono-num text-lg font-bold leading-none">
                        {liveDays} {isHa ? 'KWANA' : liveDays === 1 ? 'DAY' : 'DAYS'}
                      </div>
                      <div className="mt-0.5 text-[10px] font-medium text-emerald-100">
                        {countdown.isElectionDay
                          ? isHa
                            ? 'RANAR ZAƁE YAU'
                            : 'ELECTION DAY TODAY'
                          : isHa
                            ? 'ZUWA ZAƁEN 2027'
                            : 'TO ELECTION DAY'}
                      </div>
                    </div>
                    <span className="rounded-lg bg-white px-2.5 py-1 font-mono-num text-xs font-extrabold tracking-wider text-[#005c37]">
                      {isHa ? 'YI SHAWARA' : 'DECIDE'}
                    </span>
                  </div>

                  {/* Verified Stat & Quote */}
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {card.baseCard.sector}
                    </div>
                    <div className="font-mono-num mt-0.5 text-base font-bold text-[#006b3f] dark:text-emerald-400">
                      {card.baseCard.statHighlight}
                    </div>
                    <p className="mt-2 text-sm font-semibold leading-snug text-slate-900 dark:text-slate-100">
                      “{isHa ? card.baseCard.quoteHa : card.baseCard.quote}”
                    </p>
                  </div>

                  {/* Dual Transformation Contrast */}
                  <div className="space-y-2 text-xs">
                    <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/8 p-3">
                      <div className="font-mono-num text-[10px] font-bold uppercase text-[#006b3f] dark:text-emerald-400">
                        {isHa ? 'Da An Kashe Da Gaskiya:' : 'If Spent Transparently:'}
                      </div>
                      <p className="mt-0.5 leading-relaxed text-slate-700 dark:text-slate-200">
                        {isHa ? card.baseCard.ifSpentTrulyHa : card.baseCard.ifSpentTruly}
                      </p>
                    </div>
                    <div className="rounded-xl border border-amber-500/25 bg-amber-500/8 p-3">
                      <div className="font-mono-num text-[10px] font-bold uppercase text-amber-800 dark:text-amber-300">
                        {isHa ? 'Abin Da Muke Gani A Yau:' : 'What Citizens See Today:'}
                      </div>
                      <p className="mt-0.5 leading-relaxed text-slate-700 dark:text-slate-200">
                        {isHa ? card.baseCard.insteadWeGotHa : card.baseCard.insteadWeGot}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="mt-4 space-y-3 border-t border-slate-200/80 pt-3.5 dark:border-white/[0.08]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <SourcePills ids={card.baseCard.sourceIds.slice(0, 3)} compact />
                    <span className="font-mono-num text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {SITE_DISPLAY_URL}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDownload(card)}
                      className="touch-press inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#008751] px-3 py-2 text-xs font-semibold text-white hover:bg-[#006b3f] disabled:opacity-60"
                    >
                      {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                      <span>Download PNG</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleShareImage(card)}
                      className="touch-press inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:border-slate-300 dark:border-white/12 dark:bg-white/6 dark:text-white"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      <span>Share</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-1 text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(caption)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg bg-emerald-500/10 px-2 py-1 font-semibold text-[#006b3f] hover:bg-[#008751] hover:text-white dark:text-emerald-400"
                      >
                        WhatsApp
                      </a>
                      <a
                        href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
                          `${liveBannerEn} — ${card.baseCard.statHighlight}. Verify on https://${SITE_DISPLAY_URL} #KatsinaDecides2027`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg bg-slate-100 px-2 py-1 font-semibold text-slate-700 hover:bg-slate-900 hover:text-white dark:bg-white/8 dark:text-slate-200"
                      >
                        X
                      </a>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setPreviewCard(card)}
                        className="rounded-lg border border-slate-200 px-2 py-1 font-semibold text-slate-600 hover:text-slate-950 dark:border-white/10 dark:text-slate-300"
                      >
                        HD
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(card)}
                        className="rounded-lg border border-slate-200 p-1 text-slate-600 dark:border-white/10 dark:text-slate-300"
                      >
                        {copiedId === card.id ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {/* LOAD MORE DAILY CARDS */}
      {remaining > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-3 py-2">
          <button
            type="button"
            onClick={() => {
              haptics.select();
              setVisibleCount((v) => v + 12);
            }}
            className="touch-press rounded-xl bg-slate-900 px-5 py-3 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950"
          >
            Load {Math.min(12, remaining)} More Cards ({remaining} Left)
          </button>
          <button
            type="button"
            onClick={() => setVisibleCount(filteredDeck.length)}
            className="touch-press rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-slate-700 dark:border-white/12 dark:bg-white/5 dark:text-slate-200"
          >
            Show All {filteredDeck.length} Cards
          </button>
        </div>
      )}

      {/* HD 1080×1350 DECIDE POSTER PREVIEW MODAL (Portal-mounted on body so fixed inset-0 is always viewport-centered) */}
      {previewCard &&
        livePreviewStamp &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6"
            onClick={() => setPreviewCard(null)}
          >
            <div
              className="flex max-h-[92dvh] w-full max-w-xl min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-white/12 dark:bg-[#111318]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-white/10">
                <div>
                  <div className="text-sm font-bold text-slate-950 dark:text-white">
                    {isHa ? livePreviewStamp.decideBannerHa : livePreviewStamp.decideBannerEn} · {livePreviewStamp.cardPositionLabel}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    1080×1350 HD PNG · Live Timer: {livePreviewStamp.timerReadout} · {livePreviewStamp.postDateLabelEn}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewCard(null)}
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 dark:border-white/10 dark:text-slate-300"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-2.5 dark:border-white/10 dark:bg-[#0b0d12]">
                <div className="flex items-center gap-1.5">
                  {THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTheme(t.id)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                        theme === t.id
                          ? 'bg-[#008751] text-white'
                          : 'border border-slate-200 bg-white text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  {(['en', 'ha'] as const).map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setLang(l)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                        lang === l
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                          : 'border border-slate-200 bg-white text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
                      }`}
                    >
                      {l === 'en' ? 'English' : 'Hausa'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-1 min-h-0 items-center justify-center overflow-hidden bg-black/90 p-3 sm:p-4">
                {previewLoading || !previewUrl ? (
                  <div className="flex flex-col items-center gap-2 py-12 text-xs font-semibold text-slate-300">
                    <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
                    Rendering HD Poster...
                  </div>
                ) : (
                  <img
                    src={previewUrl}
                    alt={livePreviewStamp.decideBannerEn}
                    className="h-auto max-h-[calc(92dvh-230px)] sm:max-h-[calc(92dvh-205px)] w-auto max-w-full rounded-xl object-contain shadow-2xl"
                  />
                )}
              </div>

              <div className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-200 px-5 py-3.5 dark:border-white/10">
                <span className="font-mono-num text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {SITE_DISPLAY_URL}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleShareImage(previewCard)}
                    className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:border-white/12 dark:text-white"
                  >
                    Share Image
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDownload(previewCard)}
                    className="rounded-xl bg-[#008751] px-4 py-2 text-xs font-semibold text-white hover:bg-[#006b3f]"
                  >
                    Download HD PNG
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
