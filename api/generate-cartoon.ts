import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { CARTOON_SCENARIOS, type CartoonScenario, type CartoonTopic } from '../src/data/cartoonScenarios';

declare const process: { env: Record<string, string | undefined>; cwd: () => string };

interface ApiRequest {
  method?: string;
  url?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  setHeader: (name: string, value: string) => void;
  json: (payload: unknown) => void;
  end: () => void;
}

const MAX_PER_DEVICE_PER_DAY = 2;
const IMAGE_MODELS = ['gemini-2.5-flash-image', 'gemini-2.0-flash-exp-image-generation'];

// Warm-instance in-memory daily state (backed by Supabase for cross-instance persistence)
let exhaustedUtcDay = '';
const localDeviceCounts = new Map<string, number>();

function utcDayKey(now = new Date()): string {
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(now.getUTCDate()).padStart(2, '0')}`;
}

function nextUtcMidnightIso(now = new Date()): string {
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0));
  return next.toISOString();
}

function todayUtcStartIso(now = new Date()): string {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0)).toISOString();
}

function getHeader(req: ApiRequest, name: string): string {
  const val = req.headers[name] ?? req.headers[name.toLowerCase()];
  if (Array.isArray(val)) return val[0] || '';
  return val || '';
}

function getClientIpHash(req: ApiRequest): string {
  const forwarded = getHeader(req, 'x-forwarded-for').split(',')[0]?.trim() || getHeader(req, 'x-real-ip') || 'unknown';
  return crypto.createHash('sha256').update(`${forwarded}:kudinkatsina-salt-2026`).digest('hex').slice(0, 16);
}

function getSupabaseCreds() {
  const url = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  return url && key ? { url, key } : null;
}

async function querySupabaseDailyState(deviceId: string, ipHash: string): Promise<{
  usedToday: number;
  quotaExhausted: boolean;
}> {
  const day = utcDayKey();
  const memKey = `${day}:${deviceId}`;
  const memUsed = localDeviceCounts.get(memKey) || 0;
  let quotaExhausted = exhaustedUtcDay === day;

  const sb = getSupabaseCreds();
  if (!sb) {
    return { usedToday: memUsed, quotaExhausted };
  }

  const sinceIso = todayUtcStartIso();
  try {
    // Check both global quota exhaustion marker and per-device/IP cartoon_generate count for today
    const [quotaResp, devResp] = await Promise.all([
      fetch(
        `${sb.url}/rest/v1/kudinkatsina_visitor_events?select=id&event_type=eq.cartoon_quota_exhausted&created_at=gte.${encodeURIComponent(sinceIso)}&limit=1`,
        { headers: { apikey: sb.key, Authorization: `Bearer ${sb.key}` } }
      ),
      fetch(
        `${sb.url}/rest/v1/kudinkatsina_visitor_events?select=id,session_id,ip_hash&event_type=eq.cartoon_generate&created_at=gte.${encodeURIComponent(sinceIso)}&or=(session_id.eq.${encodeURIComponent(deviceId)},ip_hash.eq.${encodeURIComponent(ipHash)})&limit=10`,
        { headers: { apikey: sb.key, Authorization: `Bearer ${sb.key}` } }
      ),
    ]);

    if (quotaResp.ok) {
      const qRows = (await quotaResp.json()) as unknown[];
      if (qRows.length > 0) {
        quotaExhausted = true;
        exhaustedUtcDay = day;
      }
    }

    let dbUsed = 0;
    if (devResp.ok) {
      const dRows = (await devResp.json()) as unknown[];
      dbUsed = dRows.length;
    }

    return { usedToday: Math.max(memUsed, dbUsed), quotaExhausted };
  } catch {
    return { usedToday: memUsed, quotaExhausted };
  }
}

async function logCartoonEvent(
  eventType: 'cartoon_generate' | 'cartoon_quota_exhausted',
  deviceId: string,
  ipHash: string,
  detail: string,
  req: ApiRequest
): Promise<void> {
  const sb = getSupabaseCreds();
  if (!sb) return;
  try {
    await fetch(`${sb.url}/rest/v1/kudinkatsina_visitor_events`, {
      method: 'POST',
      headers: {
        apikey: sb.key,
        Authorization: `Bearer ${sb.key}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        session_id: deviceId.slice(0, 64),
        event_type: eventType,
        page_path: '/cartoons',
        tab_id: 'cartoons',
        action_detail: detail.slice(0, 160),
        country: (getHeader(req, 'x-vercel-ip-country') || 'NG').slice(0, 32),
        region: (getHeader(req, 'x-vercel-ip-country-region') || '').slice(0, 64),
        city: (getHeader(req, 'x-vercel-ip-city') || 'Unknown').slice(0, 64),
        device_type: /mobi|android|iphone/i.test(getHeader(req, 'user-agent')) ? 'mobile' : 'desktop',
        browser: 'Cartoon Studio',
        ip_hash: ipHash,
      }),
    });
  } catch {
    // Non-blocking
  }
}

