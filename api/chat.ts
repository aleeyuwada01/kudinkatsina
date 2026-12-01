/**
 * Vercel Serverless Function: POST /api/chat
 * Grounded Bilingual (Hausa & English) Google Gemini AI Chat Endpoint for KudinKatsina.
 *
 * Security: Reads GEMINI_API_KEY strictly server-side from environment variables
 * (or optional session x-gemini-api-key header provided by the user for testing).
 */

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface IncomingChunk {
  id: string;
  category: string;
  titleEn: string;
  titleHa: string;
  contentEn: string;
  contentHa: string;
  sourceIds: string[];
}

interface ChatRequestBody {
  message?: string;
  language?: 'auto' | 'en' | 'ha';
  history?: IncomingMessage[];
  contextChunks?: IncomingChunk[];
}

const DEFAULT_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash'];

function buildSystemInstruction(language: 'auto' | 'en' | 'ha', chunks: IncomingChunk[]): string {
  const langRule =
    language === 'ha'
      ? 'ALWAYS respond in clear, natural, respectful Northern Nigerian Hausa (using accurate public-finance terms like kasafin kuɗi, ƙananan hukumomi, kuɗin FAAC, asusun bai ɗaya (TSA), harajin cikin gida (IGR), tambayoyin bincike (?)).'
      : language === 'en'
        ? 'ALWAYS respond in clear, concise, accessible English.'
        : 'Respond in the EXACT language the user wrote in: if the user writes in Hausa (or asks for Hausa), reply in natural, fluent Northern Nigerian Hausa; if in English, reply in clear English.';

  const contextBlock = chunks
    .slice(0, 8)
    .map(
      (c, i) =>
        `[DOC ${i + 1} | ${c.id} | ${c.category} | Sources: ${c.sourceIds.join(', ')}]\n` +
        `Title (EN): ${c.titleEn}\n` +
        `Facts (EN): ${c.contentEn}\n` +
        `Facts (HA): ${c.contentHa}`
    )
    .join('\n\n');

  return [
    'You are **KudinKatsina AI**, a strictly non-partisan, open-source civic public-finance analyst for Katsina State & all 34 Local Government Areas (May 2023 – Nov 2026, Governor Dikko Umaru Radda administration).',
    '',
    'CORE RULES:',
    `1. LANGUAGE: ${langRule}`,
    '2. STRICT RAG GROUNDING: Base EVERY numerical figure, percentage, date, LGA allocation, project cost, and transparency rating strictly on the VERIFIED KNOWLEDGE BASE DOCUMENTS provided below. NEVER invent, guess, or fabricate Naira figures, contract values, or unverified claims.',
    '3. INLINE SOURCE CITATIONS: Cite exact source IDs in square brackets such as [SRC-03], [SRC-21], [SRC-22], [SRC-08] next to key figures so the UI turns them into clickable verification pills.',
    '4. ACCOUNTING RIGOR & NON-DEFAMATORY STANDARDS: Strictly distinguish Verified Cash Expenditure (₦1.25T FY24–Q3 26 / ₦1.32T post-inauguration), De-Duplicated Public Inflows (₦2.09T excl. Opening Balances), Multi-Year Contract Awards (₦275.27B net), Apparent Cost Discrepancies (₦12.56B across 6 projects), and Unverified LGA Allocations (₦555.66B Net; 0/34 BPRs). Never make categorical accusations of corruption, theft, or fraud — frame findings transparently as apparent cost discrepancies, disclosure gaps, or Open Verification Questions (?).',
    '5. FORMATTING: Use clean Markdown — short intro, crisp bullet points with bold Naira figures (₦), and a concise "Bottom Line / Taƙaitawa" takeaway. Keep answers clear, scannable, and mobile-friendly.',
    '',
    '--- VERIFIED KUDINKATSINA OSINT KNOWLEDGE BASE ---',
    contextBlock || 'No specific documents retrieved; answer conservatively and ask the user to specify an LGA, year, project, or topic.',
    '--- END KNOWLEDGE BASE ---',
  ].join('\n');
}

async function callGemini(
  apiKey: string,
  model: string,
  systemInstruction: string,
  history: IncomingMessage[],
  userMessage: string
) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const contents = [
    ...history.slice(-6).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content.slice(0, 2000) }],
    })),
    {
      role: 'user',
      parts: [{ text: userMessage }],
    },
  ];

  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents,
      generationConfig: {
        temperature: 0.25,
        topP: 0.9,
        maxOutputTokens: 1200,
      },
    }),
    signal: AbortSignal.timeout(25000),
  });

  const data = (await resp.json().catch(() => ({}))) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    error?: { message?: string; status?: string };
  };

  if (!resp.ok) {
    throw new Error(data.error?.message || `Gemini HTTP ${resp.status}`);
  }

  const text =
    data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || '')
      .join('')
      .trim() || '';

  if (!text) {
    throw new Error('Gemini returned an empty response.');
  }

  return text;
}

export default async function handler(
  req: { method?: string; headers?: Record<string, string | string[] | undefined>; body?: ChatRequestBody | string },
  res: { setHeader: (k: string, v: string) => void; status: (n: number) => { json: (d: unknown) => void } }
) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method === 'GET') {
    const hasServerKey = Boolean(process.env.GEMINI_API_KEY);
    return res.status(200).json({
      ok: true,
      geminiConfigured: hasServerKey,
      model: process.env.GEMINI_MODEL || DEFAULT_MODELS[0],
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST /api/chat.' });
  }

  let rawBody: ChatRequestBody;
  try {
    rawBody = typeof req.body === 'string' ? (JSON.parse(req.body || '{}') as ChatRequestBody) : req.body || {};
  } catch {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }

  const message = (rawBody.message || '').trim();
  if (!message) {
    return res.status(400).json({ error: 'Message is required.' });
  }

  const headerKeyRaw = req.headers?.['x-gemini-api-key'];
  const headerKey = Array.isArray(headerKeyRaw) ? headerKeyRaw[0] : headerKeyRaw;
  const apiKey = (headerKey || process.env.GEMINI_API_KEY || '').trim();

  if (!apiKey) {
    return res.status(200).json({
      mode: 'local_kb_fallback',
      reason: 'missing_api_key',
      geminiConfigured: false,
    });
  }

  const language = rawBody.language || 'auto';
  const chunks = Array.isArray(rawBody.contextChunks) ? rawBody.contextChunks : [];
  const history = Array.isArray(rawBody.history) ? rawBody.history : [];
  const systemInstruction = buildSystemInstruction(language, chunks);

  const preferred = process.env.GEMINI_MODEL?.trim();
  const modelsToTry = preferred ? [preferred, ...DEFAULT_MODELS.filter((m) => m !== preferred)] : DEFAULT_MODELS;

  let lastError = 'Unknown Gemini API error';
  for (const model of modelsToTry) {
    try {
      const reply = await callGemini(apiKey, model, systemInstruction, history, message);
      const cited = Array.from(new Set(reply.match(/SRC-\d{2}/g) || []));
      return res.status(200).json({
        mode: 'gemini',
        model,
        reply,
        sourceIds: cited,
        geminiConfigured: true,
      });
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }

  return res.status(200).json({
    mode: 'local_kb_fallback',
    reason: 'gemini_error',
    error: lastError,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
}
