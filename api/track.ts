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
    return decodeURIComponent(val);
  } catch {
    return val;
  }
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
    body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : ((req.body as Record<string, unknown>) || {});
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

  const country = getHeader(req, 'x-vercel-ip-country') || 'NG';
  const region = safeDecode(getHeader(req, 'x-vercel-ip-country-region') || '');
  const city = safeDecode(getHeader(req, 'x-vercel-ip-city') || 'Unknown');
  const latRaw = parseFloat(getHeader(req, 'x-vercel-ip-latitude'));
  const lngRaw = parseFloat(getHeader(req, 'x-vercel-ip-longitude'));

  const row = {
    session_id: String(body.session_id || 'anon').slice(0, 64),
    event_type: String(body.event_type || 'page_view').slice(0, 40),
    page_path: String(body.page_path || '/').slice(0, 160),
    tab_id: String(body.tab_id || 'simple').slice(0, 40),
    action_detail: String(body.action_detail || '').slice(0, 160),
    country: country.slice(0, 32),
    region: region.slice(0, 64),
    city: city.slice(0, 64),
    latitude: Number.isFinite(latRaw) ? latRaw : null,
    longitude: Number.isFinite(lngRaw) ? lngRaw : null,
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

    res.status(200).json({ ok: true, stored: true });
  } catch {
    res.status(200).json({ ok: false, stored: false });
  }
}
