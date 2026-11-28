import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Bot,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  KeyRound,
  Languages,
  Loader2,
  MessageSquareText,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import {
  buildKnowledgeBase,
  detectHausa,
  generateLocalKnowledgeReply,
  PREBUILT_PROMPTS,
  retrieveKnowledgeChunks,
  type ChatLanguage,
  type KnowledgeChunk,
  type LiveFeedMiniItem,
  type PrebuiltPrompt,
} from '../data/knowledgeBase';
import { SourcePills } from '../components/SourcePills';
import { haptics } from '../utils/haptics';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  engine?: 'gemini' | 'local_kb';
  modelName?: string;
  sourceIds?: string[];
  matchedChunks?: KnowledgeChunk[];
  resolvedLang?: 'en' | 'ha';
  warningNote?: string;
}

const PROMPT_CATEGORIES: PrebuiltPrompt['category'][] = [
  'Money & Budgets',
  '34 LGAs',
  'Travels & Overheads',
  'Security',
  'Projects (?)',
  'TSA & Simple Guide',
];

const SESSION_KEY_STORAGE = 'kudinkatsina-session-gemini-key';

/**
 * Safe lightweight Markdown renderer (zero dangerouslySetInnerHTML)
 * Renders headings, bullet lists, blockquotes, bold text, inline code, and [SRC-XX] highlights.
 */
