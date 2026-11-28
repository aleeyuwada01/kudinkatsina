/**
 * Vercel Serverless Function: /api/live-feed
 * Performs real-time, sanctioned public RSS scraping & transparency portal status checks
 * for Katsina State public finance, contracts, FAAC, security, and travel dispatches.
 */

interface LiveItem {
  id: string;
  title: string;
  publisher: string;
  tier: string;
  category: string;
  amounts: string[];
  has_amount: boolean;
  published_at: string;
  timestamp: number;
  url: string;
  feed_source: string;
}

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
    name: 'Google News OSINT — Security & KSCWC',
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

function decodeEntities(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractAmounts(text: string): string[] {
  const matches = text.match(AMOUNT_RE) || [];
  const out: string[] = [];
  for (const m of matches) {
    const clean = m.replace(/\s+/g, ' ').trim();
    if (/(trillion|billion|million|trn|bn|b|m|\d,\d{3})/i.test(clean) && !out.includes(clean)) {
      out.push(clean);
    }
  }
  return out.slice(0, 4);
}

function classify(text: string): string {
  const low = text.toLowerCase();
  if (/travel|catering|foodstuff|lodge|overhead|refreshment|official vehicle|suv/.test(low)) return 'Travel & Overheads';
  if (/security|community watch|bandit|armoured|armored|hilux|motorcycle|vigilante|abduct|kidnap|terrorist|troops|army|police|military/.test(low)) return 'Security & Frontline';
  if (/local government|lga|lgas|\blgs\b|361 ward|cdp|community development|grassroots|direct allocation/.test(low)) return 'LGA & Grassroots';
  if (/faac|federation account|igr|internal revenue|debt|tsa|treasury single|budget|implementation report|appropriation|supplementary|fiscal/.test(low)) return 'FAAC, Budgets & Debt';
  if (/road|bypass|dualization|water|zobe|hospital|phc|school|tractor|fertilizer|solar|contract|approves|awards|releases|fund|programme|project/.test(low)) return 'Contracts & Projects';
  return 'Public Finance Watch';
}

function parseRssXml(xml: string, feed: (typeof RSS_FEEDS)[number]): LiveItem[] {
  const items: LiveItem[] = [];
  const blocks = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];
  for (const block of blocks.slice(0, 18)) {
    const rawTitle = decodeEntities((block.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '');
    const link = decodeEntities((block.match(/<link>([\s\S]*?)<\/link>/i) || [])[1] || '');
    const pubDate = decodeEntities((block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i) || [])[1] || '');
    const desc = decodeEntities((block.match(/<description>([\s\S]*?)<\/description>/i) || [])[1] || '');
    const publisher = decodeEntities((block.match(/<source[^>]*>([\s\S]*?)<\/source>/i) || [])[1] || feed.name);

    if (!rawTitle || !link) continue;
    const cleanTitle = rawTitle.includes(' - ') ? rawTitle.replace(/\s+-\s+[^-]+$/, '').trim() : rawTitle;
    const combined = `${cleanTitle} ${desc}`;
    const lowCombined = combined.toLowerCase();
    if (lowCombined.includes('katsina-ala') && !lowCombined.includes('katsina state') && !lowCombined.includes('radda')) continue;
    if (!/katsina|radda/i.test(combined)) continue;

    const parsedDate = pubDate ? new Date(pubDate) : new Date();
    const ts = Number.isNaN(parsedDate.getTime()) ? Math.floor(Date.now() / 1000) : Math.floor(parsedDate.getTime() / 1000);
    const amounts = extractAmounts(combined);
    const slug = cleanTitle.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 24);

    items.push({
      id: `LIVE-${slug}-${ts}`,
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
  return items;
}

export default async function handler(_req: unknown, res: { setHeader: (k: string, v: string) => void; status: (n: number) => { json: (d: unknown) => void } }) {
  const headers = { 'User-Agent': 'KudinKatsina-OSINT-Observatory/1.0' };

  const feedResults = await Promise.all(
    RSS_FEEDS.map(async (feed) => {
      const t0 = Date.now();
      try {
        const resp = await fetch(feed.url, { headers, signal: AbortSignal.timeout(9000) });
        const xml = await resp.text();
        const items = parseRssXml(xml, feed);
        return {
          items,
          status: { id: feed.id, name: feed.name, ok: resp.ok, count: items.length, latency_ms: Date.now() - t0, error: null },
        };
      } catch (err) {
        return {
          items: [] as LiveItem[],
          status: { id: feed.id, name: feed.name, ok: false, count: 0, latency_ms: Date.now() - t0, error: String(err).slice(0, 120) },
        };
      }
    })
  );

  const portals = await Promise.all(
    PORTALS.map(async (portal) => {
      const t0 = Date.now();
      try {
        const resp = await fetch(portal.url, { method: 'HEAD', headers, signal: AbortSignal.timeout(6000) });
        return {
          ...portal,
          http_code: resp.status,
          status: resp.status < 400 || resp.status === 403 || resp.status === 405 ? 'online' : 'degraded',
          latency_ms: Date.now() - t0,
          checked_at: new Date().toISOString(),
        };
      } catch {
        return {
          ...portal,
          http_code: null,
          status: 'unreachable',
          latency_ms: Date.now() - t0,
          checked_at: new Date().toISOString(),
        };
      }
    })
  );

  const seen = new Set<string>();
  const deduped: LiveItem[] = [];
  for (const item of feedResults.flatMap((r) => r.items).sort((a, b) => b.timestamp - a.timestamp)) {
    const key = item.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 52);
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(item);
  }

  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.status(200).json({
    scraped_at: new Date().toISOString(),
    scraper_mode: 'Live Vercel Serverless Public OSINT Scraper',
    total_items: deduped.length,
    items_with_amounts: deduped.filter((i) => i.has_amount).length,
    feed_statuses: feedResults.map((r) => r.status),
    portals,
    items: deduped.slice(0, 60),
  });
}
