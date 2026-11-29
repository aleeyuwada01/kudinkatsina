import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Local Dev Middleware mirroring Vercel's /api/chat Serverless Function
 * so Google Gemini AI chat (Hausa & English RAG) works locally on localhost:5173.
 */
function geminiChatDevApi(envApiKey: string, envModel: string): Plugin {
  const DEFAULT_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash'];

  return {
    name: 'kudinkatsina-gemini-chat-dev-api',
    configureServer(server) {
      server.middlewares.use('/api/chat', async (req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');

        const serverKey = (envApiKey || process.env.GEMINI_API_KEY || '').trim();
        const serverModel = (envModel || process.env.GEMINI_MODEL || DEFAULT_MODELS[0]).trim();

        if (req.method === 'GET') {
          res.end(JSON.stringify({ ok: true, geminiConfigured: Boolean(serverKey), model: serverModel }));
          return;
        }

        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: 'Use POST /api/chat' }));
          return;
        }

        let raw = '';
        for await (const chunk of req) {
          raw += chunk;
        }
        let body: {
          message?: string;
          language?: 'auto' | 'en' | 'ha';
          history?: Array<{ role: 'user' | 'assistant'; content: string }>;
          contextChunks?: Array<{
            id: string;
            category: string;
            titleEn: string;
            titleHa: string;
            contentEn: string;
            contentHa: string;
            sourceIds: string[];
          }>;
        } = {};
        try {
          body = JSON.parse(raw || '{}');
        } catch {
          res.statusCode = 400;
          res.end(JSON.stringify({ error: 'Invalid JSON body' }));
          return;
        }

        const headerKeyRaw = req.headers['x-gemini-api-key'];
        const headerKey = Array.isArray(headerKeyRaw) ? headerKeyRaw[0] : headerKeyRaw;
        const apiKey = (headerKey || serverKey || '').trim();

        if (!apiKey) {
          res.end(JSON.stringify({ mode: 'local_kb_fallback', reason: 'missing_api_key', geminiConfigured: false }));
          return;
        }

        const message = (body.message || '').trim();
        const language = body.language || 'auto';
        const chunks = Array.isArray(body.contextChunks) ? body.contextChunks : [];
        const history = Array.isArray(body.history) ? body.history : [];

        const langRule =
          language === 'ha'
            ? 'ALWAYS respond in clear, natural, respectful Northern Nigerian Hausa (kasafin kuɗi, ƙananan hukumomi, kuɗin FAAC, asusun bai ɗaya (TSA), tambayoyin bincike (?)).'
            : language === 'en'
              ? 'ALWAYS respond in clear, concise, accessible English.'
              : 'Match the language of the user: fluent Northern Nigerian Hausa if asked in Hausa, or clear English if asked in English.';

        const contextBlock = chunks
          .slice(0, 8)
          .map(
            (c, i) =>
              `[DOC ${i + 1} | ${c.id} | ${c.category} | Sources: ${c.sourceIds.join(', ')}]\nTitle: ${c.titleEn}\nFacts (EN): ${c.contentEn}\nFacts (HA): ${c.contentHa}`
          )
          .join('\n\n');

        const systemInstruction = [
          'You are KudinKatsina AI, a strictly non-partisan open-source public finance analyst for Katsina State & all 34 LGAs (May 2023 – Nov 2026).',
          `LANGUAGE: ${langRule}`,
          'STRICT RAG GROUNDING: Use ONLY facts and numbers from the VERIFIED KNOWLEDGE BASE below. Never invent numbers. Always cite source IDs like [SRC-03], [SRC-21]. Clearly mark missing disclosures as Open Verification Questions (?).',
          '--- VERIFIED KNOWLEDGE BASE ---',
          contextBlock,
          '--- END ---',
        ].join('\n');

        const modelsToTry = [serverModel, ...DEFAULT_MODELS.filter((m) => m !== serverModel)];
        let lastError = 'Gemini API request failed';

        for (const model of modelsToTry) {
          try {
            const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
            const contents = [
              ...history.slice(-6).map((m) => ({
                role: m.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: m.content.slice(0, 2000) }],
              })),
              { role: 'user', parts: [{ text: message }] },
            ];
            const r = await fetch(endpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: systemInstruction }] },
                contents,
                generationConfig: { temperature: 0.25, topP: 0.9, maxOutputTokens: 1200 },
              }),
              signal: AbortSignal.timeout(25000),
            });
            const data = (await r.json().catch(() => ({}))) as {
              candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
              error?: { message?: string };
            };
            if (!r.ok) throw new Error(data.error?.message || `Gemini HTTP ${r.status}`);
            const reply =
              data.candidates?.[0]?.content?.parts
                ?.map((p) => p.text || '')
                .join('')
                .trim() || '';
            if (!reply) throw new Error('Empty Gemini response');
            const sourceIds = Array.from(new Set(reply.match(/SRC-\d{2}/g) || []));
            res.end(JSON.stringify({ mode: 'gemini', model, reply, sourceIds, geminiConfigured: true }));
            return;
          } catch (err) {
            lastError = err instanceof Error ? err.message : String(err);
          }
        }

        res.end(
          JSON.stringify({
            mode: 'local_kb_fallback',
            reason: 'gemini_error',
            error: lastError,
            geminiConfigured: Boolean(serverKey),
          })
        );
      });
    },
  };
}

