import crypto from 'node:crypto';

declare const process: { env: Record<string, string | undefined> };

interface ApiRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  setHeader: (name: string, value: string) => void;
  json: (payload: unknown) => void;
  end: () => void;
}

interface VisitorRow {
  id: string;
  created_at: string;
  session_id: string;
  event_type: string;
  page_path: string;
  tab_id: string | null;
  action_detail: string | null;
  country: string | null;
  region: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  device_type: string | null;
  browser: string | null;
  referrer: string | null;
  viewport: string | null;
  ip_hash: string | null;
}

function getHeader(req: ApiRequest, name: string): string {
  const val = req.headers[name] ?? req.headers[name.toLowerCase()];
  if (Array.isArray(val)) return val[0] || '';
  return val || '';
}

function constantTimeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

const TAB_LABELS: Record<string, string> = {
  simple: 'Overview',
  learn: 'Learn A–Z (3D)',
  decide: 'Daily Decide',
  cards: 'Share Cards (111)',
  lgas: '34-LGA Map',
  chat: 'Ask AI (HA/EN)',
  live: 'Live Radar',
  overview: 'Money Flow',
  fiscal: 'Budgets & FAAC',
  travels: 'Travels & Overheads',
  security: 'Security Audit',
  projects: 'Projects (?)',
  benchmarks: 'Cost Simulator',
  transparency: 'TSA & Sources',
};

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Use POST /api/analytics-admin' });
    return;
  }

  let body: Record<string, unknown> = {};
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : ((req.body as Record<string, unknown>) || {});
  } catch {
    res.status(400).json({ error: 'Invalid JSON request body.' });
    return;
  }

  const expectedSecret = (process.env.ADMIN_DASHBOARD_SECRET || '').trim();
  const providedSecret = (getHeader(req, 'x-admin-key') || String(body.secret || '')).trim();

  if (!expectedSecret || !providedSecret || !constantTimeEquals(providedSecret, expectedSecret)) {
    res.status(401).json({ error: 'Unauthorized: invalid Eagle Eye access key.' });
    return;
  }

  const supabaseUrl = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!supabaseUrl || !serviceKey) {
    res.status(500).json({ error: 'Supabase credentials not configured on server.' });
    return;
  }

  const range = String(body.range || '7d');
  const nowMs = Date.now();
  let sinceIso = '';
  if (range === '24h') sinceIso = new Date(nowMs - 24 * 3600 * 1000).toISOString();
  else if (range === '7d') sinceIso = new Date(nowMs - 7 * 24 * 3600 * 1000).toISOString();
  else if (range === '30d') sinceIso = new Date(nowMs - 30 * 24 * 3600 * 1000).toISOString();

  const params = new URLSearchParams({
    select: '*',
    order: 'created_at.desc',
    limit: '2500',
  });
  if (sinceIso) {
    params.append('created_at', `gte.${sinceIso}`);
  }

  try {
    const resp = await fetch(`${supabaseUrl}/rest/v1/kudinkatsina_visitor_events?${params.toString()}`, {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
    });
    if (!resp.ok) {
      res.status(502).json({ error: `Supabase query failed (${resp.status})` });
      return;
    }

    const rows = (await resp.json()) as VisitorRow[];

    const fiveMinAgo = nowMs - 5 * 60 * 1000;
    const liveSessions = new Set<string>();
    const allSessions = new Set<string>();
    const uniqueIps = new Set<string>();

    const tabCounts: Record<string, number> = {};
    const eventTypeCounts: Record<string, number> = {};
    const locationMap: Record<
      string,
      { country: string; region: string; city: string; count: number; lat: number | null; lng: number | null }
    > = {};
    const deviceCounts: Record<string, number> = { mobile: 0, tablet: 0, desktop: 0 };
    const browserCounts: Record<string, number> = {};
    const timelineBuckets: Record<string, number> = {};
    const topLgaCounts: Record<string, number> = {};

    for (const r of rows) {
      const ts = new Date(r.created_at).getTime();
      if (r.session_id) {
        allSessions.add(r.session_id);
        if (ts >= fiveMinAgo) liveSessions.add(r.session_id);
      }
      if (r.ip_hash) uniqueIps.add(r.ip_hash);

      const tabKey = r.tab_id || 'simple';
      tabCounts[tabKey] = (tabCounts[tabKey] || 0) + 1;

      eventTypeCounts[r.event_type] = (eventTypeCounts[r.event_type] || 0) + 1;

      const country = r.country || 'Unknown';
      const city = r.city || 'Unknown';
      const region = r.region || '';
      const locKey = `${country}|${city}`;
      if (!locationMap[locKey]) {
        locationMap[locKey] = { country, region, city, count: 0, lat: r.latitude, lng: r.longitude };
      }
      locationMap[locKey].count += 1;

      const dev = (r.device_type || 'desktop').toLowerCase();
      deviceCounts[dev] = (deviceCounts[dev] || 0) + 1;

      const br = r.browser || 'Other';
      browserCounts[br] = (browserCounts[br] || 0) + 1;

      // Timeline bucket (hourly for 24h, daily for 7d/30d/all)
      const d = new Date(r.created_at);
      const bucket =
        range === '24h'
          ? `${String(d.getUTCHours()).padStart(2, '0')}:00`
          : `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
      timelineBuckets[bucket] = (timelineBuckets[bucket] || 0) + 1;

      if (r.event_type === 'lga_check' && r.action_detail) {
        topLgaCounts[r.action_detail] = (topLgaCounts[r.action_detail] || 0) + 1;
      }
    }

    const topPages = Object.entries(tabCounts)
      .map(([tabId, count]) => ({ tabId, label: TAB_LABELS[tabId] || tabId, count }))
      .sort((a, b) => b.count - a.count);

    const topLocations = Object.values(locationMap)
      .sort((a, b) => b.count - a.count)
      .slice(0, 20);

    const topActions = Object.entries(eventTypeCounts)
      .map(([eventType, count]) => ({ eventType, count }))
      .sort((a, b) => b.count - a.count);

    const topLgas = Object.entries(topLgaCounts)
      .map(([lga, count]) => ({ lga, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const timeline = Object.entries(timelineBuckets)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([bucket, count]) => ({ bucket, count }));

    res.status(200).json({
      ok: true,
      generatedAt: new Date().toISOString(),
      range,
      summary: {
        liveActiveNow: liveSessions.size,
        totalEvents: rows.length,
        uniqueSessions: allSessions.size,
        uniqueVisitors: uniqueIps.size || allSessions.size,
        topPage: topPages[0]?.label || 'Overview',
        topCity: topLocations[0] ? `${topLocations[0].city}, ${topLocations[0].country}` : 'None yet',
      },
      topPages,
      topLocations,
      topActions,
      topLgas,
      deviceBreakdown: Object.entries(deviceCounts).map(([device, count]) => ({ device, count })),
      browserBreakdown: Object.entries(browserCounts)
        .map(([browser, count]) => ({ browser, count }))
        .sort((a, b) => b.count - a.count),
      timeline,
      recentEvents: rows.slice(0, 60),
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Analytics query failed' });
  }
}
