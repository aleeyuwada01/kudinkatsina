/**
 * Lightweight, privacy-respecting client visitor & action tracker.
 * Fires non-blocking events to /api/track (backed by EagleEye Supabase).
 */

const SESSION_STORAGE_KEY = 'kudinkatsina-visitor-sid';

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
  | 'foi_draft'
  | 'feynman_quiz'
  | 'project_inspect';

export function trackEvent(
  eventType: TrackEventType,
  tabId: string,
  actionDetail?: string
): void {
  if (typeof window === 'undefined') return;
  // Never track the hidden admin dashboard itself
  if (window.location.pathname.startsWith('/eagle-eye')) return;

  const payload = {
    session_id: getSessionId(),
    event_type: eventType,
    page_path: window.location.pathname + window.location.search,
    tab_id: tabId,
    action_detail: (actionDetail || '').slice(0, 160),
    referrer: (document.referrer || '').slice(0, 200),
    viewport: `${window.innerWidth}x${window.innerHeight}`,
  };

  try {
    const body = JSON.stringify(payload);
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: 'application/json' });
      navigator.sendBeacon('/api/track', blob);
      return;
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
