import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

declare const process: { env: Record<string, string | undefined>; cwd: () => string };

type CartoonTopic = 'random' | 'lgas' | 'water' | 'receipts' | 'roads' | 'security' | 'ballot';

interface CartoonScenario {
  id: string;
  topic: Exclude<CartoonTopic, 'random'>;
  titleEn: string;
  titleHa: string;
  statBadge: string;
  sourceIds: string[];
  scenePrompt: string;
  bubble1En: string;
  bubble2En: string;
  bubble1Ha: string;
  bubble2Ha: string;
  refIds: [number, number];
}

const CARTOON_SCENARIOS: CartoonScenario[] = [
  {
    id: 'kt-lga-zero-online',
    topic: 'lgas',
    titleEn: '0 Out of 34 LGAs Online',
    titleHa: '0 Cikin LGAs 34 a Yanar Gizo',
    statBadge: '₦555.66B Net · 0/34 BPRs',
    sourceIds: ['SRC-20', 'SRC-21'],
    scenePrompt:
      'Two everyday Katsina citizens in traditional Hausa kaftan and embroidered hula caps standing outside a dusty Local Government Secretariat noticeboard in Katsina that is completely blank except a huge sign reading "₦555.7B NET FAAC RECEIVED — SPENDING BPRs: 0/34 ONLINE", while an acacia tree shades the sandy ground.',
    bubble1En: 'ABUJA SENT ₦555.7 BILLION NET TO OUR 34 LGAs SINCE JUNE 2023!',
    bubble2En: 'AND NOT EVEN ONE COUNCIL POSTED ITS SPENDING REPORT ONLINE?',
    bubble1Ha: 'ABUJA TA TURA ₦555.7 BILIYAN NET GA LGAs 34 TUN YUNI 2023!',
    bubble2Ha: 'AMMA BABU KO ƊAYA DA YA WALLAFA RAHOTON KASHE KUƊI A YANAR GIZO?',
    refIds: [1, 5],
  },
  {
    id: 'kt-catering-vs-water',
    topic: 'water',
    titleEn: '₦6.66B Catering vs ₦1.52B Rural Water (33m)',
    titleHa: '₦6.66B Abinci vs ₦1.52B Ruwan Karkara (33m)',
    statBadge: '4.4× Catering > Rural Water',
    sourceIds: ['SRC-24', 'SRC-27', 'SRC-03'],
    scenePrompt:
      'Split Northern Nigerian village scene inspired by classic editorial satire: on the left, a dry rusting rural hand-pump borehole labeled "RUWASSA RURAL WATER (33 MOS): ₦1.52B" with empty plastic jerrycans waiting; on the right, a giant overflowing silver banquet pot labeled "CATERING & MEALS (33 MOS): ₦6.66 BILLION" steaming under a warm Sahel sky.',
    bubble1En: 'RUWASSA RURAL WATER CAPITAL GOT ₦1.52 BILLION IN 33 MONTHS...',
    bubble2En: 'WHILE OFFICIAL FOOD & REFRESHMENTS COST ₦6.66 BILLION (4.4× HIGHER)!',
    bubble1Ha: 'HUKUMAR RUWAN KARKARA TA SAMU ₦1.52B NE A WATANNI 33...',
    bubble2Ha: 'AMMA ABINCI DA LIƘAFA YA CI ₦6.66 BILIYAN (NINKI 4.4)!',
    refIds: [4, 5],
  },
  {
    id: 'kt-unitemized-cloud',
    topic: 'receipts',
    titleEn: '₦143.97B Cash Carryover Variance (?)',
    titleHa: 'Bambancin Rufe Asusu na ₦143.97B (?)',
    statBadge: '₦143.97B Closing→Opening Gap',
    sourceIds: ['SRC-24', 'SRC-27', 'SRC-03'],
    scenePrompt:
      'Two curious Katsina citizens holding magnifying glasses in front of two official ledger books labeled "FY24–25 CLOSING CASH BALANCES" and "NEXT-YEAR OPENING BALANCES" with a giant question-mark cloud between them reading "₦143.97B CARRYOVER VARIANCE (?)" under a soft blue sky with Gobarau Minaret silhouette in the background.',
    bubble1En: 'FY24 CLOSED WITH ₦123.85B, BUT FY25 OPENED WITH ₦39.11B!',
    bubble2En: 'PLUS ₦59.22B NEXT YEAR — CITIZENS NEED AUDITED CASHFLOW NOTES FOR THE ₦143.97B GAP!',
    bubble1Ha: 'FY24 TA RUFE DA ₦123.85B, AMMA FY25 TA BUƊE DA ₦39.11B KAƊAI!',
    bubble2Ha: 'HAR DA ₦59.22B SHEKARA TA GABA — A FITAR DA BAYANIN BAMBANCIN ₦143.97B!',
    refIds: [1, 4],
  },
  {
    id: 'kt-road-cost-gap',
    topic: 'roads',
    titleEn: '₦0.53B/km vs ₦2.43B/km Road Gap',
    titleHa: 'Bambancin Farashin Titi (₦0.53B vs ₦2.43B/km)',
    statBadge: '₦12.56B Cost Flags · Publish BOQ',
    sourceIds: ['SRC-12', 'SRC-16', 'SRC-28'],
    scenePrompt:
      'Two Katsina motorists in Hausa caps standing beside two side-by-side 1-kilometer road signs on a Sahel highway: the left sign reads "1 KM ROAD = ₦0.53B" and the right road sign reads "1 KM DUALIZATION = ₦2.17B–₦2.43B", with a small sign asking "WHERE IS THE BOQ?".',
    bubble1En: 'SAME KATSINA SOIL — WHY IS ONE ROAD ₦0.53B/KM AND ANOTHER ₦2.43B/KM?',
    bubble2En: 'OUR MARKET AUDIT FLAGS ₦12.56B IN COST GAPS — PUBLISH THE BOQs!',
    bubble1Ha: 'ƘASA ƊAYA — ME YA SA WANI TITI ₦0.53B/KM WANI ₦2.43B/KM?',
    bubble2Ha: 'BINCIKENMU YA GANO BAMBANCIN ₦12.56B — A WALLAFA TAKARDAR BOQ!',
    refIds: [1, 2],
  },
  {
    id: 'kt-thirteen-zero-lgas',
    topic: 'lgas',
    titleEn: '13 LGAs Waiting for Named Projects',
    titleHa: 'Ƙananan Hukumomi 13 Marasa Sunan Aiki',
    statBadge: '13/34 LGAs · 0 Itemized in BPR',
    sourceIds: ['SRC-03', 'SRC-25'],
    scenePrompt:
      'A cheerful but puzzled Hausa farmer in a woven hat and a young student holding a checklist titled "STATE BPR PROJECT LIST" standing beside a wooden signpost pointing to "MALUMFASHI · MANI · KANKIA · BAKORI · BAURE · ZANGO · INGAWA (13 LGAs)", with an empty clipboard reading "0 NAMED PROJECTS".',
    bubble1En: 'WE CHECKED THE STATE REPORT FOR OUR 13 LOCAL GOVERNMENTS...',
    bubble2En: 'OVER ₦14B EACH IN FAAC — YET NOT ONE PROJECT NAMED IN THE BPR!',
    bubble1Ha: 'MUN DUBA RAHOTON JIHA GA ƘANANAN HUKUMOMI 13...',
    bubble2Ha: 'KOWANNE YA SAMU FIYE DA ₦14B — AMMA BABU SUNAN AIKI KO ƊAYA!',
    refIds: [3, 6],
  },
  {
    id: 'kt-debt-vs-igr',
    topic: 'receipts',
    titleEn: '55.3% of Local Taxes Going to Debt',
    titleHa: '55.3% na Harajin IGR na Biyan Bashi',
    statBadge: '₦24.24B Debt = 55.3% of IGR',
    sourceIds: ['SRC-04', 'SRC-08'],
    scenePrompt:
      'A Katsina market trader in traditional Northern attire pouring coins into a bucket labeled "KATSINA LOCAL TAXES (IGR: ₦43.82B)", while a giant pipe on the side immediately siphons more than half out into a box labeled "DEBT SERVICING: ₦24.24B (55.3%)".',
    bubble1En: 'KATSINA TRADERS WORKED HARD TO TRIPLE LOCAL TAXES (IGR)!',
    bubble2En: 'YET OVER HALF (55.3%) WENT STRAIGHT INTO DEBT SERVICING IN 9M 2026!',
    bubble1Ha: 'YAN KASUWAR KATSINA SUN NINKA HARAJIN IGR SAU UKU!',
    bubble2Ha: 'AMMA FIYE DA RABI (55.3%) YA TAFI BIYAN BASHI A WATANNI 9 NA 2026!',
    refIds: [4, 5],
  },
  {
    id: 'kt-budgit-rank',
    topic: 'receipts',
    titleEn: 'BudgIT 16/16 BPR vs 5/11 Contracts',
    titleHa: 'BudgIT 16/16 BPR vs 5/11 Kwangiloli',
    statBadge: 'BudgIT 30th/36 · 5/11 OCDS',
    sourceIds: ['SRC-02'],
    scenePrompt:
      'A Katsina teacher in a crisp kaftan and glasses holding a school report card titled "BUDGIT TRANSPARENCY REPORT: 30TH OF 36" showing two big grades: "SUMMARY PDF: 16/16 (A+)" and "OPEN CONTRACTS (OCDS): 5/11 (F)", speaking to a curious student.',
    bubble1En: 'WE SCORED 16/16 FOR POSTING SUMMARY REPORTS ON TIME!',
    bubble2En: 'TRUE — BUT ONLY 5/11 ON WHO WON THE CONTRACTS! PUBLISH OCDS!',
    bubble1Ha: 'MUN CI 16/16 WAJEN WALLAFA RAHOTON GAMA-GARI!',
    bubble2Ha: 'GASKIYA NE — AMMA 5/11 KAƊAI A BAYYANA KWANGILOLI!',
    refIds: [1, 5],
  },
  {
    id: 'kt-security-frontline',
    topic: 'security',
    titleEn: '₦36.87B Security vs 8 Frontline LGAs',
    titleHa: '₦36.87B Tsaro da LGAs 8 na Gaba',
    statBadge: '₦36.87B Security · 8 Frontline LGAs',
    sourceIds: ['SRC-09', 'SRC-10'],
    scenePrompt:
      'Two concerned Katsina elders in traditional Hausa caps standing under a savannah tree looking at a signboard reading "₦36.87B SECURITY SPEND: 10 APCs · 65–70 HILUX · 2,000+ WATCH CORPS" while pointing peacefully toward a distant village horizon labeled "8 FRONTLINE LGAs NEED LASTING PEACE".',
    bubble1En: '₦36.87 BILLION WAS SPENT ON WATCH CORPS, TRUCKS & APCs...',
    bubble2En: 'OUR FARMERS IN THE 8 FRONTLINE LGAs JUST WANT SAFE FARMS & REAL RESULTS!',
    bubble1Ha: 'AN KASHE ₦36.87 BILIYAN KAN JAMI’AN TSARO DA MOTOCI...',
    bubble2Ha: 'MANOMANMU A LGAs 8 NA GABA ZAMAN LAFIYA A GONA SUKE BUƘATA!',
    refIds: [2, 3],
  },
  {
    id: 'kt-zobe-water',
    topic: 'water',
    titleEn: '₦31.8B Zobe Water — When Does the Tap Flow?',
    titleHa: '₦31.8B Aikin Ruwan Zobe',
    statBadge: '₦31.8B Zobe Phase 1B',
    sourceIds: ['SRC-13', 'SRC-03'],
    scenePrompt:
      'Two Katsina residents holding clean buckets next to a giant water pipe labeled "ZOBE WATER PROJECT: ₦31.8B" stretching across Katsina’s red savannah earth with Gobarau Minaret in the far distance, waiting for clean water to flow.',
    bubble1En: '₦31.8 BILLION WAS DISCLOSED FOR THE ZOBE WATER PIPELINE!',
    bubble2En: 'LET’S TRACK EVERY KILOMETER UNTIL CLEAN WATER FLOWS IN EVERY HOME!',
    bubble1Ha: 'AN BAYYANA ₦31.8 BILIYAN DON BABBAN AIKIN RUWAN ZOBE!',
    bubble2Ha: 'MU BIBIYI KOWANE KILOMITA HAR SAI RUWA MAI TSAFTA YA ISA KOWANE GIDA!',
    refIds: [4, 6],
  },
  {
    id: 'kt-ballot-2027',
    topic: 'ballot',
    titleEn: 'Bring Verified Facts to Feb 6, 2027',
    titleHa: 'Zo da Sahihan Bayanai Ranar 6 Fabrairu 2027',
    statBadge: 'INEC Ballot · Feb 6, 2027',
    sourceIds: ['SRC-01', 'SRC-02'],
    scenePrompt:
      'Three Katsina citizens (an elder in embroidered cap, a young woman in hijab, and a youth holding a smartphone showing "₦1.25T VERIFIED STATE EXP · ₦2.09T INFLOWS") standing peacefully beside a polling table under a big shade tree labeled "KATSINA POLLING UNIT · FEB 6, 2027", inspired by classic Nigerian civic election cartoons.',
    bubble1En: 'IN 2027 WE ARE NOT VOTING ON RUMOURS — WE CHECKED OUR LGA’S NUMBERS!',
    bubble2En: 'PEACEFUL FACTS + FOI RECEIPTS = STRONG KATSINA DEMOCRACY!',
    bubble1Ha: 'A 2027 BA ZA MU YI ZAƁE DA JITA-JITA BA — MUN DUBA KUƊIN LGA ƊINMU!',
    bubble2Ha: 'SAHIHAN BAYANAI + DOKAR FOI = ƘARFIN DIMOKURAƊIYYAR KATSINA!',
    refIds: [1, 6],
  },
];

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