function loadReferenceImagesBase64(refIds: [number, number]): { mimeType: string; data: string }[] {
  const out: { mimeType: string; data: string }[] = [];
  const candidateDirs = [
    path.join(process.cwd(), 'api', '_cartoon_refs'),
    path.resolve('api/_cartoon_refs'),
  ];

  for (const id of refIds) {
    for (const dir of candidateDirs) {
      const fullPath = path.join(dir, `ref_${id}.jpg`);
      if (fs.existsSync(fullPath)) {
        try {
          const b64 = fs.readFileSync(fullPath).toString('base64');
          out.push({ mimeType: 'image/jpeg', data: b64 });
          break;
        } catch {
          // continue
        }
      }
    }
  }
  return out;
}

function pickScenario(topic: CartoonTopic, excludeId?: string): CartoonScenario {
  const pool =
    topic === 'random'
      ? CARTOON_SCENARIOS
      : CARTOON_SCENARIOS.filter((s) => s.topic === topic);
  const filtered = pool.length > 1 && excludeId ? pool.filter((s) => s.id !== excludeId) : pool;
  const list = filtered.length > 0 ? filtered : CARTOON_SCENARIOS;
  return list[Math.floor(Math.random() * list.length)];
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  const headerKey = getHeader(req, 'x-gemini-api-key');
  const apiKey = (headerKey || process.env.GEMINI_API_KEY || '').trim();
  const ipHash = getClientIpHash(req);
  const resetsAt = nextUtcMidnightIso();

  // GET: check daily quota & remaining generations for this device
  if (req.method === 'GET') {
    const urlObj = new URL(req.url || '/api/generate-cartoon', 'https://kudinkatsina.vercel.app');
    const deviceId = (urlObj.searchParams.get('device_id') || ipHash).slice(0, 64);
    const state = await querySupabaseDailyState(deviceId, ipHash);
    res.status(200).json({
      ok: true,
      geminiConfigured: Boolean(apiKey),
      quotaExhausted: state.quotaExhausted,
      usedToday: state.usedToday,
      remainingToday: Math.max(0, MAX_PER_DEVICE_PER_DAY - state.usedToday),
      maxPerDay: MAX_PER_DEVICE_PER_DAY,
      resetsAt,
    });
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  let body: Record<string, unknown> = {};
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : ((req.body as Record<string, unknown>) || {});
  } catch {
    res.status(400).json({ error: 'Invalid JSON request body.' });
    return;
  }

  const deviceId = String(body.device_id || ipHash).trim().slice(0, 64) || ipHash;
  const lang = body.lang === 'ha' ? 'ha' : 'en';
  const topic = (String(body.topic || 'random') as CartoonTopic);
  const excludeId = body.exclude_id ? String(body.exclude_id) : undefined;

  if (!apiKey) {
    res.status(503).json({
      ok: false,
      geminiConfigured: false,
      error: 'Gemini Image Generator API key is not configured on the server yet.',
      resetsAt,
    });
    return;
  }

  // Enforce global daily free-tier circuit-breaker + 2/day per-device limit
  const state = await querySupabaseDailyState(deviceId, ipHash);
  if (state.quotaExhausted) {
    res.status(429).json({
      ok: false,
      quotaExhausted: true,
      remainingToday: 0,
      resetsAt,
      error: 'Daily free Gemini image generation quota reached. Cartoon generator will automatically refill tomorrow.',
    });
    return;
  }

  if (state.usedToday >= MAX_PER_DEVICE_PER_DAY) {
    res.status(429).json({
      ok: false,
      deviceLimitReached: true,
      usedToday: state.usedToday,
      remainingToday: 0,
      maxPerDay: MAX_PER_DEVICE_PER_DAY,
      resetsAt,
      error: `Daily limit reached: ${MAX_PER_DEVICE_PER_DAY} cartoons per device per day. Come back tomorrow for 2 more!`,
    });
    return;
  }

  const scenario = pickScenario(topic, excludeId);
  const refs = loadReferenceImagesBase64(scenario.refIds);
  const b1 = lang === 'ha' ? scenario.bubble1Ha : scenario.bubble1En;
  const b2 = lang === 'ha' ? scenario.bubble2Ha : scenario.bubble2En;

  const prompt = [
    'Create a single-panel Northern Nigerian editorial caricature newspaper cartoon in the EXACT hand-inked illustration style, color palette, expressive facial proportions, and hand-drawn rectangular white speech bubble style of the attached reference cartoons.',
    '',
    `SCENE TO ILLUSTRATE (Katsina State, Northern Nigeria): ${scenario.scenePrompt}`,
    '',
    'SPEECH BUBBLES (must be crisp, hand-lettered uppercase black ink inside white hand-drawn slightly wavy rectangular speech bubbles with black ink borders and thin squiggly pointer tails, placed cleanly at the top):',
    `- Left speech bubble: "${b1}"`,
    `- Right speech bubble: "${b2}"`,
    '',
    'STRICT STYLE & BRANDING RULES:',
    '- Match the attached reference drawings: bold black ink outlines, expressive humorous caricatures in Northern Nigerian Hausa attire (kaftans, embroidered hula caps, headscarves), warm soft gradient sky, light sandy/savannah ground.',
    '- Do NOT copy or draw any "Daily Trust" or "Bulama" logo or signature anywhere on the image.',
    '- Leave the bottom-right corner uncluttered so our platform signature can be stamped cleanly.',
    '- Make the cartoon witty, civic-minded, peaceful, non-defamatory, and instantly understandable to everyday Katsina citizens.',
  ].join('\n');

  const parts: unknown[] = [
    ...refs.map((r) => ({ inlineData: r })),
    { text: prompt },
  ];

  let lastError = 'Gemini image generation failed.';
  for (const model of IMAGE_MODELS) {
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts }],
            generationConfig: {
              responseModalities: ['IMAGE', 'TEXT'],
            },
          }),
        }
      );

      if (resp.status === 429) {
        const day = utcDayKey();
        exhaustedUtcDay = day;
        await logCartoonEvent('cartoon_quota_exhausted', deviceId, ipHash, `429 on ${model}`, req);
        res.status(429).json({
          ok: false,
          quotaExhausted: true,
          remainingToday: 0,
          resetsAt,
          error: 'Google free image generation quota exhausted for today. Automatically refills tomorrow!',
        });
        return;
      }

      const json = (await resp.json().catch(() => null)) as {
        error?: { message?: string; status?: string };
        candidates?: Array<{
          content?: {
            parts?: Array<{
              inlineData?: { mimeType?: string; data?: string };
              text?: string;
            }>;
          };
        }>;
      } | null;

      if (!resp.ok) {
        const msg = json?.error?.message || `HTTP ${resp.status}`;
        if (/quota|resource_exhausted|rate limit/i.test(msg)) {
          const day = utcDayKey();
          exhaustedUtcDay = day;
          await logCartoonEvent('cartoon_quota_exhausted', deviceId, ipHash, msg, req);
          res.status(429).json({
            ok: false,
            quotaExhausted: true,
            remainingToday: 0,
            resetsAt,
            error: 'Google free image generation quota exhausted for today. Automatically refills tomorrow!',
          });
          return;
        }
        lastError = msg;
        continue;
      }

      const imgPart = json?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
      if (imgPart?.inlineData?.data) {
        const mime = imgPart.inlineData.mimeType || 'image/png';
        const day = utcDayKey();
        const memKey = `${day}:${deviceId}`;
        const nextUsed = state.usedToday + 1;
        localDeviceCounts.set(memKey, nextUsed);

        await logCartoonEvent(
          'cartoon_generate',
          deviceId,
          ipHash,
          `${scenario.id} (${lang}) · ${scenario.statBadge}`,
          req
        );

        res.status(200).json({
          ok: true,
          model,
          imageDataUrl: `data:${mime};base64,${imgPart.inlineData.data}`,
          scenario: {
            id: scenario.id,
            titleEn: scenario.titleEn,
            titleHa: scenario.titleHa,
            statBadge: scenario.statBadge,
            sourceIds: scenario.sourceIds,
            bubble1: b1,
            bubble2: b2,
          },
          usedToday: nextUsed,
          remainingToday: Math.max(0, MAX_PER_DEVICE_PER_DAY - nextUsed),
          maxPerDay: MAX_PER_DEVICE_PER_DAY,
          resetsAt,
        });
        return;
      }
      lastError = 'Model returned no image data.';
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Network error calling Gemini.';
    }
  }

  res.status(502).json({
    ok: false,
    error: lastError,
    remainingToday: Math.max(0, MAX_PER_DEVICE_PER_DAY - state.usedToday),
    resetsAt,
  });
}
