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
  precision: 'gps' | 'ip_specific' | 'isp_gateway' | 'fallback';
}

// Known Nigerian mobile carrier CGNAT hubs (MTN/Airtel/Glo/9mobile route Katsina SIMs here)
const NG_CARRIER_HUBS = new Set([
  'lagos',
  'ikeja',
  'victoria island',
  'lekki',
  'abuja',
  'garki',
  'wuse',
  'unknown',
  '',
]);

// Warm-instance in-memory IP geo cache (0ms latency on repeat events from same visitor)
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

function detectDeviceKind(ua: string, hint: string): string {
  const combined = `${hint} ${ua}`;
  if (/iphone/i.test(combined)) return 'iPhone';
  if (/ipad/i.test(combined)) return 'iPad';
  if (/tecno/i.test(combined)) return 'Tecno Android';
  if (/infinix/i.test(combined)) return 'Infinix Android';
  if (/\bitel\b/i.test(combined)) return 'itel Android';
  if (/samsung|sm-[a-z0-9]+/i.test(combined)) return 'Samsung Galaxy';
  if (/redmi|xiaomi|poco|mi\s?\d/i.test(combined)) return 'Xiaomi / Redmi';
  if (/oppo|cph\d{4}/i.test(combined)) return 'OPPO Android';
  if (/vivo/i.test(combined)) return 'Vivo Android';
  if (/pixel\s?\d/i.test(combined)) return 'Google Pixel';
  if (/huawei|honor/i.test(combined)) return 'Huawei / Honor';
  if (/nokia/i.test(combined)) return 'Nokia Android';
  if (/motorola|moto\s/i.test(combined)) return 'Motorola';
  if (/android/i.test(combined)) return 'Android Phone';
  if (/macintosh|mac os x|macos/i.test(combined)) return 'Mac / macOS';
  if (/windows/i.test(combined)) return 'Windows PC';
  if (/cros/i.test(combined)) return 'Chromebook';
  if (/linux/i.test(combined)) return 'Linux PC';
  return 'Unknown Device';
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

async function fetchJsonWithTimeout(url: string, timeoutMs = 1300): Promise<Record<string, unknown> | null> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    const resp = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!resp.ok) return null;
    return (await resp.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function resolveGeo(
  req: ApiRequest,
  ip: string,
  tzHint: string,
  preciseGeoBody: unknown
): Promise<GeoResult> {
  // 1. GOLD STANDARD: Client GPS coordinates (exact to ~15m, bypasses MTN/Airtel Lagos/Abuja NAT!)
  if (preciseGeoBody && typeof preciseGeoBody === 'object') {
    const pg = preciseGeoBody as Record<string, unknown>;
    const lat = Number(pg.lat);
    const lng = Number(pg.lng);
    if (
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      lat >= -90 &&
      lat <= 90 &&
      lng >= -180 &&
      lng <= 180
    ) {
      const rawRegion = String(pg.region || 'Katsina State').trim();
      const region = rawRegion.includes('(GPS)') ? rawRegion : `${rawRegion} (GPS)`;
      return {
        country: String(pg.country || 'NG').trim() || 'NG',
        region,
        city: String(pg.city || 'GPS Pin').trim() || 'GPS Pin',
        lat,
        lng,
        precision: 'gps',
      };
    }
  }

  // 2. Edge Headers (Vercel / Cloudflare)
  const hdrCountry = (getHeader(req, 'x-vercel-ip-country') || getHeader(req, 'cf-ipcountry') || '').trim();
  const hdrRegion = safeDecode(getHeader(req, 'x-vercel-ip-country-region') || getHeader(req, 'cf-region') || '');
  const hdrCity = safeDecode(getHeader(req, 'x-vercel-ip-city') || getHeader(req, 'cf-ipcity') || '');
  const hdrLat = parseFloat(getHeader(req, 'x-vercel-ip-latitude') || getHeader(req, 'cf-iplatitude'));
  const hdrLng = parseFloat(getHeader(req, 'x-vercel-ip-longitude') || getHeader(req, 'cf-iplongitude'));

  const isNgHub =
    (!hdrCountry || hdrCountry.toUpperCase() === 'NG') &&
    NG_CARRIER_HUBS.has(hdrCity.toLowerCase());

  // If Edge already gave a specific non-carrier-hub city, return immediately (0ms)
  if (hdrCountry && hdrCity && !isNgHub) {
    return {
      country: hdrCountry,
      region: hdrRegion,
      city: hdrCity,
      lat: Number.isFinite(hdrLat) ? hdrLat : null,
      lng: Number.isFinite(hdrLng) ? hdrLng : null,
      precision: 'ip_specific',
    };
  }

  // 3. Multi-Provider IP Consensus for Nigerian carrier-hub IPs or missing cities
  if (!isPrivateIp(ip)) {
    const cached = geoCache.get(ip);
    if (cached) return cached;

    const [ipwho, geojs] = await Promise.all([
      fetchJsonWithTimeout(`https://ipwho.is/${encodeURIComponent(ip)}`),
      fetchJsonWithTimeout(`https://get.geojs.io/v1/ip/geo/${encodeURIComponent(ip)}.json`),
    ]);

    const candidates: GeoResult[] = [];
    if (ipwho && ipwho.success !== false) {
      const cCity = String(ipwho.city || '').trim();
      const cCountry = String(ipwho.country_code || hdrCountry || '').trim();
      const cRegion = String(ipwho.region || '').trim();
      const cLat = Number(ipwho.latitude);
      const cLng = Number(ipwho.longitude);
      if (cCity) {
        candidates.push({
          country: cCountry || 'NG',
          region: cRegion,
          city: cCity,
          lat: Number.isFinite(cLat) ? cLat : null,
          lng: Number.isFinite(cLng) ? cLng : null,
          precision: NG_CARRIER_HUBS.has(cCity.toLowerCase()) ? 'isp_gateway' : 'ip_specific',
        });
      }
    }
    if (geojs) {
      const cCity = String(geojs.city || '').trim();
      const cCountry = String(geojs.country_code || hdrCountry || '').trim();
      const cRegion = String(geojs.region || '').trim();
      const cLat = parseFloat(String(geojs.latitude || ''));
      const cLng = parseFloat(String(geojs.longitude || ''));
      if (cCity) {
        candidates.push({
          country: cCountry || 'NG',
          region: cRegion,
          city: cCity,
          lat: Number.isFinite(cLat) ? cLat : null,
          lng: Number.isFinite(cLng) ? cLng : null,
          precision: NG_CARRIER_HUBS.has(cCity.toLowerCase()) ? 'isp_gateway' : 'ip_specific',
        });
      }
    }

    // Prefer any specific non-carrier-hub city (e.g. Katsina / Kano / Kaduna over Lagos/Abuja)
    const specific = candidates.find((c) => c.precision === 'ip_specific');
    const chosen = specific || candidates[0];
    if (chosen) {
      const finalGeo: GeoResult =
        chosen.precision === 'isp_gateway'
          ? {
              ...chosen,
              region: chosen.region ? `${chosen.region} (ISP Gateway)` : 'ISP Gateway',
            }
          : chosen;
      if (geoCache.size > 500) geoCache.clear();
      geoCache.set(ip, finalGeo);
      return finalGeo;
    }
  }

  // 4. Fallback to edge header (explicitly tagged if NG carrier hub) or timezone clue
  if (hdrCountry && hdrCity) {
    return {
      country: hdrCountry,
      region: isNgHub ? `${hdrRegion || hdrCity} (ISP Gateway)` : hdrRegion,
      city: hdrCity,
      lat: Number.isFinite(hdrLat) ? hdrLat : null,
      lng: Number.isFinite(hdrLng) ? hdrLng : null,
      precision: isNgHub ? 'isp_gateway' : 'ip_specific',
    };
  }

  const fallbackCity = tzHint.includes('/') ? tzHint.split('/').pop()?.replace(/_/g, ' ') || 'Unknown' : 'Unknown';
  return {
    country: hdrCountry || (tzHint === 'Africa/Lagos' ? 'NG' : 'Unknown'),
    region: tzHint === 'Africa/Lagos' ? 'ISP Gateway' : hdrRegion,
    city: fallbackCity,
    lat: Number.isFinite(hdrLat) ? hdrLat : null,
    lng: Number.isFinite(hdrLng) ? hdrLng : null,
    precision: 'fallback',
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
    } else if (
      req.body &&
      typeof (req.body as { toString?: unknown }).toString === 'function' &&
      !('session_id' in (req.body as object)) &&
      !('event_type' in (req.body as object))
    ) {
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

  const geo = await resolveGeo(req, forwarded, String(body.timezone || ''), body.precise_geo);
  const browserName = detectBrowser(ua);
  const deviceKind = detectDeviceKind(ua, String(body.device_hint || ''));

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
    browser: `${deviceKind} | ${browserName}`.slice(0, 64),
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

    res.status(200).json({
      ok: true,
      stored: true,
      geo: { city: row.city, region: row.region, country: row.country, precision: geo.precision },
    });
  } catch {
    res.status(200).json({ ok: false, stored: false });
  }
}
