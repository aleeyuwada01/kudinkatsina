/**
 * Lightweight, privacy-respecting client visitor & action tracker.
 * Fires non-blocking events to /api/track (backed by EagleEye Supabase).
 */

import { getCachedPreciseGeo } from './geoPrecision';

const SESSION_STORAGE_KEY = 'kudinkatsina-visitor-sid';

let cachedDeviceHint = '';
let deviceHintRequested = false;

function initDeviceHint(): void {
  if (deviceHintRequested || typeof navigator === 'undefined') return;
  deviceHintRequested = true;
  const uaData = (
    navigator as unknown as {
      userAgentData?: {
        platform?: string;
        getHighEntropyValues?: (hints: string[]) => Promise<{ model?: string; platform?: string }>;
      };
    }
  ).userAgentData;

  if (uaData?.getHighEntropyValues) {
    uaData
      .getHighEntropyValues(['model', 'platform'])
      .then((v) => {
        const model = (v.model || '').trim();
        const plat = (v.platform || uaData.platform || '').trim();
        cachedDeviceHint = model ? `${model}${plat ? ` (${plat})` : ''}` : plat;
      })
      .catch(() => undefined);
  }
}

function getSessionId(): string {
  try {
    let sid = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!sid) {
      sid =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `kt-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem(SESSION_STORAGE_KEY, sid);
    }
    return sid;
  } catch {
    return `kt-${Date.now()}`;
  }
}

export type TrackEventType =
  | 'page_view'
  | 'tab_switch'
  | 'lga_check'
  | 'ai_chat'
  | 'card_download'
  | 'card_share'
  | 'cartoon_generate'
  | 'daily_poster_download'
  | 'daily_poster_share'
  | 'foi_draft'
  | 'data_download'
  | 'feynman_play'
  | 'feynman_quiz'
  | 'feynman_complete'
  | 'project_inspect';

export function trackEvent(
  eventType: TrackEventType,
  tabId: string,
  actionDetail?: string
): void {
  if (typeof window === 'undefined') return;
  // Never track the hidden Eagle Eye admin dashboard itself
  if (
    window.location.pathname.startsWith('/eagle-eye') ||
    window.location.search.includes('admin=eagle-eye')
  ) {
    return;
  }

  let tz = '';
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    tz = '';
  }

  initDeviceHint();

  const preciseGeo = getCachedPreciseGeo();

  const payload = {
    session_id: getSessionId(),
    event_type: eventType,
    page_path: window.location.pathname + window.location.search,
    tab_id: tabId,
    action_detail: (actionDetail || '').slice(0, 160),
    referrer: (document.referrer || '').slice(0, 200),
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    timezone: tz.slice(0, 64),
    device_hint: cachedDeviceHint.slice(0, 64),
    precise_geo: preciseGeo
      ? {
          city: preciseGeo.city,
          region: preciseGeo.region,
          country: preciseGeo.country,
          lat: preciseGeo.lat,
          lng: preciseGeo.lng,
        }
      : undefined,
  };

  try {
    const body = JSON.stringify(payload);
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      const queued = navigator.sendBeacon('/api/track', blob);
      if (queued) return;
    }
    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Non-blocking telemetry: silently ignore transport issues
  }
}
