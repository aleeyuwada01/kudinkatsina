import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  KeyRound,
  Languages,
  MessageSquarePlus,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import {
  buildKnowledgeBase,
  detectHausa,
  retrieveKnowledgeChunks,
  type ChatLanguage,
  type KnowledgeChunk,
  type LiveFeedMiniItem,
} from '../data/knowledgeBase';
import {
  getAllSmartPrompts,
  resolveSmartOfflineReply,
  SMART_PROMPT_CATEGORIES,
  type PromptCategory,
  type SmartPromptItem,
} from '../data/aiPromptLibrary';
import { SITE_VISUALS } from '../data/projectVisuals';
import { SourcePills } from '../components/SourcePills';
import { haptics } from '../utils/haptics';
import { trackEvent } from '../utils/tracker';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  engine?: 'gemini' | 'smart_offline';
  modelName?: string;
  sourceIds?: string[];
  resolvedLang?: 'en' | 'ha';
  followUps?: string[];
}

const SESSION_KEY_STORAGE = 'kudinkatsina-session-gemini-key';
const PROMPT_BATCH_SIZE = 12;

/**
 * Safe lightweight Markdown renderer (zero dangerouslySetInnerHTML)
 */
const SafeMarkdown: React.FC<{ text: string; isStreaming?: boolean }> = ({
  text,
  isStreaming = false,
}) => {
  const renderInline = (line: string) => {
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`|\[SRC-\d{2}\])/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={idx} className="font-bold text-slate-950 dark:text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={idx}
            className="font-mono-num rounded-md bg-emerald-500/12 px-1.5 py-0.5 text-[11.5px] font-semibold text-[#005c37] dark:text-emerald-300"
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
    <div className="space-y-2 break-words text-[13px] leading-relaxed text-slate-800 sm:text-[13.5px] dark:text-slate-100">
      {lines.map((rawLine, i) => {
        const line = rawLine.trimEnd();
        if (!line.trim()) return <div key={i} className="h-1" />;

        if (line.startsWith('### ')) {
          return (
            <h4
              key={i}
              className="font-editorial pt-1.5 text-[14px] font-bold text-[#006b3f] dark:text-emerald-300"
            >
              {renderInline(line.slice(4))}
            </h4>
          );
        }
        if (line.startsWith('## ')) {
          return (
            <h3
              key={i}
              className="font-editorial pt-1 text-[16px] font-bold text-slate-950 dark:text-white"
            >
              {renderInline(line.slice(3))}
            </h3>
          );
        }
        if (line.startsWith('> ')) {
          return (
            <div
              key={i}
              className="mt-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-[12px] leading-relaxed text-amber-950 dark:text-amber-100/90"
            >
              {renderInline(line.slice(2))}
            </div>
          );
        }
        if (/^[-*•]\s+/.test(line)) {
          return (
            <div key={i} className="flex items-start gap-2.5 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#008751] dark:bg-emerald-400" />
              <span className="flex-1">{renderInline(line.replace(/^[-*•]\s+/, ''))}</span>
            </div>
          );
        }
        if (/^\d+\.\s+/.test(line)) {
          const match = line.match(/^(\d+\.)\s+(.*)$/);
          return (
            <div key={i} className="flex items-start gap-2.5 pl-1">
              <span className="font-mono-num shrink-0 font-bold text-[#008751] dark:text-emerald-400">
                {match?.[1]}
              </span>
              <span className="flex-1">{renderInline(match?.[2] || line)}</span>
            </div>
          );
        }

        return (
          <p key={i}>
            {renderInline(line)}
            {isStreaming && i === lines.length - 1 && (
              <span className="animate-cursor-blink ml-0.5 inline-block h-3.5 w-2 rounded-xs bg-[#008751] align-middle dark:bg-emerald-400" />
            )}
          </p>
        );
      })}
      {isStreaming && lines.length > 0 && !lines[lines.length - 1].trim() && (
        <span className="animate-cursor-blink inline-block h-3.5 w-2 rounded-xs bg-[#008751] align-middle dark:bg-emerald-400" />
      )}
    </div>
  );
};

export const AiChatTab: React.FC = () => {
  const [liveItems, setLiveItems] = useState<LiveFeedMiniItem[]>([]);
  const [lang, setLang] = useState<ChatLanguage>('auto');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [streamedLen, setStreamedLen] = useState<number>(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Prompt library state (114+ pre-built prompts with Load More)
  const [selectedCategory, setSelectedCategory] = useState<PromptCategory>('All');
  const [promptSearch, setPromptSearch] = useState('');
  const [visiblePromptsCount, setVisiblePromptsCount] = useState(PROMPT_BATCH_SIZE);
  const [mobilePromptsOpen, setMobilePromptsOpen] = useState(false);

  // Optional session Gemini API key popover
  const [showKeyPanel, setShowKeyPanel] = useState(false);
  const [sessionApiKey, setSessionApiKey] = useState<string>(() => {
    try {
      return sessionStorage.getItem(SESSION_KEY_STORAGE) || '';
    } catch {
      return '';
    }
  });
  const [geminiOnline, setGeminiOnline] = useState<boolean>(false);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const allPrompts = useMemo(() => getAllSmartPrompts(), []);
  const kb: KnowledgeChunk[] = useMemo(() => buildKnowledgeBase(liveItems), [liveItems]);

  // Load live feed for RAG context & probe server Gemini availability for live badge
  useEffect(() => {
    let active = true;
    fetch('/data/live_feed.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d && Array.isArray(d.items)) {
          setLiveItems(d.items.slice(0, 12));
        }
      })
      .catch(() => {});

    fetch('/api/chat')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d?.geminiConfigured) setGeminiOnline(true);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  // ChatGPT-style smooth typewriter streaming effect
  useEffect(() => {
    if (!streamingId) return;
    const targetMsg = messages.find((m) => m.id === streamingId);
    if (!targetMsg) {
      setStreamingId(null);
      return;
    }
    const fullLen = targetMsg.content.length;
    if (streamedLen >= fullLen) {
      setStreamingId(null);
      return;
    }
    const step = fullLen > 600 ? 10 : fullLen > 280 ? 6 : 4;
    const timer = window.setTimeout(() => {
      setStreamedLen((prev) => Math.min(fullLen, prev + step));
    }, 16);
    return () => window.clearTimeout(timer);
  }, [streamingId, streamedLen, messages]);

  // Scroll to bottom when new message arrives or while streaming
  useEffect(() => {
    if (messages.length > 0) {
      chatEndRef.current?.scrollIntoView({ behavior: streamingId ? 'auto' : 'smooth', block: 'end' });
    }
  }, [messages, isSending, streamedLen, streamingId]);

  const stopStreaming = () => {
    if (!streamingId) return;
    const targetMsg = messages.find((m) => m.id === streamingId);
    if (targetMsg) setStreamedLen(targetMsg.content.length);
    setStreamingId(null);
    haptics.tap();
  };

  // Close mobile prompt sheet on Escape
  useEffect(() => {
    if (!mobilePromptsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobilePromptsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobilePromptsOpen]);

  const isHausaUi = lang === 'ha';

  const filteredPrompts = useMemo(() => {
    const q = promptSearch.trim().toLowerCase();
    return allPrompts.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (q) {
        const hay = `${p.en} ${p.ha} ${p.tag} ${p.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allPrompts, selectedCategory, promptSearch]);

  const visiblePrompts = useMemo(
    () => filteredPrompts.slice(0, visiblePromptsCount),
    [filteredPrompts, visiblePromptsCount]
  );

  const starterCards = useMemo(() => allPrompts.slice(0, 4), [allPrompts]);

  const handleSaveKey = (val: string) => {
    setSessionApiKey(val);
    try {
      if (val.trim()) sessionStorage.setItem(SESSION_KEY_STORAGE, val.trim());
      else sessionStorage.removeItem(SESSION_KEY_STORAGE);
    } catch {
      // ignore storage errors
    }
  };

  const sendMessage = useCallback(
    async (rawText: string, explicitPromptId?: string, overrideLang?: ChatLanguage) => {
      const text = rawText.trim();
      if (!text || isSending) return;

      haptics.tap();
      setMobilePromptsOpen(false);
      setStreamingId(null);
      trackEvent('ai_chat', 'chat', text.slice(0, 80));

      const effectiveLang = overrideLang ?? lang;
      const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: text,
        timestamp: nowLabel,
      };

      setMessages((prev) => [...prev, userMsg]);
      setInput('');
      setIsSending(true);

      // Prepare smart offline response immediately as guaranteed fallback
      const smartOffline = resolveSmartOfflineReply(text, effectiveLang, kb, explicitPromptId);

      try {
        const retrieved = retrieveKnowledgeChunks(text, kb, 8);
        const history = messages.slice(-6).map((m) => ({
          role: m.role,
          content: m.content.slice(0, 900),
        }));

        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (sessionApiKey.trim()) {
          headers['x-gemini-api-key'] = sessionApiKey.trim();
        }

        const res = await fetch('/api/chat', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            message: text,
            language: effectiveLang,
            contextChunks: retrieved,
            history,
          }),
        });

        const data = res.ok ? await res.json().catch(() => null) : null;

        if (data && data.mode === 'gemini' && typeof data.reply === 'string' && data.reply.trim()) {
          setGeminiOnline(true);
          const citedIds =
            Array.isArray(data.sourceIds) && data.sourceIds.length > 0
              ? (data.sourceIds as string[])
              : smartOffline.sourceIds;
          const aiMsg: ChatMessage = {
            id: `a-${Date.now()}`,
            role: 'assistant',
            content: data.reply.trim(),
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            engine: 'gemini',
            modelName: data.model || 'Gemini 2.5 Flash',
            sourceIds: citedIds,
            resolvedLang: effectiveLang === 'ha' ? 'ha' : effectiveLang === 'en' ? 'en' : detectHausa(text) ? 'ha' : 'en',
            followUps: smartOffline.followUps,
          };
          setMessages((prev) => [...prev, aiMsg]);
          setStreamingId(aiMsg.id);
          setStreamedLen(0);
          haptics.success();
          return;
        }
      } catch {
        // Silently fall through to smart offline verified engine
      } finally {
        setIsSending(false);
      }

      // Smart Offline Verified Responder (always crisp, accurate, structured, zero dead errors!)
      const offlineMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: smartOffline.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        engine: 'smart_offline',
        modelName: 'Verified Smart Ledger AI',
        sourceIds: smartOffline.sourceIds,
        resolvedLang: smartOffline.resolvedLang,
        followUps: smartOffline.followUps,
      };
      setMessages((prev) => [...prev, offlineMsg]);
      setStreamingId(offlineMsg.id);
      setStreamedLen(0);
      haptics.success();
    },
    [isSending, lang, kb, messages, sessionApiKey]
  );

  const handleTranslateMessage = (msg: ChatMessage, idx: number) => {
    const prevUser = messages
      .slice(0, idx)
      .reverse()
      .find((m) => m.role === 'user');
    if (!prevUser) return;
    const targetLang: ChatLanguage = msg.resolvedLang === 'ha' ? 'en' : 'ha';
    const promptPrefix =
      targetLang === 'ha'
        ? `Fassara wannan bayanin zuwa Hausa: ${prevUser.content}`
        : `Answer in English: ${prevUser.content}`;
    sendMessage(prevUser.content, undefined, targetLang).catch(() => {
      void promptPrefix;
    });
  };

  const handleCopy = (msg: ChatMessage) => {
    navigator.clipboard?.writeText(msg.content).catch(() => undefined);
    setCopiedId(msg.id);
    haptics.success();
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const renderPromptLibrary = (isSheet = false) => (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 pb-3">
        <div>
          <div className="flex items-center gap-1.5">
            <BookOpen className="h-4 w-4 text-[#008751] dark:text-emerald-400" />
            <h3 className="font-editorial text-sm font-bold text-slate-950 dark:text-white">
              {isHausaUi ? `Tambayoyi ${allPrompts.length} Da Aka Shirya` : `${allPrompts.length} Pre-Built Prompts`}
            </h3>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {isHausaUi
              ? 'Latsa kowace tambaya don samun amsa kai-tsaye'
              : 'Tap any question for an instant source-cited answer'}
          </p>
        </div>
        {isSheet && (
          <button
            type="button"
            aria-label="Close prompt library"
            onClick={() => setMobilePromptsOpen(false)}
            className="touch-press flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Prompt Search */}
      <div className="relative mb-2.5">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        <input
          id="ai-prompt-search"
          name="aiPromptSearch"
          aria-label="Search pre-built AI prompts"
          type="text"
          value={promptSearch}
          onChange={(e) => {
            setPromptSearch(e.target.value);
            setVisiblePromptsCount(PROMPT_BATCH_SIZE);
          }}
          placeholder={isHausaUi ? 'Nemo LGA, aiki, ko tambaya...' : 'Search 114+ prompts (e.g. Daura, Zobe, 2027)...'}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-8 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#008751] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-[#161922] dark:text-white"
        />
        {promptSearch && (
          <button
            type="button"
            aria-label="Clear prompt search"
            onClick={() => setPromptSearch('')}
            className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Category Filter Pills */}
      <div className="no-scrollbar mb-3 flex gap-1.5 overflow-x-auto pb-1">
        {SMART_PROMPT_CATEGORIES.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                haptics.tap();
                setSelectedCategory(cat.id);
                setVisiblePromptsCount(PROMPT_BATCH_SIZE);
              }}
              className={`touch-press shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition ${
                active
                  ? 'bg-[#008751] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/[0.06] dark:text-slate-300'
              }`}
            >
              {isHausaUi ? cat.labelHa : cat.labelEn}
            </button>
          );
        })}
      </div>

      {/* Prompt List */}
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-0.5">
        {visiblePrompts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
            No matching prompts. Type your own question directly in the chat box!
          </div>
        ) : (
          visiblePrompts.map((p: SmartPromptItem) => (
            <button
              key={p.id}
              type="button"
              onClick={() => sendMessage(isHausaUi ? p.ha : p.en, p.id)}
              className="touch-press group w-full rounded-xl border border-slate-200/80 bg-white p-2.5 text-left transition hover:border-[#008751]/50 hover:bg-emerald-50/40 dark:border-white/[0.07] dark:bg-[#161922]/80 dark:hover:border-emerald-500/40 dark:hover:bg-white/[0.06]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-num rounded-md bg-emerald-500/12 px-1.5 py-0.5 text-[9.5px] font-bold text-[#006b3f] dark:text-emerald-300">
                  {p.tag}
                </span>
                <span className="text-[10px] text-slate-400 group-hover:text-[#008751] dark:group-hover:text-emerald-400">
                  Ask →
                </span>
              </div>
              <div className="mt-1 line-clamp-2 text-[11.5px] font-medium leading-snug text-slate-800 dark:text-slate-200">
                {isHausaUi ? p.ha : p.en}
              </div>
            </button>
          ))
        )}

        {/* Load More Prompts Button */}
        {visiblePromptsCount < filteredPrompts.length && (
          <div className="flex items-center gap-2 pt-1 pb-2">
            <button
              type="button"
              onClick={() => {
                haptics.tap();
                setVisiblePromptsCount((c) => c + PROMPT_BATCH_SIZE);
              }}
              className="touch-press flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 py-2 text-xs font-bold text-[#006b3f] hover:bg-emerald-500/20 dark:text-emerald-300"
            >
              <ChevronDown className="h-3.5 w-3.5" />
              <span>
                Load More (+{Math.min(PROMPT_BATCH_SIZE, filteredPrompts.length - visiblePromptsCount)} ·{' '}
                {filteredPrompts.length - visiblePromptsCount} left)
              </span>
            </button>
          </div>
        )}
      </div>

      <div className="mt-2 border-t border-slate-200/70 pt-2 text-center text-[10.5px] text-slate-500 dark:border-white/[0.06] dark:text-slate-400">
        Showing {visiblePrompts.length} of {filteredPrompts.length} verified prompts
      </div>
    </div>
  );

  return (
    <div className="animate-tab-in flex h-[calc(100dvh-134px)] flex-col gap-4 sm:h-[calc(100dvh-148px)] xl:h-[calc(100vh-120px)] xl:flex-row">
      {/* DESKTOP LEFT SIDEBAR: 114+ Pre-Built Prompts with Load More */}
      <aside className="civic-card hidden w-[340px] shrink-0 flex-col overflow-hidden rounded-2xl p-4 xl:flex">
        {renderPromptLibrary(false)}
      </aside>

      {/* MAIN CHATGPT-STYLE CONVERSATION WORKSPACE */}
      <section className="civic-card relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl">
        {/* Clean Minimal ChatGPT Top Bar (Single Calm Row on 320px+ Phones) */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 bg-white/90 px-3 py-2 backdrop-blur-md sm:px-5 sm:py-2.5 dark:border-white/[0.08] dark:bg-[#111318]/90">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#008751] text-white shadow-xs sm:h-8 sm:w-8 sm:rounded-xl">
              <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-editorial truncate text-[13px] font-bold text-slate-950 sm:text-sm dark:text-white">
                  KudinKatsina AI
                </span>
                <span className="hidden items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-[#006b3f] sm:inline-flex dark:text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {geminiOnline ? 'Gemini Live' : 'Smart Verified AI'}
                </span>
              </div>
              <div className="hidden text-[10.5px] text-slate-500 sm:block dark:text-slate-400">
                25 Primary Sources · 34 LGAs · 26 Projects · Hausa &amp; English
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {/* Mobile / Tablet 114+ Prompts Drawer Trigger */}
            <button
              type="button"
              onClick={() => {
                haptics.select();
                setMobilePromptsOpen(true);
              }}
              className="touch-press inline-flex items-center gap-1 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-2 py-1 text-[11px] font-bold text-[#006b3f] sm:px-2.5 sm:py-1.5 xl:hidden dark:text-emerald-300"
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              <span>{allPrompts.length}</span>
              <span className="hidden sm:inline">Prompts</span>
            </button>

            {/* Compact Language Switcher */}
            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100/80 p-0.5 text-[10px] sm:text-[10.5px] dark:border-white/10 dark:bg-white/[0.05]">
              {(
                [
                  ['auto', 'Auto'],
                  ['en', 'EN'],
                  ['ha', 'HA'],
                ] as const
              ).map(([code, lbl]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    haptics.tap();
                    setLang(code);
                  }}
                  className={`rounded-lg px-1.5 py-1 font-semibold transition sm:px-2 ${
                    lang === code
                      ? 'bg-white text-slate-950 shadow-xs dark:bg-white/15 dark:text-white'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            {/* Optional Gemini Key Button */}
            <button
              type="button"
              title="Optional Gemini API Key"
              onClick={() => {
                haptics.tap();
                setShowKeyPanel((v) => !v);
              }}
              className={`touch-press hidden h-8 w-8 items-center justify-center rounded-xl border transition sm:flex ${
                showKeyPanel || sessionApiKey
                  ? 'border-[#008751] bg-emerald-500/15 text-[#006b3f] dark:text-emerald-300'
                  : 'border-slate-200 bg-white text-slate-500 hover:text-slate-900 dark:border-white/10 dark:bg-white/5 dark:text-slate-400'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" />
            </button>

            {/* New Chat Button */}
            {messages.length > 0 && (
              <button
                type="button"
                title="New chat"
                onClick={() => {
                  haptics.tap();
                  setMessages([]);
                }}
                className="touch-press inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 sm:px-2.5 sm:py-1.5 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
              >
                <MessageSquarePlus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">New</span>
              </button>
            )}
          </div>
        </div>

        {/* Optional Collapsible Gemini API Key Bar */}
        {showKeyPanel && (
          <div className="border-b border-emerald-500/20 bg-emerald-50/70 px-4 py-2.5 text-xs dark:bg-[#161922]">
            <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Optional Gemini API Key (session only):
              </span>
              <input
                id="ai-session-api-key"
                name="sessionApiKey"
                aria-label="Optional Gemini API Key"
                autoComplete="off"
                type="password"
                value={sessionApiKey}
                onChange={(e) => handleSaveKey(e.target.value)}
                placeholder="Paste AIza... key (optional — Smart Verified AI works offline too)"
                className="min-w-[200px] flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#008751] focus:outline-none dark:border-white/10 dark:bg-[#0c0e13] dark:text-white"
              />
              <button
                type="button"
                onClick={() => setShowKeyPanel(false)}
                className="rounded-lg bg-[#008751] px-2.5 py-1.5 text-[11px] font-bold text-white"
              >
                Done
              </button>
            </div>
          </div>
        )}

        {/* CHAT STREAM OR CHATGPT GREETING SCREEN */}
        <div className="flex-1 overflow-y-auto px-3.5 py-5 sm:px-6">
          {messages.length === 0 ? (
            <div className="mx-auto flex max-w-2xl flex-col items-center justify-center py-4 sm:py-8">
              {/* Subtle Editorial Atmospheric Banner */}
              <div className="relative mb-5 w-full overflow-hidden rounded-2xl border border-emerald-500/25 bg-[#042016] p-5 text-center text-white shadow-sm">
                <img
                  src={SITE_VISUALS.transparencyBg}
                  alt="KudinKatsina AI civic ledger background"
                  loading="lazy"
                  decoding="async"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-40"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#031710]/80 to-[#042419]/92" />
                <div className="relative z-10 flex flex-col items-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#008751] text-white shadow-md ring-4 ring-emerald-400/20">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <h2 className="font-editorial text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                    {isHausaUi
                      ? 'Me Kake So Ka Tambaya Kan Kuɗin Katsina?'
                      : 'Ask Anything About Katsina’s Audited Public Ledger'}
                  </h2>
                  <p className="mt-1.5 max-w-lg text-xs text-emerald-100/85 sm:text-[13px]">
                    {isHausaUi
                      ? 'Tambaya cikin Hausa ko Turanci kan kowace ƙaramar hukuma 34, ayyuka 26, tsaro, ko zaɓen 2027 — yana aiki ko ba tare da Gemini API ba.'
                      : 'Ask in English or Hausa about any of the 34 LGAs, 26 capital projects, security spend, executive travel, or the 2027 election — powered by verified public records even offline.'}
                  </p>
                </div>
              </div>

              {/* 4 ChatGPT-Style Starter Prompt Cards */}
              <div className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
                {starterCards.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => sendMessage(isHausaUi ? p.ha : p.en, p.id)}
                    className="civic-card civic-card-interactive touch-press flex flex-col justify-between rounded-2xl p-3.5 text-left"
                  >
                    <span className="font-mono-num inline-block w-fit rounded-md bg-emerald-500/12 px-2 py-0.5 text-[10px] font-bold text-[#006b3f] dark:text-emerald-300">
                      {p.tag}
                    </span>
                    <div className="mt-2 text-xs font-semibold leading-snug text-slate-800 dark:text-slate-100">
                      {isHausaUi ? p.ha : p.en}
                    </div>
                  </button>
                ))}
              </div>

              {/* Mobile quick trigger to explore all 114+ prompts */}
              <button
                type="button"
                onClick={() => {
                  haptics.select();
                  setMobilePromptsOpen(true);
                }}
                className="touch-press mt-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-[#006b3f] xl:hidden dark:text-emerald-300"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>
                  {isHausaUi
                    ? `Duba Duka Tambayoyi ${allPrompts.length} →`
                    : `Browse All ${allPrompts.length} Pre-Built Prompts →`}
                </span>
              </button>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-6">
              {messages.map((msg, idx) => {
                const isMsgStreaming = streamingId === msg.id;
                const displayContent = isMsgStreaming
                  ? msg.content.slice(0, streamedLen)
                  : msg.content;
                return (
                <div key={msg.id} className="animate-msg-in">
                  {msg.role === 'user' ? (
                    <div className="flex justify-end">
                      <div className="max-w-[85%] rounded-3xl rounded-br-md bg-[#008751] px-4 py-2.5 text-[13.5px] font-medium leading-relaxed text-white shadow-xs sm:max-w-[75%]">
                        {msg.content}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-[#008751] ring-1 ring-emerald-500/30 dark:text-emerald-400">
                        <Sparkles className={`h-4 w-4 ${isMsgStreaming ? 'animate-pulse' : ''}`} />
                      </div>
                      <div className="min-w-0 flex-1 space-y-2.5">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="font-bold text-slate-900 dark:text-white">KudinKatsina AI</span>
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-white/[0.07] dark:text-slate-300">
                            {msg.modelName || 'Verified Smart Ledger AI'}
                          </span>
                          <span>{msg.timestamp}</span>
                        </div>

                        <SafeMarkdown text={displayContent} isStreaming={isMsgStreaming} />

                        {!isMsgStreaming && msg.sourceIds && msg.sourceIds.length > 0 && (
                          <div className="animate-msg-in pt-1">
                            <SourcePills ids={msg.sourceIds} compact />
                          </div>
                        )}

                        {/* ChatGPT-style Subtle Action Row */}
                        {!isMsgStreaming && (
                          <div className="animate-msg-in flex flex-wrap items-center gap-2 pt-0.5">
                            <button
                              type="button"
                              onClick={() => handleCopy(msg)}
                              className="touch-press inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleTranslateMessage(msg, idx)}
                              className="touch-press inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
                            >
                              <Languages className="h-3.5 w-3.5" />
                              <span>{msg.resolvedLang === 'ha' ? 'Translate to English' : 'Fassara zuwa Hausa'}</span>
                            </button>
                          </div>
                        )}

                        {/* Follow-up Suggestions on latest assistant message */}
                        {!isMsgStreaming && idx === messages.length - 1 && msg.followUps && msg.followUps.length > 0 && (
                          <div className="animate-msg-in flex flex-wrap gap-1.5 pt-2">
                            {msg.followUps.map((fu) => (
                              <button
                                key={fu}
                                type="button"
                                onClick={() => sendMessage(fu)}
                                className="touch-press rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-medium text-slate-700 transition hover:border-[#008751] hover:bg-emerald-50/60 hover:text-[#006b3f] dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:border-emerald-400/50"
                              >
                                {fu}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                );
              })}

              {isSending && (
                <div className="animate-msg-in flex items-center gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-[#008751] ring-1 ring-emerald-500/30 dark:text-emerald-400">
                    <Sparkles className="h-4 w-4 animate-pulse" />
                  </div>
                  <div className="flex items-center gap-2 rounded-2xl border border-slate-200/80 bg-slate-50 px-3.5 py-2 dark:border-white/10 dark:bg-white/[0.04]">
                    <div className="flex items-center gap-1">
                      <span className="animate-typing-dot h-1.5 w-1.5 rounded-full bg-[#008751] dark:bg-emerald-400" style={{ animationDelay: '0ms' }} />
                      <span className="animate-typing-dot h-1.5 w-1.5 rounded-full bg-[#008751] dark:bg-emerald-400" style={{ animationDelay: '160ms' }} />
                      <span className="animate-typing-dot h-1.5 w-1.5 rounded-full bg-[#008751] dark:bg-emerald-400" style={{ animationDelay: '320ms' }} />
                    </div>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {isHausaUi ? 'Ana binciken bayanan KudinKatsina...' : 'Analyzing verified Katsina ledger...'}
                    </span>
                  </div>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>
          )}
        </div>

        {/* FLOATING CHATGPT-STYLE COMPOSER */}
        <div className="border-t border-slate-200/80 bg-white/95 px-3 py-3 backdrop-blur-md sm:px-5 dark:border-white/[0.08] dark:bg-[#111318]/95">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="mx-auto max-w-3xl"
          >
            <div className="flex items-end gap-2 rounded-3xl border border-slate-300 bg-slate-50/90 px-3.5 py-2 shadow-xs transition focus-within:border-[#008751] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#008751]/15 dark:border-white/15 dark:bg-[#181b23] dark:focus-within:border-emerald-400 dark:focus-within:bg-[#1a1e28]">
              <textarea
                id="ai-chat-composer"
                name="aiChatPrompt"
                aria-label="Ask KudinKatsina AI"
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage(input);
                  }
                }}
                placeholder={
                  isHausaUi
                    ? 'Tambayi KudinKatsina AI (misali: Daura LGA)...'
                    : 'Ask KudinKatsina AI anything...'
                }
                className="max-h-32 min-h-[36px] flex-1 resize-none bg-transparent py-1.5 text-[13.5px] text-slate-950 placeholder:text-slate-400 focus:outline-none dark:text-white"
              />
              {streamingId ? (
                <button
                  type="button"
                  onClick={stopStreaming}
                  aria-label="Stop generating"
                  title="Stop generating"
                  className="touch-press flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white transition hover:bg-slate-700 dark:bg-white dark:text-slate-950"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim() || isSending}
                  aria-label="Send message"
                  className="touch-press flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#008751] text-white transition hover:bg-[#006b3f] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowUp className="h-4.5 w-4.5" />
                </button>
              )}
            </div>
            <div className="mt-1.5 flex items-center justify-center gap-1.5 text-[10.5px] text-slate-400 dark:text-slate-500">
              <ShieldCheck className="h-3 w-3 text-[#008751] dark:text-emerald-400" />
              <span>
                Non-partisan civic AI · Grounded in 30 direct primary sources (SRC-01 to SRC-30) · Forensic Audit v3 · Works even without Gemini API key
              </span>
            </div>
          </form>
        </div>
      </section>

      {/* MOBILE / TABLET SLIDE-UP 114+ PROMPTS SHEET */}
      {mobilePromptsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pre-built prompts library"
          className="fixed inset-0 z-50 flex items-end bg-black/65 backdrop-blur-xs xl:hidden"
          onClick={() => setMobilePromptsOpen(false)}
        >
          <div
            className="animate-sheet-up flex h-[84vh] w-full flex-col rounded-t-3xl border-t border-slate-200 bg-white px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl dark:border-white/10 dark:bg-[#111318]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-2.5 h-1.5 w-11 rounded-full bg-slate-300 dark:bg-white/20" />
            {renderPromptLibrary(true)}
          </div>
        </div>
      )}
    </div>
  );
};
