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

export interface LiveCountdown {
  totalDaysLeft: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isElectionDayOrPast: boolean;
}

/**
 * Computes exact live countdown to the official INEC election date in Nigeria WAT (UTC+1).
 */
export function getInecCountdown(track: ElectionTrack, nowMs = Date.now()): LiveCountdown {
  const targetMs = new Date(INEC_2027_ELECTIONS[track].isoDateWat).getTime();
  const diffMs = targetMs - nowMs;

  if (diffMs <= 0) {
    return { totalDaysLeft: 1, days: 0, hours: 0, minutes: 0, seconds: 0, isElectionDayOrPast: true };
  }

  // Exact calendar days remaining in Nigeria WAT (UTC+1)
  const watOffsetMs = 3600 * 1000;
  const nowWatDay = Math.floor((nowMs + watOffsetMs) / 86_400_000);
  const targetWatDay = Math.floor((targetMs + watOffsetMs) / 86_400_000);
  const calendarDays = Math.max(1, targetWatDay - nowWatDay);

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
    isElectionDayOrPast: false,
  };
}

export interface DailyDecideCard {
  id: string;
  dayNumber: number; // Counts down: e.g. 69 -> 68 -> ... -> 1
  scheduleIndex: number; // 0 = Today's post, 1 = Tomorrow's post...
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
 * Dynamically generates EXACTLY `totalDaysLeft` unique Daily Election Decide Cards
 * synced to INEC's official 2027 Election Timetable — one verified card per day from Today to Election Eve!
 * Leaves the original 111 Share Cards section completely untouched.
 */
export function buildDailyDecideCards(track: ElectionTrack, nowMs = Date.now()): DailyDecideCard[] {
  const schedule = INEC_2027_ELECTIONS[track];
  const countdown = getInecCountdown(track, nowMs);
  const cardCount = countdown.totalDaysLeft;

  const basePool = buildCivicShareCards();
  const cards: DailyDecideCard[] = [];

  for (let i = 0; i < cardCount; i++) {
    const daysLeftOnThatDate = Math.max(1, cardCount - i);
    const postDate = new Date(nowMs + i * 86_400_000);
    const base = basePool[i % basePool.length];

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

    cards.push({
      id: `DECIDE-${track.slice(0, 3).toUpperCase()}-D${String(daysLeftOnThatDate).padStart(3, '0')}`,
      dayNumber: daysLeftOnThatDate,
      scheduleIndex: i,
      isToday: i === 0,
      postDateIso: postDate.toISOString().slice(0, 10),
      postDateLabelEn,
      postDateLabelHa,
      electionTrack: track,
      electionDateEn: schedule.displayDateEn,
      electionDateHa: schedule.displayDateHa,
      decideBannerEn: `${daysLeftOnThatDate} ${daysLeftOnThatDate === 1 ? 'DAY' : 'DAYS'} TO ELECTION · DECIDE`,
      decideBannerHa: `KWANA ${daysLeftOnThatDate} ZUWA ZAƁE · YI SHAWARA`,
      baseCard: base,
      siteUrl: SITE_DISPLAY_URL,
    });
  }

  return cards;
}

export interface LiveDecideStamp {
  /** Live calendar days left (WAT) for THIS card, recomputed at the instant of render/download. */
  dayNumber: number;
  postDateLabelEn: string;
  postDateLabelHa: string;
  /** e.g. "29 Nov 2026, 00:56 WAT" — the exact moment the poster was generated. */
  generatedAtLabel: string;
  /** Exact clock time from this card's post moment until polls open, e.g. "69d 07h 33m". */
  pollsOpenIn: string;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

/**
 * Re-computes every date-sensitive field at the moment a poster is rendered/downloaded/shared,
 * so a card downloaded tomorrow (or after leaving the tab open overnight) never shows a stale
 * day count or date. Card N in the deck = live days left - its schedule offset.
 */
export function resolveLiveDecideStamp(card: DailyDecideCard, nowMs = Date.now()): LiveDecideStamp {
  const live = getInecCountdown(card.electionTrack, nowMs);
  const dayNumber = Math.max(1, live.totalDaysLeft - card.scheduleIndex);
  const postMs = nowMs + card.scheduleIndex * 86_400_000;
  const postDate = new Date(postMs);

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

  const generatedAtLabel = `${new Date(nowMs).toLocaleString('en-NG', {
    timeZone: 'Africa/Lagos',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })} WAT`;

  const targetMs = new Date(INEC_2027_ELECTIONS[card.electionTrack].isoDateWat).getTime();
  const remainSec = Math.max(0, Math.floor((targetMs - postMs) / 1000));
  const pollsOpenIn =
    remainSec <= 0
      ? 'TODAY'
      : `${Math.floor(remainSec / 86400)}d ${pad2(Math.floor((remainSec % 86400) / 3600))}h ${pad2(Math.floor((remainSec % 3600) / 60))}m`;

  return { dayNumber, postDateLabelEn, postDateLabelHa, generatedAtLabel, pollsOpenIn };
}
