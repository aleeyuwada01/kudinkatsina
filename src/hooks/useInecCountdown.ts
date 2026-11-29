import { useEffect, useMemo, useState } from 'react';
import { getInecCountdown, type ElectionTrack, type LiveCountdown } from '../data/dailyDecideCards';

export interface LiveInecTimer extends LiveCountdown {
  nowMs: number;
  /** Time left until the next midnight in Nigeria (WAT) — when the day count drops by one. */
  rollover: { hours: number; minutes: number; seconds: number };
}

const WAT_OFFSET_MS = 3_600_000;
const DAY_MS = 86_400_000;

/**
 * Live, self-updating INEC election countdown.
 * - `totalDaysLeft` is the calendar-day count (WAT) used by every Daily Decide card.
 * - `rollover` ticks down to the next WAT midnight, when the count becomes N-1 automatically.
 * Re-syncs instantly when the tab becomes visible again (e.g. phone unlocked next morning).
 */
export function useInecCountdown(track: ElectionTrack, tickMs = 1000): LiveInecTimer {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const sync = () => setNowMs(Date.now());
    const id = window.setInterval(sync, tickMs);
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('focus', sync);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('focus', sync);
    };
  }, [tickMs]);

  return useMemo(() => {
    const base = getInecCountdown(track, nowMs);
    const msIntoWatDay = (nowMs + WAT_OFFSET_MS) % DAY_MS;
    const leftSec = Math.max(0, Math.floor((DAY_MS - msIntoWatDay) / 1000));
    return {
      ...base,
      nowMs,
      rollover: {
        hours: Math.floor(leftSec / 3600),
        minutes: Math.floor((leftSec % 3600) / 60),
        seconds: leftSec % 60,
      },
    };
  }, [track, nowMs]);
}
