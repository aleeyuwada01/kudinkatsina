import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  Download,
  KeyRound,
  Languages,
  Palette,
  Share2,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type { CartoonTopic } from '../data/cartoonScenarios';
import {
  getCartoonDeviceId,
  readLocalCartoonUsage,
  stampCartoonWithBranding,
  writeLocalCartoonUsage,
} from '../utils/cartoonWatermark';
import { SourcePills } from '../components/SourcePills';
import { haptics } from '../utils/haptics';
import { trackEvent } from '../utils/tracker';

interface GeneratedCartoon {
  id: string;
  brandedDataUrl: string;
  titleEn: string;
  titleHa: string;
  statBadge: string;
  sourceIds: string[];
  lang: 'en' | 'ha';
  createdAt: string;
}

const TOPICS: { id: CartoonTopic; labelEn: string; labelHa: string }[] = [
  { id: 'random', labelEn: 'Surprise Me', labelHa: 'Bazuwa' },
  { id: 'lgas', labelEn: '34 LGAs (0/34)', labelHa: 'LGAs 34 (0/34)' },
  { id: 'water', labelEn: 'Water vs Catering', labelHa: 'Ruwa vs Abinci' },
  { id: 'receipts', labelEn: '₦595B Receipts (?)', labelHa: 'Rasit ₦595B (?)' },
  { id: 'roads', labelEn: 'Roads ₦/km', labelHa: 'Farashin Titi' },
  { id: 'security', labelEn: 'Security', labelHa: 'Tsaro' },
  { id: 'ballot', labelEn: '2027 Ballot', labelHa: 'Zaɓen 2027' },
];