function sanitizeDeviceId(raw: string, fallback: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return cleaned || fallback;
}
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
    const deviceId = sanitizeDeviceId(urlObj.searchParams.get('device_id') || '', ipHash);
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

  const deviceId = sanitizeDeviceId(String(body.device_id || ''), ipHash);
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
  let allModelsQuotaExhausted = true;
  let quotaErrorDetail = '';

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
          signal: AbortSignal.timeout(28000),
        }
      );

      if (resp.status === 429) {
        quotaErrorDetail = `429 on ${model}`;
        lastError = 'Google free image generation quota exhausted for today. Automatically refills tomorrow!';
        continue;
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
          quotaErrorDetail = msg;
          lastError = 'Google free image generation quota exhausted for today. Automatically refills tomorrow!';
          continue;
        }
        allModelsQuotaExhausted = false;
        lastError = msg;
        continue;
      }

      allModelsQuotaExhausted = false;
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
      allModelsQuotaExhausted = false;
      lastError = err instanceof Error ? err.message : 'Network error calling Gemini.';
    }
  }

  if (allModelsQuotaExhausted && quotaErrorDetail) {
    const day = utcDayKey();
    exhaustedUtcDay = day;
    await logCartoonEvent('cartoon_quota_exhausted', deviceId, ipHash, quotaErrorDetail, req);
    res.status(429).json({
      ok: false,
      quotaExhausted: true,
      remainingToday: 0,
      resetsAt,
      error: 'Google free image generation quota exhausted for today. Automatically refills tomorrow!',
    });
    return;
  }

  res.status(502).json({
    ok: false,
    error: lastError,
    remainingToday: Math.max(0, MAX_PER_DEVICE_PER_DAY - state.usedToday),
    resetsAt,
  });
}
