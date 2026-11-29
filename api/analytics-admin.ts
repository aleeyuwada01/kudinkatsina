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
  learn: 'Learn A–Z (3D Game)',
  cartoons: 'Civic Cartoons (AI)',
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
    limit: '3000',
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
    const countryCounts: Record<string, number> = {};
    const deviceCounts: Record<string, number> = { mobile: 0, tablet: 0, desktop: 0 };
    const deviceKindCounts: Record<string, number> = {};
    const browserCounts: Record<string, number> = {};
    const timelineBuckets: Record<string, { sortKey: string; label: string; count: number }> = {};
    const topLgaCounts: Record<string, number> = {};
    const topCardCounts: Record<string, number> = {};
    const topGameCounts: Record<string, number> = {};
    const topAiCounts: Record<string, number> = {};

    const engagement = {
      cardDownloads: 0,
      cardShares: 0,
      cartoonGenerations: 0,
      dailyPosters: 0,
      gamePlays: 0,
      quizzesSolved: 0,
      gameCompletions: 0,
      aiQuestions: 0,
      lgaChecks: 0,
      foiDrafts: 0,
      dataDownloads: 0,
      projectInspects: 0,
    };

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

      // Location & Country breakdown
      const country = r.country || 'Unknown';
      const city = r.city || 'Unknown';
      const region = r.region || '';
      countryCounts[country] = (countryCounts[country] || 0) + 1;

      const locKey = `${country}|${city}`;
      if (!locationMap[locKey]) {
        locationMap[locKey] = { country, region, city, count: 0, lat: r.latitude, lng: r.longitude };
      } else {
        if (locationMap[locKey].lat === null && r.latitude !== null) locationMap[locKey].lat = r.latitude;
        if (locationMap[locKey].lng === null && r.longitude !== null) locationMap[locKey].lng = r.longitude;
        if (!locationMap[locKey].region && region) locationMap[locKey].region = region;
      }
      locationMap[locKey].count += 1;

      const dev = (r.device_type || 'desktop').toLowerCase();
      deviceCounts[dev] = (deviceCounts[dev] || 0) + 1;

      const rawBr = (r.browser || 'Other').trim();
      let kindLabel = dev === 'mobile' ? 'Mobile Phone' : dev === 'tablet' ? 'Tablet' : 'Desktop PC';
      let brLabel = rawBr;
      if (rawBr.includes('|')) {
        const [kPart, bPart] = rawBr.split('|').map((s) => s.trim());
        if (kPart) kindLabel = kPart;
        if (bPart) brLabel = bPart;
      }
      deviceKindCounts[kindLabel] = (deviceKindCounts[kindLabel] || 0) + 1;
      browserCounts[brLabel] = (browserCounts[brLabel] || 0) + 1;

      // Chronologically accurate timeline bucket (fixes 24h midnight wraparound sorting bug!)
      const d = new Date(r.created_at);
      const ymd = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
      const hh = String(d.getUTCHours()).padStart(2, '0');
      const sortKey = range === '24h' ? `${ymd} ${hh}:00` : ymd;
      const label = range === '24h' ? `${hh}:00` : ymd;
      if (!timelineBuckets[sortKey]) {
        timelineBuckets[sortKey] = { sortKey, label, count: 0 };
      }
      timelineBuckets[sortKey].count += 1;

      // Feature Engagement Aggregations ("What People Enjoy Most")
      const detail = (r.action_detail || '').trim();
      switch (r.event_type) {
        case 'card_download':
          engagement.cardDownloads += 1;
          if (detail) topCardCounts[detail] = (topCardCounts[detail] || 0) + 1;
          break;
        case 'card_share':
          engagement.cardShares += 1;
          if (detail) topCardCounts[detail] = (topCardCounts[detail] || 0) + 1;
          break;
        case 'cartoon_generate':
          engagement.cartoonGenerations += 1;
          if (detail) topCardCounts[detail] = (topCardCounts[detail] || 0) + 1;
          break;
        case 'daily_poster_download':
        case 'daily_poster_share':
          engagement.dailyPosters += 1;
          if (detail) topCardCounts[detail] = (topCardCounts[detail] || 0) + 1;
          break;
        case 'feynman_play':
          engagement.gamePlays += 1;
          if (detail) topGameCounts[detail] = (topGameCounts[detail] || 0) + 1;
          break;
        case 'feynman_quiz':
          engagement.quizzesSolved += 1;
          if (detail) topGameCounts[detail] = (topGameCounts[detail] || 0) + 1;
          break;
        case 'feynman_complete':
          engagement.gameCompletions += 1;
          break;
        case 'ai_chat':
          engagement.aiQuestions += 1;
          if (detail) topAiCounts[detail] = (topAiCounts[detail] || 0) + 1;
          break;
        case 'lga_check':
          engagement.lgaChecks += 1;
          if (detail) topLgaCounts[detail] = (topLgaCounts[detail] || 0) + 1;
          break;
        case 'foi_draft':
          engagement.foiDrafts += 1;
          break;
        case 'data_download':
          engagement.dataDownloads += 1;
          break;
        case 'project_inspect':
          engagement.projectInspects += 1;
          break;
        default:
          break;
      }
    }

    const topPages = Object.entries(tabCounts)
      .map(([tabId, count]) => ({ tabId, label: TAB_LABELS[tabId] || tabId, count }))
      .sort((a, b) => b.count - a.count);

    const topLocations = Object.values(locationMap)
      .sort((a, b) => b.count - a.count)
      .slice(0, 100);

    const countryBreakdown = Object.entries(countryCounts)
      .map(([country, count]) => ({ country, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 20);

    const topActions = Object.entries(eventTypeCounts)
      .map(([eventType, count]) => ({ eventType, count }))
      .sort((a, b) => b.count - a.count);

    const topLgas = Object.entries(topLgaCounts)
      .map(([lga, count]) => ({ lga, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 34);

    const topCards = Object.entries(topCardCounts)
      .map(([item, count]) => ({ item, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 50);

    const topGameStations = Object.entries(topGameCounts)
      .map(([item, count]) => ({ item, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 40);

    const topAiQuestions = Object.entries(topAiCounts)
      .map(([item, count]) => ({ item, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 40);

    const deviceKinds = Object.entries(deviceKindCounts)
      .map(([kind, count]) => ({ kind, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 30);

    const timeline = Object.values(timelineBuckets)
      .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
      .map(({ label, count }) => ({ bucket: label, count }));

    const recentEvents = rows.slice(0, 400).map((r) => {
      const rawBr = (r.browser || 'Other').trim();
      const dev = (r.device_type || 'desktop').toLowerCase();
      let device_kind = dev === 'mobile' ? 'Mobile Phone' : dev === 'tablet' ? 'Tablet' : 'Desktop PC';
      let browser = rawBr;
      if (rawBr.includes('|')) {
        const [kPart, bPart] = rawBr.split('|').map((s) => s.trim());
        if (kPart) device_kind = kPart;
        if (bPart) browser = bPart;
      }
      return { ...r, device_kind, browser };
    });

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
      engagement,
      topPages,
      topLocations,
      countryBreakdown,
      topActions,
      topLgas,
      topCards,
      topGameStations,
      topAiQuestions,
      deviceKinds,
      deviceBreakdown: Object.entries(deviceCounts).map(([device, count]) => ({ device, count })),
      browserBreakdown: Object.entries(browserCounts)
        .map(([browser, count]) => ({ browser, count }))
        .sort((a, b) => b.count - a.count),
      timeline,
      recentEvents,
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Analytics query failed' });
  }
}