/**
 * Local Dev Middleware mirroring Vercel's /api/live-feed Serverless Function
 * so "Scan Public Feeds Now" performs real-time public OSINT RSS scraping on localhost.
 */
function liveOsintDevApi(): Plugin {
  const RSS_FEEDS = [
    {
      id: 'gnews-budget',
      name: 'Google News OSINT — Budgets & Contracts',
      url: `https://news.google.com/rss/search?q=${encodeURIComponent('"Katsina State" (budget OR billion OR contract OR "Executive Council" OR "Dikko Radda") when:180d')}&hl=en-NG&gl=NG&ceid=NG:en`,
      tier: 'Aggregated National Media',
    },
    {
      id: 'gnews-faac-lga',
      name: 'Google News OSINT — FAAC, IGR & 34 LGAs',
      url: `https://news.google.com/rss/search?q=${encodeURIComponent('"Katsina" (FAAC OR "local government" OR IGR OR "Budget Performance" OR debt OR TSA) when:180d')}&hl=en-NG&gl=NG&ceid=NG:en`,
      tier: 'Aggregated National Media',
    },
    {
      id: 'gnews-security',
      name: 'Google News OSINT — Security Spending & KSCWC',
      url: `https://news.google.com/rss/search?q=${encodeURIComponent('"Katsina" ("Community Watch" OR security OR banditry OR patrol OR Hilux OR APC) "Dikko Radda" when:180d')}&hl=en-NG&gl=NG&ceid=NG:en`,
      tier: 'Aggregated National Media',
    },
    {
      id: 'gnews-solacebase',
      name: 'SolaceBase — Katsina Fiscal Audits',
      url: `https://news.google.com/rss/search?q=${encodeURIComponent('site:solacebase.com Katsina (budget OR FAAC OR debt OR travel OR health OR water OR billion)')}&hl=en-NG&gl=NG&ceid=NG:en`,
      tier: 'Investigative Media',
    },
    {
      id: 'gnews-official',
      name: 'Official Katsina Portal & Press Briefings',
      url: `https://news.google.com/rss/search?q=${encodeURIComponent('(site:katsinastate.gov.ng OR "Katsina State Government") (approves OR awards OR budget OR billion OR million) when:180d')}&hl=en-NG&gl=NG&ceid=NG:en`,
      tier: 'Official / Press',
    },
  ];

  const PORTALS = [
    { id: 'portal-kt', name: 'Katsina State Official Portal', url: 'https://katsinastate.gov.ng', purpose: 'Approved Budgets, Quarterly BPRs & DSA-DMS' },
    { id: 'portal-budgit', name: 'BudgIT Fiscal Transparency', url: 'https://budgit.org', purpose: 'State of States & SFTL Rankings' },
    { id: 'portal-solace', name: 'SolaceBase Budget Audits', url: 'https://solacebase.com', purpose: 'Independent Northern BPR Line-Item Audits' },
    { id: 'portal-faac', name: 'OurNigeria / FAAC Tracker', url: 'https://ournigeria.ng', purpose: 'Monthly State & 34-LGA FAAC Disbursements' },
    { id: 'portal-nbs', name: 'National Bureau of Statistics', url: 'https://nigerianstat.gov.ng', purpose: 'Official Subnational IGR & FAAC Datasets' },
  ];

  const AMOUNT_RE = /(?:₦|N|NGN|\$|USD)\s?\d[\d,]*(?:\.\d+)?\s?(?:trillion|billion|million|trn|bn|b|m)?\b/gi;

  const decode = (s: string) =>
    s
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/\s+/g, ' ')
      .trim();

  const extractAmounts = (text: string) => {
    const out: string[] = [];
    for (const m of text.match(AMOUNT_RE) || []) {
      const clean = m.replace(/\s+/g, ' ').trim();
      if (/(trillion|billion|million|trn|bn|b|m|\d,\d{3})/i.test(clean) && !out.includes(clean)) out.push(clean);
    }
    return out.slice(0, 4);
  };

  const classify = (text: string) => {
    const low = text.toLowerCase();
    if (/travel|catering|foodstuff|lodge|overhead|refreshment|official vehicle|suv/.test(low)) return 'Travel & Overheads';
    if (/security|community watch|bandit|armoured|armored|hilux|motorcycle|vigilante|abduct|kidnap|terrorist|troops|army|police|military/.test(low)) return 'Security & Frontline';
    if (/local government|lga|lgas|\blgs\b|361 ward|cdp|community development|grassroots|direct allocation/.test(low)) return 'LGA & Grassroots';
    if (/faac|federation account|igr|internal revenue|debt|tsa|treasury single|budget|implementation report|appropriation|supplementary|fiscal/.test(low)) return 'FAAC, Budgets & Debt';
    if (/road|bypass|dualization|water|zobe|hospital|phc|school|tractor|fertilizer|solar|contract|approves|awards|releases|fund|programme|project/.test(low)) return 'Contracts & Projects';
    return 'Public Finance Watch';
  };

  return {
    name: 'kudinkatsina-live-osint-dev-api',
    configureServer(server) {
      server.middlewares.use('/api/live-feed', async (_req, res) => {
        const headers = { 'User-Agent': 'KudinKatsina-OSINT-Observatory/1.0' };
        const feedResults = await Promise.all(
          RSS_FEEDS.map(async (feed) => {
            const t0 = Date.now();
            try {
              const r = await fetch(feed.url, { headers, signal: AbortSignal.timeout(9000) });
              const xml = await r.text();
              const blocks = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];
              const items = [];
              for (const block of blocks.slice(0, 18)) {
                const rawTitle = decode((block.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '');
                const link = decode((block.match(/<link>([\s\S]*?)<\/link>/i) || [])[1] || '');
                const pubDate = decode((block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i) || [])[1] || '');
                const desc = decode((block.match(/<description>([\s\S]*?)<\/description>/i) || [])[1] || '');
                const publisher = decode((block.match(/<source[^>]*>([\s\S]*?)<\/source>/i) || [])[1] || feed.name);
                if (!rawTitle || !link) continue;
                const cleanTitle = rawTitle.includes(' - ') ? rawTitle.replace(/\s+-\s+[^-]+$/, '').trim() : rawTitle;
                const combined = `${cleanTitle} ${desc}`;
                const low = combined.toLowerCase();
                if (low.includes('katsina-ala') && !low.includes('katsina state') && !low.includes('radda')) continue;
                if (!/katsina|radda/i.test(combined)) continue;
                const parsed = pubDate ? new Date(pubDate) : new Date();
                const ts = Number.isNaN(parsed.getTime()) ? Math.floor(Date.now() / 1000) : Math.floor(parsed.getTime() / 1000);
                const amounts = extractAmounts(combined);
                items.push({
                  id: `LIVE-${cleanTitle.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20)}-${ts}`,
                  title: cleanTitle,
                  publisher,
                  tier: feed.tier,
                  category: classify(combined),
                  amounts,
                  has_amount: amounts.length > 0,
                  published_at: new Date(ts * 1000).toISOString(),
                  timestamp: ts,
                  url: link,
                  feed_source: feed.name,
                });
              }
              return { items, status: { id: feed.id, name: feed.name, ok: r.ok, count: items.length, latency_ms: Date.now() - t0, error: null } };
            } catch (err) {
              return { items: [], status: { id: feed.id, name: feed.name, ok: false, count: 0, latency_ms: Date.now() - t0, error: String(err).slice(0, 120) } };
            }
          })
        );

        const portals = await Promise.all(
          PORTALS.map(async (p) => {
            const t0 = Date.now();
            try {
              const r = await fetch(p.url, { method: 'HEAD', headers, signal: AbortSignal.timeout(6000) });
              return { ...p, http_code: r.status, status: r.status < 400 || r.status === 403 || r.status === 405 ? 'online' : 'degraded', latency_ms: Date.now() - t0, checked_at: new Date().toISOString() };
            } catch {
              return { ...p, http_code: null, status: 'unreachable', latency_ms: Date.now() - t0, checked_at: new Date().toISOString() };
            }
          })
        );

        const seen = new Set<string>();
        const deduped = [];
        for (const item of feedResults.flatMap((r) => r.items).sort((a, b) => b.timestamp - a.timestamp)) {
          const key = item.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 52);
          if (seen.has(key)) continue;
          seen.add(key);
          deduped.push(item);
        }

        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(
          JSON.stringify({
            scraped_at: new Date().toISOString(),
            scraper_mode: 'Live Local Dev Public OSINT Scraper (/api/live-feed)',
            total_items: deduped.length,
            items_with_amounts: deduped.filter((i) => i.has_amount).length,
            feed_statuses: feedResults.map((r) => r.status),
            portals,
            items: deduped.slice(0, 60),
          })
        );
      });
    },
  };
}