export const CivicCartoonsTab: React.FC = () => {
  const [lang, setLang] = useState<'en' | 'ha'>('en');
  const [topic, setTopic] = useState<CartoonTopic>('random');
  const [loading, setLoading] = useState(false);
  const [statusLoading, setStatusLoading] = useState(true);
  const [geminiConfigured, setGeminiConfigured] = useState(true);
  const [quotaExhausted, setQuotaExhausted] = useState(false);
  const [remainingToday, setRemainingToday] = useState<number>(() => {
    const u = readLocalCartoonUsage();
    return Math.max(0, 2 - u.count);
  });
  const [resetsAt, setResetsAt] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [customKey, setCustomKey] = useState('');
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [gallery, setGallery] = useState<GeneratedCartoon[]>([]);

  const isHa = lang === 'ha';
  const activeCartoon = gallery[0] ?? null;

  useEffect(() => {
    const deviceId = getCartoonDeviceId();
    fetch(`/api/generate-cartoon?device_id=${encodeURIComponent(deviceId)}`)
      .then((r) => r.json())
      .then((j) => {
        if (j?.ok) {
          setGeminiConfigured(Boolean(j.geminiConfigured));
          setQuotaExhausted(Boolean(j.quotaExhausted));
          const localU = readLocalCartoonUsage();
          const serverRem = typeof j.remainingToday === 'number' ? j.remainingToday : 2;
          setRemainingToday(Math.min(serverRem, Math.max(0, 2 - localU.count)));
          if (j.resetsAt) setResetsAt(j.resetsAt);
        }
      })
      .catch(() => undefined)
      .finally(() => setStatusLoading(false));
  }, []);

  const canGenerate =
    !loading &&
    !quotaExhausted &&
    remainingToday > 0 &&
    (geminiConfigured || customKey.trim().length > 10);

  const handleGenerate = async () => {
    if (!canGenerate) return;
    haptics.tap();
    setLoading(true);
    setError(null);
    const deviceId = getCartoonDeviceId();

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (customKey.trim()) headers['x-gemini-api-key'] = customKey.trim();

      const resp = await fetch('/api/generate-cartoon', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          device_id: deviceId,
          topic,
          lang,
          exclude_id: activeCartoon?.id,
        }),
      });

      const json = await resp.json().catch(() => null);
      if (json?.resetsAt) setResetsAt(json.resetsAt);

      if (json?.quotaExhausted) {
        setQuotaExhausted(true);
        setRemainingToday(0);
        setError(
          isHa
            ? 'Iyakar kyautar Gemini ta yau ta cika. Za ta buɗe gobe da safe!'
            : 'Google’s daily free image quota has been reached. Generation is paused until tomorrow’s refill.'
        );
        return;
      }

      if (json?.deviceLimitReached) {
        setRemainingToday(0);
        writeLocalCartoonUsage(2);
        setError(
          isHa
            ? 'Ka riga ka ƙirƙiri katun 2 yau akan wannan wayar. Dawo gobe don ƙarin 2!'
            : 'You have used your 2 free cartoons for this device today. Come back tomorrow for 2 more!'
        );
        return;
      }

      if (!resp.ok || !json?.ok || !json?.imageDataUrl) {
        setError(json?.error || 'Could not generate cartoon right now. Please try again.');
        return;
      }

      const stamped = await stampCartoonWithBranding(json.imageDataUrl, {
        statBadge: json.scenario.statBadge,
        sourceIds: json.scenario.sourceIds,
        lang,
      });

      const usedNow = typeof json.usedToday === 'number' ? json.usedToday : 2 - Math.max(0, remainingToday - 1);
      writeLocalCartoonUsage(usedNow);
      setRemainingToday(Math.max(0, 2 - usedNow));

      const created: GeneratedCartoon = {
        id: `${json.scenario.id}-${Date.now()}`,
        brandedDataUrl: stamped,
        titleEn: json.scenario.titleEn,
        titleHa: json.scenario.titleHa,
        statBadge: json.scenario.statBadge,
        sourceIds: json.scenario.sourceIds,
        lang,
        createdAt: new Date().toISOString(),
      };
      setGallery((prev) => [created, ...prev]);
      haptics.success();
      trackEvent('card_download', 'cartoons', `Generated Cartoon: ${json.scenario.titleEn}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error generating cartoon.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = (item: GeneratedCartoon) => {
    haptics.success();
    const a = document.createElement('a');
    a.href = item.brandedDataUrl;
    a.download = `kudinkatsina_cartoon_${item.id}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    trackEvent('card_download', 'cartoons', `Downloaded Cartoon: ${item.titleEn}`);
  };

  const handleShare = async (item: GeneratedCartoon) => {
    haptics.tap();
    const caption = `${isHa ? item.titleHa : item.titleEn} (${item.statBadge}) — Verified on www.kudinkasina.com.ng`;
    try {
      const res = await fetch(item.brandedDataUrl);
      const blob = await res.blob();
      const file = new File([blob], `kudinkatsina_cartoon_${item.id}.png`, { type: 'image/png' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title: item.titleEn, text: caption, files: [file] });
        trackEvent('card_share', 'cartoons', `Shared Cartoon: ${item.titleEn}`);
        return;
      }
    } catch {
      // Fallback to download + WhatsApp
    }
    handleDownload(item);
    window.open(`https://wa.me/?text=${encodeURIComponent(caption)}`, '_blank', 'noopener,noreferrer');
    trackEvent('card_share', 'cartoons', `WhatsApp Cartoon: ${item.titleEn}`);
  };

  return (
    <div className="animate-tab-in space-y-5">
      {/* Studio Header */}
      <section className="civic-card relative overflow-hidden rounded-2xl p-4 sm:p-6">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#008751] via-amber-400 to-[#b45309]" />
        <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10.5px] font-bold text-amber-800 dark:text-amber-300">
              <Palette className="h-3.5 w-3.5" />
              <span>{isHa ? 'Katun ɗin Wayar da Kai · Gemini AI' : 'Editorial Caricature Studio · Gemini AI'}</span>
            </div>
            <h1 className="font-editorial mt-1.5 text-xl font-extrabold text-slate-950 sm:text-2xl dark:text-white">
              {isHa
                ? 'Ƙirƙiri Katun ɗin Gaskiyar Kuɗin Katsina (Kyauta 2/Rana)'
                : 'Generate Katsina Civic Editorial Cartoons (2 Free / Day)'}
            </h1>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {isHa
                ? 'Danna maɓalli ɗaya don ƙirƙirar katun mai ban dariya da sahihan bayanan Jihar Katsina (₦2.10T, LGAs 34, ruwa, tituna) — tare da tambarin www.kudinkasina.com.ng.'
                : 'One click creates an original Northern Nigerian hand-inked editorial caricature backed by KudinKatsina’s verified 25 primary sources — stamped with www.kudinkasina.com.ng.'}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <span
              className={`font-mono-num inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold ${
                quotaExhausted || remainingToday === 0
                  ? 'border-rose-400/40 bg-rose-500/12 text-rose-700 dark:text-rose-300'
                  : 'border-emerald-500/40 bg-emerald-500/12 text-[#006b3f] dark:text-emerald-300'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {statusLoading ? '…' : `${remainingToday} / 2 left today`}
            </span>

            <button
              type="button"
              onClick={() => {
                haptics.tap();
                setLang((l) => (l === 'en' ? 'ha' : 'en'));
              }}
              className="touch-press inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
            >
              <Languages className="h-3.5 w-3.5" />
              <span>{isHa ? 'English' : 'Hausa'}</span>
            </button>
          </div>
        </div>

        {/* Topic Selector Pills */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          {TOPICS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                haptics.tap();
                setTopic(t.id);
              }}
              className={`touch-press rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${
                topic === t.id
                  ? 'border-[#008751] bg-[#008751] text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-amber-400 dark:border-white/10 dark:bg-[#111318] dark:text-slate-300'
              }`}
            >
              {isHa ? t.labelHa : t.labelEn}
            </button>
          ))}
        </div>

        {/* Quota Exhausted / API Key Notice */}
        {quotaExhausted && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/12 p-3 text-xs font-semibold text-amber-900 dark:text-amber-200">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              {isHa
                ? 'Iyakar kyautar Gemini ta yau ta cika. Za ta dawo gobe da ƙarfe 01:00 AM WAT.'
                : 'Today’s free Google Gemini image quota is exhausted. Cartoon generation is paused and will refill automatically tomorrow at 00:00 UTC (01:00 AM WAT).'}
              {resetsAt ? ` (${new Date(resetsAt).toUTCString()})` : ''}
            </div>
          </div>
        )}

        {!geminiConfigured && !quotaExhausted && (
          <div className="mt-4 rounded-xl border border-sky-500/30 bg-sky-500/10 p-3 text-xs text-sky-900 dark:text-sky-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">
                Server Gemini key is pending setup — you can optionally paste a free Google AI Studio key below to test now:
              </span>
              <button
                type="button"
                onClick={() => setShowKeyInput((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1 text-[11px] font-bold text-white"
              >
                <KeyRound className="h-3 w-3" /> {showKeyInput ? 'Hide Key' : 'Enter Key'}
              </button>
            </div>
            {showKeyInput && (
              <input
                type="password"
                value={customKey}
                onChange={(e) => setCustomKey(e.target.value)}
                placeholder="AIza..."
                className="mt-2 w-full rounded-xl border border-sky-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-[#111318] dark:text-white"
              />
            )}
          </div>
        )}

        {/* Primary Generate CTA */}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={!canGenerate}
            onClick={handleGenerate}
            className="touch-press inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#008751] via-emerald-600 to-amber-600 px-5 py-3 text-xs font-extrabold text-white shadow-md transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
          >
            <Wand2 className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>
              {loading
                ? isHa
                  ? 'Ana Zana Katun ɗin Katsina…'
                  : 'Drawing Katsina Editorial Cartoon…'
                : quotaExhausted
                  ? isHa
                    ? 'An Dakata Har Gobe'
                    : 'Paused Until Tomorrow’s Refill'
                  : remainingToday === 0
                    ? isHa
                      ? 'Iyakar Yau Ta Cika (2/2)'
                      : 'Daily Limit Reached (2/2)'
                    : isHa
                      ? 'Ƙirƙiri Sabon Katun (Kyauta)'
                      : 'Generate Random Katsina Cartoon'}
            </span>
          </button>

          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {isHa
              ? 'Iyaka: Katun 2 a rana ga kowace na’ura · Tushen OSINT 25'
              : 'Limit: 2 creations/device/day · Grounded in 25 verified Katsina sources'}
          </span>
        </div>

        {error && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {/* Active Generated Cartoon Stage */}
      {loading && (
        <div className="civic-card flex flex-col items-center justify-center gap-3 rounded-2xl p-8 text-center">
          <div className="h-10 w-10 animate-spin rounded-full border-3 border-emerald-500/25 border-t-[#008751]" />
          <div className="font-editorial text-sm font-bold text-slate-900 dark:text-white">
            {isHa ? 'Gemini yana zana katun ɗin al’adar Katsina…' : 'Inking your Katsina editorial caricature with Gemini…'}
          </div>
          <div className="shimmer-box h-52 w-full max-w-lg rounded-2xl" />
        </div>
      )}

      {!loading && activeCartoon && (
        <section className="civic-card overflow-hidden rounded-2xl p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-mono-num rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10.5px] font-bold text-[#006b3f] dark:text-emerald-300">
                {activeCartoon.statBadge}
              </span>
              <h2 className="font-editorial mt-1 text-lg font-extrabold text-slate-950 dark:text-white">
                {isHa ? activeCartoon.titleHa : activeCartoon.titleEn}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleDownload(activeCartoon)}
                className="touch-press inline-flex items-center gap-1.5 rounded-xl bg-[#008751] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#006b3f]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download PNG</span>
              </button>
              <button
                type="button"
                onClick={() => handleShare(activeCartoon)}
                className="touch-press inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>Share WhatsApp</span>
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 dark:border-white/10">
            <img
              src={activeCartoon.brandedDataUrl}
              alt={activeCartoon.titleEn}
              className="mx-auto max-h-[620px] w-full object-contain"
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <SourcePills ids={activeCartoon.sourceIds} compact />
            <span className="font-mono-num text-[10.5px] text-slate-500">
              Stamped with www.kudinkasina.com.ng
            </span>
          </div>
        </section>
      )}
    </div>
  );
};

export default CivicCartoonsTab;
