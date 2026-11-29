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

interface GeoResult {
  country: string;
  region: string;
  city: string;
  lat: number | null;
  lng: number | null;
}

// Warm-instance in-memory IP geo cache (zero latency on repeat events from same visitor)
const geoCache = new Map<string, GeoResult>();

function getHeader(req: ApiRequest, name: string): string {
  const val = req.headers[name] ?? req.headers[name.toLowerCase()];
  if (Array.isArray(val)) return val[0] || '';
  return val || '';
}

function detectDevice(ua: string): 'mobile' | 'tablet' | 'desktop' {
  if (/ipad|tablet|playbook|silk/i.test(ua)) return 'tablet';
  if (/mobi|android|iphone|ipod|opera mini|iemobile/i.test(ua)) return 'mobile';
  return 'desktop';
}

function detectBrowser(ua: string): string {
  if (/edg\//i.test(ua)) return 'Edge';
  if (/opr\/|opera/i.test(ua)) return 'Opera';
  if (/samsungbrowser/i.test(ua)) return 'Samsung';
  if (/chrome|crios/i.test(ua)) return 'Chrome';
  if (/firefox|fxios/i.test(ua)) return 'Firefox';
  if (/safari/i.test(ua)) return 'Safari';
  return 'Other';
}

function safeDecode(val: string): string {
  try {
    return decodeURIComponent(val).trim();
  } catch {
    return val.trim();
  }
}

function isPrivateIp(ip: string): boolean {
  if (!ip || ip === 'unknown' || ip === '::1' || ip === '127.0.0.1') return true;
  if (ip.startsWith('10.') || ip.startsWith('192.168.') || ip.startsWith('::ffff:127.')) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) return true;
  return false;
}

async function resolveGeo(req: ApiRequest, ip: string, tzHint: string): Promise<GeoResult> {
  // 1. Primary: Vercel Edge & Cloudflare native geolocation headers (0ms)
  const hdrCountry = (getHeader(req, 'x-vercel-ip-country') || getHeader(req, 'cf-ipcountry') || '').trim();
  const hdrRegion = safeDecode(getHeader(req, 'x-vercel-ip-country-region') || getHeader(req, 'cf-region') || '');
  const hdrCity = safeDecode(getHeader(req, 'x-vercel-ip-city') || getHeader(req, 'cf-ipcity') || '');
  const hdrLat = parseFloat(getHeader(req, 'x-vercel-ip-latitude') || getHeader(req, 'cf-iplatitude'));
  const hdrLng = parseFloat(getHeader(req, 'x-vercel-ip-longitude') || getHeader(req, 'cf-iplongitude'));

  if (hdrCountry && hdrCity) {
    return {
      country: hdrCountry,
      region: hdrRegion,
      city: hdrCity,
      lat: Number.isFinite(hdrLat) ? hdrLat : null,
      lng: Number.isFinite(hdrLng) ? hdrLng : null,
    };
  }

  // 2. Fallback: Fast cached GeoJS lookup for public IPs missing city/coords
  if (!isPrivateIp(ip)) {
    const cached = geoCache.get(ip);
    if (cached) return cached;

    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 1400);
      const r = await fetch(`https://get.geojs.io/v1/ip/geo/${encodeURIComponent(ip)}.json`, {
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (r.ok) {
        const g = (await r.json()) as Record<string, string>;
        const lat = parseFloat(g.latitude || '');
        const lng = parseFloat(g.longitude || '');
        const resolved: GeoResult = {
          country: (g.country_code || hdrCountry || 'Unknown').trim(),
          region: (g.region || hdrRegion || '').trim(),
          city: (g.city || hdrCity || 'Unknown').trim(),
          lat: Number.isFinite(lat) ? lat : Number.isFinite(hdrLat) ? hdrLat : null,
          lng: Number.isFinite(lng) ? lng : Number.isFinite(hdrLng) ? hdrLng : null,
        };
        if (geoCache.size > 500) geoCache.clear();
        geoCache.set(ip, resolved);
        return resolved;
      }
    } catch {
      // Ignore geo fallback timeout
    }
  }

  // 3. Graceful fallback using any available header or timezone clue
  const fallbackCity = hdrCity || (tzHint.includes('/') ? tzHint.split('/').pop()?.replace(/_/g, ' ') || 'Unknown' : 'Unknown');
  return {
    country: hdrCountry || (tzHint === 'Africa/Lagos' ? 'NG' : 'Unknown'),
    region: hdrRegion || '',
    city: fallbackCity,
    lat: Number.isFinite(hdrLat) ? hdrLat : null,
    lng: Number.isFinite(hdrLng) ? hdrLng : null,
  };
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const supabaseUrl = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!supabaseUrl || !serviceKey) {
    res.status(200).json({ ok: true, stored: false, reason: 'supabase_unconfigured' });
    return;
  }

  let body: Record<string, unknown> = {};
  try {
    if (typeof req.body === 'string') {
      body = JSON.parse(req.body || '{}');
    } else if (req.body && typeof (req.body as { toString?: unknown }).toString === 'function' && !('session_id' in (req.body as object)) && !('event_type' in (req.body as object))) {
      const asStr = String(req.body);
      body = asStr.startsWith('{') ? JSON.parse(asStr) : ((req.body as Record<string, unknown>) || {});
    } else {
      body = (req.body as Record<string, unknown>) || {};
    }
  } catch {
    res.status(400).json({ error: 'Invalid JSON payload' });
    return;
  }

  const ua = getHeader(req, 'user-agent');
  const forwarded = getHeader(req, 'x-forwarded-for').split(',')[0]?.trim() || getHeader(req, 'x-real-ip') || 'unknown';
  const ipHash = crypto
    .createHash('sha256')
    .update(`${forwarded}:kudinkatsina-salt-2026`)
    .digest('hex')
    .slice(0, 16);

  const geo = await resolveGeo(req, forwarded, String(body.timezone || ''));

  const row = {
    session_id: String(body.session_id || 'anon').slice(0, 64),
    event_type: String(body.event_type || 'page_view').slice(0, 40),
    page_path: String(body.page_path || '/').slice(0, 160),
    tab_id: String(body.tab_id || 'simple').slice(0, 40),
    action_detail: String(body.action_detail || '').slice(0, 160),
    country: geo.country.slice(0, 32),
    region: geo.region.slice(0, 64),
    city: geo.city.slice(0, 64),
    latitude: geo.lat,
    longitude: geo.lng,
    device_type: detectDevice(ua),
    browser: detectBrowser(ua),
    referrer: String(body.referrer || '').slice(0, 200),
    viewport: String(body.viewport || '').slice(0, 32),
    ip_hash: ipHash,
  };

  try {
    const resp = await fetch(`${supabaseUrl}/rest/v1/kudinkatsina_visitor_events`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(row),
    });

    if (!resp.ok) {
      res.status(200).json({ ok: false, status: resp.status });
      return;
    }

    res.status(200).json({ ok: true, stored: true, geo: { city: row.city, region: row.region, country: row.country } });
  } catch {
    res.status(200).json({ ok: false, stored: false });
  }
}