function eagleEyeDevApi(env: Record<string, string>): Plugin {
  return {
    name: 'kudinkatsina-eagle-eye-dev-api',
    configureServer(server) {
      for (const key of ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'ADMIN_DASHBOARD_SECRET', 'GEMINI_API_KEY']) {
        if (env[key] && !process.env[key]) process.env[key] = env[key];
      }
      const mount = (route: string, modPath: string) => {
        server.middlewares.use(route, async (req, res) => {
          let raw = '';
          for await (const chunk of req) raw += chunk;
          const mod = await import(modPath);
          const apiRes = {
            status(code: number) {
              res.statusCode = code;
              return apiRes;
            },
            setHeader(n: string, v: string) {
              res.setHeader(n, v);
            },
            json(payload: unknown) {
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(JSON.stringify(payload));
            },
            end() {
              res.end();
            },
          };
          await mod.default({ method: req.method, url: req.url, headers: req.headers, body: raw }, apiRes);
        });
      };
      mount('/api/track', './api/track.ts');
      mount('/api/analytics-admin', './api/analytics-admin.ts');
      mount('/api/generate-cartoon', './api/generate-cartoon.ts');
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [
      react(),
      tailwindcss(),
      liveOsintDevApi(),
      geminiChatDevApi(env.GEMINI_API_KEY || '', env.GEMINI_MODEL || ''),
      eagleEyeDevApi(env),
    ],
    optimizeDeps: {
      exclude: ['maplibre-gl'],
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        output: {
          manualChunks: {
            'vendor-react': ['react', 'react-dom'],
            'vendor-echarts': ['echarts'],
            'vendor-maplibre': ['maplibre-gl'],
            'vendor-three': ['three'],
            'vendor-icons': ['lucide-react'],
          },
        },
      },
    },
  };
});
