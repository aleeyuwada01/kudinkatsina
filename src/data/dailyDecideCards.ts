import { buildCivicShareCards, SITE_DISPLAY_URL, type CivicShareCard } from './shareCardsData';

export type ElectionTrack = 'governorship' | 'presidential';

export interface InecElectionSchedule {
  id: ElectionTrack;
  labelEn: string;
  labelHa: string;
  shortLabel: string;
  isoDateWat: string; // Official INEC 2027 Election Date at 08:30 WAT
  displayDateEn: string;
  displayDateHa: string;
  pollingWindow: string;
  sourceLabel: string;
  sourceUrl: string;
}

/**
 * Official INEC 2027 Nigeria General Election Timetable (inecnigeria.org)
 * - Presidential & National Assembly: Saturday, January 16, 2027 (8:30 AM – 2:30 PM WAT)
 * - Governorship & State Houses of Assembly (incl. Katsina State): Saturday, February 6, 2027 (8:30 AM – 2:30 PM WAT)
 */
export const INEC_2027_ELECTIONS: Record<ElectionTrack, InecElectionSchedule> = {
  governorship: {
    id: 'governorship',
    labelEn: 'Katsina Governorship & State Assembly Election',
    labelHa: 'Zaɓen Gwamnan Katsina da Majalisar Jiha',
    shortLabel: 'Governorship (Feb 6, 2027)',
    isoDateWat: '2027-02-06T08:30:00+01:00',
    displayDateEn: 'Saturday, February 6, 2027',
    displayDateHa: 'Asabar, 6 Ga Fabrairu, 2027',
    pollingWindow: '8:30 AM – 2:30 PM WAT (BVAS & PVC)',
    sourceLabel: 'Official INEC 2027 Timetable',
    sourceUrl: 'https://www.inecnigeria.org',
  },
  presidential: {
    id: 'presidential',
    labelEn: 'Presidential & National Assembly Election',
    labelHa: 'Zaɓen Shugaban Ƙasa da Majalisar Tarayya',
    shortLabel: 'Presidential & NASS (Jan 16, 2027)',
    isoDateWat: '2027-01-16T08:30:00+01:00',
    displayDateEn: 'Saturday, January 16, 2027',
    displayDateHa: 'Asabar, 16 Ga Janairu, 2027',
    pollingWindow: '8:30 AM – 2:30 PM WAT (BVAS & PVC)',
    sourceLabel: 'Official INEC 2027 Timetable',
    sourceUrl: 'https://www.inecnigeria.org',
  },
};

export const WAT_OFFSET_MS = 3_600_000;
export const DAY_MS = 86_400_000;