const SafeMarkdown: React.FC<{ text: string }> = ({ text }) => {
  const renderInline = (line: string) => {
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`|\[SRC-\d{2}\])/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={idx} className="font-extrabold text-slate-950 dark:text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={idx}
            className="font-mono-num rounded bg-emerald-500/12 px-1 py-0.5 text-[11px] font-semibold text-[#005c37] dark:text-emerald-300"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      if (/^\[SRC-\d{2}\]$/.test(part)) {
        return (
          <span
            key={idx}
            className="font-mono-num mx-0.5 inline-block rounded bg-emerald-500/15 px-1.5 py-0.2 text-[10px] font-bold text-[#006b3f] dark:text-emerald-300"
          >
            {part.slice(1, -1)}
          </span>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-[13px] leading-relaxed text-slate-700 dark:text-emerald-50/90">
      {lines.map((rawLine, i) => {
        const line = rawLine.trimEnd();
        if (!line.trim()) return <div key={i} className="h-1" />;

        if (line.startsWith('### ')) {
          return (
            <h4
              key={i}
              className="font-editorial pt-1.5 text-sm font-extrabold text-[#005c37] dark:text-emerald-300"
            >
              {renderInline(line.slice(4))}
            </h4>
          );
        }
        if (line.startsWith('## ')) {
          return (
            <h3
              key={i}
              className="font-editorial pt-1.5 text-base font-extrabold text-slate-900 dark:text-white"
            >
              {renderInline(line.slice(3))}
            </h3>
          );
        }
        if (line.startsWith('> ')) {
          return (
            <div
              key={i}
              className="mt-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11.5px] leading-snug text-amber-900 dark:text-amber-200/90"
            >
              {renderInline(line.slice(2))}
            </div>
          );
        }
        if (/^[-*•]\s+/.test(line)) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#008751] dark:bg-emerald-400" />
              <span className="flex-1">{renderInline(line.replace(/^[-*•]\s+/, ''))}</span>
            </div>
          );
        }
        if (/^\d+\.\s+/.test(line)) {
          const match = line.match(/^(\d+\.)\s+(.*)$/);
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="font-mono-num shrink-0 font-bold text-[#008751] dark:text-emerald-400">
                {match?.[1]}
              </span>
              <span className="flex-1">{renderInline(match?.[2] || line)}</span>
            </div>
          );
        }

        return <p key={i}>{renderInline(line)}</p>;
      })}
    </div>
  );
};

export const AiChatTab: React.FC = () => {
  const [language, setLanguage] = useState<ChatLanguage>('auto');
  const [liveItems, setLiveItems] = useState<LiveFeedMiniItem[]>([]);
  const [serverGeminiReady, setServerGeminiReady] = useState<boolean | null>(null);
  const [serverModelName, setServerModelName] = useState<string>('gemini-2.5-flash');

  // Optional session-only Gemini key for instant live testing when server env var isn't set yet
  const [sessionApiKey, setSessionApiKey] = useState<string>(() => {
    try {
      return sessionStorage.getItem(SESSION_KEY_STORAGE) || '';
    } catch {
      return '';
    }
  });
  const [showKeyPanel, setShowKeyPanel] = useState(false);

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedChunksMsgId, setExpandedChunksMsgId] = useState<string | null>(null);

  // Prompt Library & Knowledge Base UI state
  const [promptCategory, setPromptCategory] = useState<PrebuiltPrompt['category']>('Money & Budgets');
  const [showPromptLibrary, setShowPromptLibrary] = useState(true);
  const [kbSearch, setKbSearch] = useState('');
  const [kbCategory, setKbCategory] = useState<string>('All');
  const [mobilePane, setMobilePane] = useState<'chat' | 'kb'>('chat');

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Load latest live-scraped news wire + check /api/chat Gemini server readiness
  useEffect(() => {
    fetch('/data/live_feed.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.items)) setLiveItems(d.items);
      })
      .catch(() => undefined);

    fetch('/api/chat')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setServerGeminiReady(Boolean(d.geminiConfigured));
          if (d.model) setServerModelName(d.model);
        }
      })
      .catch(() => setServerGeminiReady(false));
  }, []);

  const knowledgeBase = useMemo(() => buildKnowledgeBase(liveItems), [liveItems]);

  const geminiActive = Boolean(serverGeminiReady || sessionApiKey.trim());
  const uiIsHausa = language === 'ha';

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isThinking]);

  const handleSaveSessionKey = (val: string) => {
    setSessionApiKey(val);
    try {
      if (val.trim()) sessionStorage.setItem(SESSION_KEY_STORAGE, val.trim());
      else sessionStorage.removeItem(SESSION_KEY_STORAGE);
    } catch {
      // Ignore storage errors
    }
  };

  const sendMessage = useCallback(
    async (rawText: string, overrideLang?: ChatLanguage) => {
      const text = rawText.trim();
      if (!text || isThinking) return;

      haptics.select();
      const effectiveLang = overrideLang || language;
      const resolvedLang: 'en' | 'ha' =
        effectiveLang === 'ha' ? 'ha' : effectiveLang === 'en' ? 'en' : detectHausa(text) ? 'ha' : 'en';

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: text,
        timestamp: new Date().toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' }),
        resolvedLang,
      };

      const nextHistory = [...messages, userMsg];
      setMessages(nextHistory);
      setInput('');
      setShowPromptLibrary(false);
      setMobilePane('chat');
      setIsThinking(true);

      // Step 1: Retrieve top verified Knowledge Base chunks (RAG grounding)
      const matchedChunks = retrieveKnowledgeChunks(text, knowledgeBase, 7);
      const fallbackSources = Array.from(new Set(matchedChunks.flatMap((c) => c.sourceIds))).slice(0, 8);

      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (sessionApiKey.trim()) {
          headers['x-gemini-api-key'] = sessionApiKey.trim();
        }

        const resp = await fetch('/api/chat', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            message: text,
            language: effectiveLang,
            history: nextHistory.slice(-7, -1).map((m) => ({ role: m.role, content: m.content })),
            contextChunks: matchedChunks.map((c) => ({
              id: c.id,
              category: c.category,
              titleEn: c.titleEn,
              titleHa: c.titleHa,
              contentEn: c.contentEn,
              contentHa: c.contentHa,
              sourceIds: c.sourceIds,
            })),
          }),
        });

        const data = (await resp.json().catch(() => null)) as {
          mode?: 'gemini' | 'local_kb_fallback';
          model?: string;
          reply?: string;
          sourceIds?: string[];
          reason?: string;
          error?: string;
        } | null;

        if (data?.mode === 'gemini' && data.reply) {
          const mergedSources = Array.from(new Set([...(data.sourceIds || []), ...fallbackSources])).slice(0, 8);
          setMessages((prev) => [
            ...prev,
            {
              id: `a-${Date.now()}`,
              role: 'assistant',
              content: data.reply!,
              timestamp: new Date().toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' }),
              engine: 'gemini',
              modelName: data.model || serverModelName,
              sourceIds: mergedSources,
              matchedChunks,
              resolvedLang,
            },
          ]);
          haptics.success();
          setIsThinking(false);
          return;
        }

        // Graceful Verified Local Knowledge Base Fallback (works 100% offline / zero-key in Hausa & English)
        const local = generateLocalKnowledgeReply(text, effectiveLang, knowledgeBase);
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            content: local.reply,
            timestamp: new Date().toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' }),
            engine: 'local_kb',
            sourceIds: local.sourceIds,
            matchedChunks: local.matchedChunks,
            resolvedLang: local.resolvedLang,
            warningNote:
              data?.reason === 'gemini_error' && data.error
                ? `Gemini API returned an error (${data.error.slice(0, 90)}) — answered using Verified Local Knowledge Base.`
                : undefined,
          },
        ]);
        haptics.tap();
      } catch {
        const local = generateLocalKnowledgeReply(text, effectiveLang, knowledgeBase);
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            content: local.reply,
            timestamp: new Date().toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' }),
            engine: 'local_kb',
            sourceIds: local.sourceIds,
            matchedChunks: local.matchedChunks,
            resolvedLang: local.resolvedLang,
          },
        ]);
      } finally {
        setIsThinking(false);
      }
    },
    [isThinking, language, messages, knowledgeBase, sessionApiKey, serverModelName]
  );

  const visiblePrompts = useMemo(
    () => PREBUILT_PROMPTS.filter((p) => p.category === promptCategory),
    [promptCategory]
  );

  const kbCategories = useMemo(() => {
    const set = new Set<string>(['All']);
    knowledgeBase.forEach((c) => set.add(c.category));
    return Array.from(set);
  }, [knowledgeBase]);

  const filteredKb = useMemo(() => {
    const q = kbSearch.trim().toLowerCase();
    return knowledgeBase.filter((c) => {
      if (kbCategory !== 'All' && c.category !== kbCategory) return false;
      if (!q) return true;
      return `${c.titleEn} ${c.titleHa} ${c.contentEn} ${c.keywords.join(' ')}`.toLowerCase().includes(q);
    });
  }, [knowledgeBase, kbCategory, kbSearch]);

  const handleCopy = (msg: ChatMessage) => {
    navigator.clipboard?.writeText(msg.content).catch(() => undefined);
    setCopiedId(msg.id);
    haptics.success();
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="animate-tab-in space-y-5">
      {/* HERO AI COMMAND HEADER */}
      <section className="civic-card relative overflow-hidden rounded-3xl p-5 sm:p-6">
        <div className="pointer-events-none absolute -top-24 -right-16 h-64 w-64 rounded-full bg-emerald-500/12 blur-3xl dark:bg-emerald-400/18" />

        <div className="relative flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-3 py-1 text-[11px] font-bold text-[#006b3f] dark:text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                {geminiActive ? `Google Gemini (${serverModelName}) · RAG Grounded` : 'Gemini AI Ready · Verified Local KB Active'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-[10.5px] font-bold text-sky-700 dark:text-sky-300">
                <Languages className="h-3.5 w-3.5" />
                Hausa & English Bilingual
              </span>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono-num text-[10.5px] font-bold text-slate-700 dark:border-emerald-500/20 dark:bg-[#071c14] dark:text-emerald-200">
                {knowledgeBase.length} Verified KB Docs · {liveItems.length} Live Wire Items
              </span>
            </div>

            <h1 className="font-editorial text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {uiIsHausa
                ? "Tambayi KudinKatsina AI — Binciken Kuɗin Al'umma (Hausa & Turanci)"
                : 'Ask KudinKatsina AI — Bilingual OSINT Knowledge Base (Hausa & English)'}
            </h1>

            <p className="max-w-3xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-emerald-100/75">
              {uiIsHausa
                ? "Yi hira da Google Gemini wanda aka haɗa kai-tsaye da tabbatattun bayanan kasafin kuɗin Katsina (2023–2026), ƙananan hukumomi 34, kuɗin FAAC na kowane wata, tafiye-tafiyen Gwamna, tsaro (₦36.85B+), da tambayoyin ayyuka (?)."
                : 'Chat in English or Hausa with Google Gemini grounded strictly in our verified Katsina OSINT knowledge base — covering 2023–2026 budgets, all 34 LGAs, 31-month FAAC inflows, Governor travels, security spending, TSA transparency, 26 projects, and live scraped news.'}
            </p>
          </div>

          {/* Language Switcher + Gemini Key Config */}
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Chat Language"
              className="inline-flex items-center rounded-2xl border border-emerald-200 bg-emerald-50/85 p-1 text-xs dark:border-emerald-500/25 dark:bg-[#071c14]"
            >
              {(
                [
                  ['auto', 'Auto'],
                  ['en', 'English'],
                  ['ha', 'Hausa'],
                ] as const
              ).map(([code, lbl]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    haptics.tap();
                    setLanguage(code);
                  }}
                  className={`touch-press rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    language === code
                      ? 'bg-[#008751] text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 dark:text-emerald-200/75 dark:hover:text-white'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                haptics.tap();
                setShowKeyPanel((v) => !v);
              }}
              className={`touch-press inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-bold transition ${
                geminiActive
                  ? 'border-emerald-500/40 bg-emerald-500/12 text-[#006b3f] dark:text-emerald-300'
                  : 'border-amber-500/40 bg-amber-500/12 text-amber-800 dark:text-amber-300'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>{geminiActive ? 'Gemini Active' : 'Connect Gemini Key'}</span>
            </button>
          </div>
        </div>

        {/* Collapsible Gemini API Key / Vercel Setup Drawer */}
        {showKeyPanel && (
          <div className="mt-4 rounded-2xl border border-emerald-200 bg-[#f7fbf8] p-4 text-xs dark:border-emerald-500/25 dark:bg-[#061912]">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 font-extrabold text-slate-900 dark:text-white">
                  <ShieldCheck className="h-4 w-4 text-[#008751] dark:text-emerald-400" />
                  Google Gemini API Configuration (Server-Side + Optional Session Test Key)
                </div>
                <p className="text-[11.5px] leading-relaxed text-slate-600 dark:text-emerald-100/75">
                  <strong>Production (Vercel / Local `.env`):</strong> Add{' '}
                  <code className="font-mono-num rounded bg-emerald-500/12 px-1.5 py-0.5 text-[#006b3f] dark:text-emerald-300">
                    GEMINI_API_KEY=your_key
                  </code>{' '}
                  in <code>.env</code> or Vercel → Settings → Environment Variables (get a free key at{' '}
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[#008751] underline dark:text-emerald-300"
                  >
                    aistudio.google.com/apikey
                  </a>
                  ). Without a key, the chat still answers immediately using our built-in Verified Bilingual Knowledge Base.
                </p>
              </div>

              <div className="flex w-full max-w-sm shrink-0 items-center gap-2">
                <input
                  type="password"
                  value={sessionApiKey}
                  onChange={(e) => handleSaveSessionKey(e.target.value)}
                  placeholder="Optional session key (AIza...)"
                  className="w-full rounded-xl border border-emerald-300 bg-white px-3 py-2 font-mono-num text-xs text-slate-900 placeholder-slate-400 focus:border-[#008751] focus:outline-none dark:border-emerald-500/30 dark:bg-[#04110c] dark:text-white"
                />
                {sessionApiKey && (
                  <button
                    type="button"
                    onClick={() => handleSaveSessionKey('')}
                    className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-2.5 py-2 text-[11px] font-bold text-rose-700 dark:text-rose-300"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* MOBILE PANE TOGGLE (Chat vs. Knowledge Base Explorer) */}
      <div className="grid grid-cols-2 gap-2 xl:hidden">
        <button
          type="button"
          onClick={() => {
            haptics.tap();
            setMobilePane('chat');
          }}
          className={`touch-press inline-flex items-center justify-center gap-2 rounded-2xl border py-2.5 text-xs font-bold transition ${
            mobilePane === 'chat'
              ? 'border-[#008751] bg-[#008751] text-white'
              : 'border-emerald-200 bg-white text-slate-700 dark:border-emerald-500/20 dark:bg-[#071c14] dark:text-emerald-200'
          }`}
        >
          <MessageSquareText className="h-4 w-4" />
          <span>{uiIsHausa ? 'Tattaunawar AI' : 'AI Chat & Prompts'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            haptics.tap();
            setMobilePane('kb');
          }}
          className={`touch-press inline-flex items-center justify-center gap-2 rounded-2xl border py-2.5 text-xs font-bold transition ${
            mobilePane === 'kb'
              ? 'border-[#008751] bg-[#008751] text-white'
              : 'border-emerald-200 bg-white text-slate-700 dark:border-emerald-500/20 dark:bg-[#071c14] dark:text-emerald-200'
          }`}
        >
          <Database className="h-4 w-4" />
          <span>
            {uiIsHausa ? `Ma'ajiyar Bayanai (${knowledgeBase.length})` : `Knowledge Base (${knowledgeBase.length})`}
          </span>
        </button>
      </div>

      {/* MAIN DUAL WORKSPACE: 2-COL CHAT + 1-COL KNOWLEDGE BASE EXPLORER */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* LEFT / MAIN: CONVERSATIONAL AI + 24 PRE-BUILT BILINGUAL PROMPTS */}
        <section
          className={`civic-card flex flex-col overflow-hidden rounded-3xl xl:col-span-2 ${
            mobilePane === 'chat' ? 'flex' : 'hidden xl:flex'
          }`}
        >
          {/* Chat Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200/80 px-5 py-3.5 dark:border-emerald-500/15">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#00a862] to-[#005c37] text-white shadow-md">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                  KudinKatsina Gemini Analyst
                </div>
                <div className="text-[10.5px] text-slate-500 dark:text-emerald-300/70">
                  {uiIsHausa
                    ? 'Amsoshi masu hujja da lambobin tushe [SRC-01–SRC-25]'
                    : 'Every figure grounded in verified sources [SRC-01–SRC-25]'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  haptics.tap();
                  setShowPromptLibrary((v) => !v);
                }}
                className="touch-press inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-1.5 text-[11px] font-bold text-[#006b3f] dark:border-emerald-500/25 dark:bg-[#071c14] dark:text-emerald-300"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>
                  {showPromptLibrary
                    ? uiIsHausa
                      ? 'Ɓoye Tambayoyi (24)'
                      : 'Hide Prompts (24)'
                    : uiIsHausa
                      ? 'Buɗe Tambayoyi (24)'
                      : '24 Pre-Built Prompts'}
                </span>
                {showPromptLibrary ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              </button>

              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    haptics.tap();
                    setMessages([]);
                    setShowPromptLibrary(true);
                  }}
                  title="Clear conversation"
                  className="touch-press inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-600 hover:border-rose-400 hover:text-rose-600 dark:border-emerald-500/20 dark:bg-[#071c14] dark:text-emerald-200"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{uiIsHausa ? 'Share' : 'Clear'}</span>
                </button>
              )}
            </div>
          </div>

          {/* PRE-BUILT BILINGUAL PROMPT LIBRARY (24 CURATED PROMPTS ACROSS 6 TOPICS) */}
          {showPromptLibrary && (
            <div className="border-b border-emerald-200/70 bg-[#f6fbf8] px-4 py-4 sm:px-5 dark:border-emerald-500/15 dark:bg-[#05160f]/90">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#006b3f] dark:text-emerald-300">
                  {uiIsHausa
                    ? 'Zaɓi Tambaya Cikin Sauƙi (Tambayoyi 24 a Hausa da Turanci)'
                    : 'Pre-Built Investigation Prompts (24 Bilingual Questions — Tap Any to Ask)'}
                </span>
                <span className="text-[10.5px] text-slate-500 dark:text-emerald-300/65">
                  {language === 'ha' ? 'Hausa Mode' : language === 'en' ? 'English Mode' : 'Showing EN + Hausa'}
                </span>
              </div>

              {/* 6 Category Tabs */}
              <div className="no-scrollbar mb-3 flex items-center gap-1.5 overflow-x-auto pb-1">
                {PROMPT_CATEGORIES.map((cat) => {
                  const sample = PREBUILT_PROMPTS.find((p) => p.category === cat);
                  const active = promptCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        haptics.tap();
                        setPromptCategory(cat);
                      }}
                      className={`touch-press shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
                        active
                          ? 'bg-[#008751] text-white shadow-xs'
                          : 'border border-emerald-200/80 bg-white text-slate-600 hover:border-[#008751] dark:border-emerald-500/20 dark:bg-[#071c14] dark:text-emerald-200/80'
                      }`}
                    >
                      {uiIsHausa ? sample?.categoryHa || cat : cat}
                    </button>
                  );
                })}
              </div>

              {/* Prompt Cards Grid */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {visiblePrompts.map((p) => (
                  <div
                    key={p.id}
                    className="group flex flex-col justify-between rounded-2xl border border-emerald-200/90 bg-white p-3 transition hover:border-[#008751] hover:shadow-sm dark:border-emerald-500/20 dark:bg-[#071c14] dark:hover:border-emerald-400/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-num rounded-md bg-emerald-500/12 px-2 py-0.5 text-[10px] font-bold text-[#006b3f] dark:text-emerald-300">
                        {p.tag}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => void sendMessage(p.en, 'en')}
                          className="touch-press rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-2 py-0.5 text-[10px] font-bold text-[#006b3f] hover:bg-[#008751] hover:text-white dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500 dark:hover:text-slate-950"
                        >
                          Ask EN
                        </button>
                        <button
                          type="button"
                          onClick={() => void sendMessage(p.ha, 'ha')}
                          className="touch-press rounded-lg border border-sky-400/35 bg-sky-500/10 px-2 py-0.5 text-[10px] font-bold text-sky-700 hover:bg-sky-600 hover:text-white dark:text-sky-300 dark:hover:bg-sky-500 dark:hover:text-slate-950"
                        >
                          Tambaya HA
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => void sendMessage(uiIsHausa ? p.ha : p.en, uiIsHausa ? 'ha' : language)}
                      className="mt-2 text-left"
                    >
                      <div className="text-xs font-bold leading-snug text-slate-900 group-hover:text-[#006b3f] dark:text-white dark:group-hover:text-emerald-300">
                        {uiIsHausa ? p.ha : p.en}
                      </div>
                      {language === 'auto' && (
                        <div className="mt-1 text-[11px] leading-snug text-slate-500 dark:text-emerald-200/65">
                          <span className="font-semibold text-sky-700 dark:text-sky-300">HA:</span> {p.ha}
                        </div>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CONVERSATION MESSAGES AREA */}
          <div className="min-h-[340px] max-h-[580px] flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#00a862] to-[#005c37] text-white shadow-lg shadow-emerald-950/30">
                  <Sparkles className="h-7 w-7" />
                </div>
                <h3 className="font-editorial mt-3 text-lg font-extrabold text-slate-900 dark:text-white">
                  {uiIsHausa
                    ? 'Fara Bincike Cikin Hausa ko Turanci'
                    : 'Start Investigating in English or Hausa'}
                </h3>
                <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-emerald-200/70">
                  {uiIsHausa
                    ? "Zaɓi ɗaya daga cikin tambayoyi 24 da ke sama, ko rubuta sunan ƙaramar hukumarka (misali Daura, Funtua, Batsari, Kankara) don samun ainihin kuɗin FAAC da ayyuka."
                    : 'Tap any of the 24 bilingual prompts above, or ask about any of the 34 LGAs, annual budgets, monthly FAAC, Governor travel, security spend, or project question marks (?).'}
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.role === 'user';
                const chunksOpen = expandedChunksMsgId === msg.id;
                return (
                  <div key={msg.id} className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
                    {!isUser && (
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#00a862] to-[#005c37] text-white shadow-sm">
                        <Bot className="h-4 w-4" />
                      </div>
                    )}

                    <div
                      className={`max-w-[90%] rounded-2xl px-4 py-3 sm:max-w-[84%] ${
                        isUser
                          ? 'bg-[#008751] text-white shadow-md shadow-emerald-950/25 dark:bg-gradient-to-br dark:from-[#00a862] dark:to-[#007a47]'
                          : 'border border-emerald-200/90 bg-[#f8fcfa] dark:border-emerald-500/20 dark:bg-[#071c14]/90'
                      }`}
                    >
                      {isUser ? (
                        <p className="text-[13px] font-medium leading-relaxed text-white">{msg.content}</p>
                      ) : (
                        <>
                          {msg.warningNote && (
                            <div className="mb-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-800 dark:text-amber-200">
                              {msg.warningNote}
                            </div>
                          )}

                          <SafeMarkdown text={msg.content} />

                          {/* Clickable Source Verification Pills */}
                          {msg.sourceIds && msg.sourceIds.length > 0 && (
                            <div className="mt-3 border-t border-emerald-200/70 pt-2.5 dark:border-emerald-500/15">
                              <SourcePills ids={msg.sourceIds} label="Verified Sources:" compact />
                            </div>
                          )}

                          {/* Action Footer: Engine Badge, RAG Chunks Toggle, 1-Click Translate, Copy */}
                          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-slate-500 dark:text-emerald-300/65">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-bold ${
                                  msg.engine === 'gemini'
                                    ? 'bg-emerald-500/15 text-[#006b3f] dark:text-emerald-300'
                                    : 'bg-sky-500/12 text-sky-700 dark:text-sky-300'
                                }`}
                              >
                                <Sparkles className="h-2.5 w-2.5" />
                                {msg.engine === 'gemini' ? msg.modelName || 'Gemini' : 'Verified Local KB'}
                              </span>

                              {msg.matchedChunks && msg.matchedChunks.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    haptics.tap();
                                    setExpandedChunksMsgId(chunksOpen ? null : msg.id);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-white px-2 py-0.5 font-semibold text-slate-600 hover:border-[#008751] dark:border-emerald-500/20 dark:bg-[#04110c] dark:text-emerald-200"
                                >
                                  <BookOpen className="h-2.5 w-2.5" />
                                  <span>{msg.matchedChunks.length} KB Docs</span>
                                </button>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isThinking}
                                onClick={() => {
                                  const targetLang: ChatLanguage = msg.resolvedLang === 'ha' ? 'en' : 'ha';
                                  const prompt =
                                    targetLang === 'ha'
                                      ? `Fassara amsar da ka ba ni a sama zuwa kyakkyawar Hausa mai sauƙin fahimta tare da adana dukkan alkaluman kuɗi (₦) da lambobin tushe [SRC-XX].`
                                      : `Translate and summarize the previous answer into clear, plain English while keeping every exact Naira (₦) figure and [SRC-XX] citation.`;
                                  void sendMessage(prompt, targetLang);
                                }}
                                className="touch-press inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2 py-0.5 font-bold text-[#006b3f] hover:border-[#008751] dark:border-emerald-500/25 dark:bg-[#04110c] dark:text-emerald-300"
                              >
                                <Languages className="h-3 w-3" />
                                <span>{msg.resolvedLang === 'ha' ? 'In English' : 'A Hausa'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleCopy(msg)}
                                className="touch-press inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2 py-0.5 font-semibold text-slate-600 hover:border-[#008751] dark:border-emerald-500/25 dark:bg-[#04110c] dark:text-emerald-200"
                              >
                                {copiedId === msg.id ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                                <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                              </button>
                            </div>
                          </div>

                          {/* Expandable Grounding Chunks Inspector */}
                          {chunksOpen && msg.matchedChunks && (
                            <div className="mt-2.5 space-y-1.5 rounded-xl border border-emerald-200/80 bg-white/90 p-2.5 dark:border-emerald-500/20 dark:bg-[#04110c]">
                              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-emerald-300/60">
                                Verified Knowledge Base Records Retrieved for This Answer
                              </div>
                              {msg.matchedChunks.map((ch) => (
                                <div key={ch.id} className="rounded-lg bg-emerald-50/70 px-2.5 py-1.5 text-[11px] dark:bg-emerald-950/60">
                                  <span className="font-mono-num mr-1.5 font-bold text-[#006b3f] dark:text-emerald-300">
                                    {ch.id}
                                  </span>
                                  <span className="font-semibold text-slate-800 dark:text-emerald-100">
                                    {msg.resolvedLang === 'ha' ? ch.titleHa : ch.titleEn}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </>
                      )}

                      <div
                        className={`mt-1.5 text-right font-mono-num text-[9.5px] ${
                          isUser ? 'text-emerald-100/80' : 'text-slate-400 dark:text-emerald-300/45'
                        }`}
                      >
                        {msg.timestamp}
                      </div>
                    </div>

                    {isUser && (
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-[#005c37] dark:bg-emerald-500/20 dark:text-emerald-300">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {isThinking && (
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#00a862] to-[#005c37] text-white">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
                <div className="rounded-2xl border border-emerald-200/80 bg-[#f8fcfa] px-4 py-2.5 text-xs font-semibold text-slate-600 dark:border-emerald-500/20 dark:bg-[#071c14] dark:text-emerald-200">
                  {uiIsHausa
                    ? 'Ana duba ma’ajiyar bayanan KudinKatsina da Google Gemini...'
                    : 'Retrieving verified Katsina OSINT records & consulting Gemini...'}
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* INPUT COMPOSER */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="border-t border-emerald-200/80 bg-white/90 p-3.5 sm:p-4 dark:border-emerald-500/15 dark:bg-[#05150f]"
          >
            {/* Quick 1-Tap Mini Chips */}
            <div className="no-scrollbar mb-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {[
                { label: '₦2.10T Summary', q: 'Summarize Katsina’s ₦2.10T inflow envelope in 5 bullet points.', lang: 'en' as const },
                { label: 'Hausa: Kuɗin Katsina', q: "Taƙaita min jimillar kuɗin da suka shiga Katsina da ƙananan hukumomi 34 a Hausa.", lang: 'ha' as const },
                { label: 'Hausa: Tafiye-tafiye', q: 'Nawa ne Gwamna Dikko Radda ya kashe kan tafiye-tafiye a 2025 da 2026?', lang: 'ha' as const },
                { label: 'Security Audit', q: 'Break down the ₦36.85B security spend and open audit questions.', lang: 'en' as const },
                { label: 'Daura & Funtua FAAC', q: 'Compare monthly & 38-month FAAC allocations for Daura, Funtua, and Katsina LGAs.', lang: 'en' as const },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  disabled={isThinking}
                  onClick={() => void sendMessage(chip.q, chip.lang)}
                  className="touch-press shrink-0 rounded-xl border border-emerald-200 bg-emerald-50/75 px-2.5 py-1 text-[10.5px] font-bold text-[#006b3f] hover:border-[#008751] dark:border-emerald-500/20 dark:bg-[#082017] dark:text-emerald-300"
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <div className="flex items-end gap-2">
              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void sendMessage(input);
                  }
                }}
                placeholder={
                  uiIsHausa
                    ? 'Rubuta tambayarka a Hausa ko Turanci... (misali: "Nawa ne kuɗin FAAC na Ƙaramar Hukumar Kankara?")'
                    : 'Ask anything in English or Hausa... (e.g., "How much FAAC did Jibia LGA receive?" or "Nawa ne kuɗin tsaro a Katsina?")'
                }
                className="flex-1 resize-none rounded-2xl border border-emerald-200 bg-[#f8fcfa] px-4 py-2.5 text-xs font-medium text-slate-900 placeholder-slate-400 focus:border-[#008751] focus:outline-none sm:text-[13px] dark:border-emerald-500/25 dark:bg-[#071c14] dark:text-white dark:placeholder-emerald-300/45"
              />
              <button
                type="submit"
                disabled={isThinking || !input.trim()}
                className="touch-press inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-[#008751] px-4 text-xs font-bold text-white shadow-md shadow-emerald-950/30 transition hover:bg-[#006b3f] disabled:opacity-50 dark:bg-gradient-to-r dark:from-[#00a862] dark:to-[#007a47]"
              >
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">{uiIsHausa ? 'Aika' : 'Send'}</span>
              </button>
            </div>
          </form>
        </section>

        {/* RIGHT SIDEBAR: BROWSABLE VERIFIED OSINT KNOWLEDGE BASE */}
        <aside
          className={`civic-card flex flex-col rounded-3xl p-5 ${
            mobilePane === 'kb' ? 'flex' : 'hidden xl:flex'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#008751] dark:text-emerald-400">
                <Database className="h-3.5 w-3.5" />
                Verified RAG Knowledge Base
              </div>
              <h2 className="font-editorial mt-0.5 text-lg font-extrabold text-slate-900 dark:text-white">
                {uiIsHausa ? `Takardun Bincike (${filteredKb.length})` : `Indexed Records (${filteredKb.length})`}
              </h2>
            </div>
          </div>

          <p className="mt-1 text-[11px] text-slate-500 dark:text-emerald-200/70">
            {uiIsHausa
              ? 'Bincika kowace ƙaramar hukuma 34, kasafi, ko aiki sannan danna "Tambayi AI" kai-tsaye.'
              : 'Browse every indexed LGA, annual budget, project, and audit dossier — tap "Ask AI" on any record.'}
          </p>

          {/* KB Search */}
          <div className="relative mt-3">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-emerald-300/60" />
            <input
              type="text"
              value={kbSearch}
              onChange={(e) => setKbSearch(e.target.value)}
              placeholder={uiIsHausa ? 'Nemo LGA, aiki, ko shekara...' : 'Search 34 LGAs, projects, TSA, 2025...'}
              className="w-full rounded-xl border border-emerald-200 bg-[#f8fcfa] py-2 pr-3 pl-9 text-xs text-slate-900 placeholder-slate-400 focus:border-[#008751] focus:outline-none dark:border-emerald-500/20 dark:bg-[#071c14] dark:text-white"
            />
          </div>

          {/* KB Category Chips */}
          <div className="no-scrollbar mt-2.5 flex items-center gap-1 overflow-x-auto pb-1">
            {kbCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  haptics.tap();
                  setKbCategory(cat);
                }}
                className={`touch-press shrink-0 rounded-lg px-2.5 py-1 text-[10px] font-bold transition ${
                  kbCategory === cat
                    ? 'bg-[#008751] text-white'
                    : 'border border-emerald-200/80 bg-[#f8fcfa] text-slate-600 dark:border-emerald-500/20 dark:bg-[#071c14] dark:text-emerald-200/80'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* KB List */}
          <div className="mt-3 max-h-[650px] flex-1 space-y-2.5 overflow-y-auto pr-1">
            {filteredKb.map((doc) => (
              <div
                key={doc.id}
                className="rounded-2xl border border-emerald-200/80 bg-[#f8fcfa] p-3.5 transition hover:border-[#008751] dark:border-emerald-500/15 dark:bg-[#071c14]/75 dark:hover:border-emerald-400/50"
              >
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="font-mono-num font-bold text-[#006b3f] dark:text-emerald-300">{doc.id}</span>
                  <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 font-semibold text-slate-600 dark:text-emerald-200/80">
                    {doc.category}
                  </span>
                </div>

                <div className="mt-1.5 text-xs font-extrabold leading-snug text-slate-900 dark:text-white">
                  {uiIsHausa ? doc.titleHa : doc.titleEn}
                </div>

                <p className="mt-1 line-clamp-3 text-[11px] leading-snug text-slate-600 dark:text-emerald-100/70">
                  {uiIsHausa ? doc.contentHa : doc.contentEn}
                </p>

                <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-emerald-200/60 pt-2 dark:border-emerald-500/12">
                  <SourcePills ids={doc.sourceIds.slice(0, 2)} compact />
                  <button
                    type="button"
                    disabled={isThinking}
                    onClick={() => {
                      const prompt = uiIsHausa
                        ? `Yi min cikakken bayani a Hausa kan: ${doc.titleHa}`
                        : `Give me a clear verified breakdown and key open questions on: ${doc.titleEn}`;
                      void sendMessage(prompt, uiIsHausa ? 'ha' : language);
                    }}
                    className="touch-press inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#008751] px-2.5 py-1 text-[10.5px] font-bold text-white hover:bg-[#006b3f]"
                  >
                    <Sparkles className="h-2.5 w-2.5" />
                    <span>{uiIsHausa ? 'Tambayi AI' : 'Ask AI'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
};
