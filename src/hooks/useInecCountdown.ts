import { useEffect, useMemo, useState } from 'react';
import { getInecCountdown, type ElectionTrack, type LiveCountdown } from '../data/dailyDecideCards';

export interface LiveInecTimer extends LiveCountdown {
  nowMs: number;
}

/**
 * Live, self-updating INEC election countdown.
 * - `totalDaysLeft` is the calendar-day count (WAT) used by Overview, Daily Decide, and downloads.
 * - `rollover` ticks down to the next WAT midnight, when totalDaysLeft steps down automatically.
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

  return useMemo(() => ({ ...getInecCountdown(track, nowMs), nowMs }), [track, nowMs]);
}