export interface LiveCountdown {
  totalDaysLeft: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  /** Time left until the next midnight in Nigeria (WAT) — when totalDaysLeft drops by 1. */
  rollover: { hours: number; minutes: number; seconds: number };
  isElectionDay: boolean;
  isElectionDayOrPast: boolean;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

export function getWatDayIndex(tsMs = Date.now()): number {
  return Math.floor((tsMs + WAT_OFFSET_MS) / DAY_MS);
}

/**
 * Computes exact live countdown to the official INEC election date in Nigeria WAT (UTC+1).
 * `totalDaysLeft` + `rollover` stay strictly synchronized across the Overview timer, Daily Decide
 * timer, and every downloaded Daily Decide poster PNG.
 */
export function getInecCountdown(track: ElectionTrack, nowMs = Date.now()): LiveCountdown {
  const targetMs = new Date(INEC_2027_ELECTIONS[track].isoDateWat).getTime();
  const diffMs = targetMs - nowMs;

  const nowWatDay = getWatDayIndex(nowMs);
  const targetWatDay = getWatDayIndex(targetMs);
  const calendarDays = Math.max(0, targetWatDay - nowWatDay);
  const isElectionDay = targetWatDay === nowWatDay;

  const msIntoWatDay = (((nowMs + WAT_OFFSET_MS) % DAY_MS) + DAY_MS) % DAY_MS;
  const rolloverLeftSec = Math.max(0, Math.floor((DAY_MS - msIntoWatDay) / 1000));
  const rollover = {
    hours: Math.floor(rolloverLeftSec / 3600),
    minutes: Math.floor((rolloverLeftSec % 3600) / 60),
    seconds: rolloverLeftSec % 60,
  };

  if (diffMs <= 0 || nowWatDay > targetWatDay) {
    return {
      totalDaysLeft: calendarDays,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      rollover,
      isElectionDay,
      isElectionDayOrPast: true,
    };
  }

  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  return {
    totalDaysLeft: calendarDays,
    days,
    hours,
    minutes,
    seconds,
    rollover,
    isElectionDay,
    isElectionDayOrPast: false,
  };
}

export interface DailyDecideCard {
  id: string;
  cardNumber: number; // 1 .. deckTotal
  dayNumber: number; // Current live days remaining to election (synced to timer)
  scheduleIndex: number; // 0-based position in deck
  isToday: boolean;
  postDateIso: string;
  postDateLabelEn: string;
  postDateLabelHa: string;
  electionTrack: ElectionTrack;
  electionDateEn: string;
  electionDateHa: string;
  decideBannerEn: string;
  decideBannerHa: string;
  baseCard: CivicShareCard;
  siteUrl: string;
}

/**
 * Dynamically generates EXACTLY `max(1, totalDaysLeft)` unique Daily Election Decide Cards
 * synced to INEC's official 2027 Election Timetable.
 * Every card carries today's live election timer countdown so whichever card is downloaded
 * or shared always shows the current, up-to-date countdown and date.
 * Leaves the original 111 Share Cards section completely untouched.
 */
export function buildDailyDecideCards(track: ElectionTrack, nowMs = Date.now()): DailyDecideCard[] {
  const schedule = INEC_2027_ELECTIONS[track];
  const countdown = getInecCountdown(track, nowMs);
  const cardCount = Math.max(1, countdown.totalDaysLeft);

  const basePool = buildCivicShareCards();
  const cards: DailyDecideCard[] = [];

  const postDate = new Date(nowMs);
  const postDateLabelEn = postDate.toLocaleDateString('en-NG', {
    timeZone: 'Africa/Lagos',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const postDateLabelHa = postDate.toLocaleDateString('en-NG', {
    timeZone: 'Africa/Lagos',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const liveDays = countdown.totalDaysLeft;
  const bannerEn = countdown.isElectionDay
    ? 'ELECTION DAY · DECIDE TODAY'
    : `${liveDays} ${liveDays === 1 ? 'DAY' : 'DAYS'} TO ELECTION · DECIDE`;
  const bannerHa = countdown.isElectionDay
    ? 'RANAR ZAƁE YAU · YI SHAWARA'
    : `KWANA ${liveDays} ZUWA ZAƁE · YI SHAWARA`;

  for (let i = 0; i < cardCount; i++) {
    const base = basePool[i % basePool.length];
    cards.push({
      id: `DECIDE-${track.slice(0, 3).toUpperCase()}-C${String(i + 1).padStart(3, '0')}`,
      cardNumber: i + 1,
      dayNumber: liveDays,
      scheduleIndex: i,
      isToday: i === 0,
      postDateIso: postDate.toISOString().slice(0, 10),
      postDateLabelEn,
      postDateLabelHa,
      electionTrack: track,
      electionDateEn: schedule.displayDateEn,
      electionDateHa: schedule.displayDateHa,
      decideBannerEn: bannerEn,
      decideBannerHa: bannerHa,
      baseCard: base,
      siteUrl: SITE_DISPLAY_URL,
    });
  }

  return cards;
}

export interface LiveDecideStamp {
  /** Live calendar days left (WAT) from the current election timer at render/download time. */
  dayNumber: number;
  isElectionDay: boolean;
  isPastElection: boolean;
  postDateLabelEn: string;
  postDateLabelHa: string;
  /** e.g. "29 Nov 2026, 01:48 WAT" — exact moment the poster was generated. */
  generatedAtLabel: string;
  /** Exact live timer string matching Overview & Daily Decide timers, e.g. "69d 22h 11m 05s". */
  timerReadout: string;
  decideBannerEn: string;
  decideBannerHa: string;
  cardPositionLabel: string;
}

/**
 * Re-computes EVERY election countdown and date field from the live election timer (`nowMs`)
 * at the exact instant a Daily Decide poster is previewed, downloaded, or shared — so any
 * downloaded image stays 100% synced with the live on-screen timer and never uses static data.
 */
export function resolveLiveDecideStamp(card: DailyDecideCard, nowMs = Date.now()): LiveDecideStamp {
  const live = getInecCountdown(card.electionTrack, nowMs);
  const targetWatDay = getWatDayIndex(new Date(INEC_2027_ELECTIONS[card.electionTrack].isoDateWat).getTime());
  const nowWatDay = getWatDayIndex(nowMs);
  const isPastElection = nowWatDay > targetWatDay;
  const dayNumber = live.totalDaysLeft;

  const postDate = new Date(nowMs);
  const postDateLabelEn = postDate.toLocaleDateString('en-NG', {
    timeZone: 'Africa/Lagos',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const postDateLabelHa = postDate.toLocaleDateString('en-NG', {
    timeZone: 'Africa/Lagos',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const generatedAtLabel = `${postDate.toLocaleString('en-NG', {
    timeZone: 'Africa/Lagos',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })} WAT`;

  const timerReadout = live.isElectionDay
    ? 'ELECTION DAY · POLLS 8:30 AM WAT'
    : isPastElection
      ? 'POLLS CONCLUDED'
      : `${dayNumber}d ${pad2(live.rollover.hours)}h ${pad2(live.rollover.minutes)}m ${pad2(live.rollover.seconds)}s (WAT)`;

  const decideBannerEn = live.isElectionDay
    ? 'ELECTION DAY · DECIDE TODAY'
    : `${dayNumber} ${dayNumber === 1 ? 'DAY' : 'DAYS'} TO ELECTION · DECIDE`;
  const decideBannerHa = live.isElectionDay
    ? 'RANAR ZAƁE YAU · YI SHAWARA'
    : `KWANA ${dayNumber} ZUWA ZAƁE · YI SHAWARA`;

  const cardTotal = Math.max(1, dayNumber);
  const cardPositionLabel = `#${String(card.cardNumber).padStart(2, '0')}/${String(cardTotal).padStart(2, '0')}`;

  return {
    dayNumber,
    isElectionDay: live.isElectionDay,
    isPastElection,
    postDateLabelEn,
    postDateLabelHa,
    generatedAtLabel,
    timerReadout,
    decideBannerEn,
    decideBannerHa,
    cardPositionLabel,
  };
}
