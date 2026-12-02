import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  Download,
  Image as ImageIcon,
  Languages,
  Moon,
  Palette,
  Share2,
  Shuffle,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { CARTOON_SCENARIOS, type CartoonTopic } from '../data/cartoonScenarios';
import {
  getCartoonDeviceId,
  readLocalCartoonUsage,
  stampCartoonWithBranding,
  writeLocalCartoonUsage,
} from '../utils/cartoonWatermark';
import { SourcePills } from '../components/SourcePills';
import { haptics } from '../utils/haptics';
import { trackEvent } from '../utils/tracker';

interface DisplayCartoon {
  id: string;
  imageSrc: string;
  cleanImageSrc: string;
  alreadyBranded?: boolean;
  titleEn: string;
  titleHa: string;
  bubble1Ha?: string;
  bubble2Ha?: string;
  statBadge: string;
  sourceIds: string[];
  lang: 'en' | 'ha';
  isLiveAi?: boolean;
}

const TOPICS: { id: CartoonTopic; labelEn: string; labelHa: string }[] = [
  { id: 'random', labelEn: 'All (10)', labelHa: 'Duka (10)' },
  { id: 'lgas', labelEn: '34 LGAs (0/34)', labelHa: 'LGAs 34 (0/34)' },
  { id: 'water', labelEn: 'Water vs Catering', labelHa: 'Ruwa vs Abinci' },
  { id: 'receipts', labelEn: '₦143.97B Gap & Debt', labelHa: 'Bambanci & Bashi' },
  { id: 'roads', labelEn: 'Roads ₦/km', labelHa: 'Farashin Titi' },
  { id: 'security', labelEn: 'Security', labelHa: 'Tsaro' },
  { id: 'ballot', labelEn: '2027 Ballot', labelHa: 'Zaɓen 2027' },
];

export const CivicCartoonsTab: React.FC = () => {
  const [lang, setLang] = useState<'en' | 'ha'>('en');
  const [topic, setTopic] = useState<CartoonTopic>('random');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [includeFooter, setIncludeFooter] = useState(true);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [geminiConfigured, setGeminiConfigured] = useState(false);
  const [quotaExhausted, setQuotaExhausted] = useState(false);
  const [remainingToday, setRemainingToday] = useState<number>(() => {
    const u = readLocalCartoonUsage();
    return Math.max(0, 2 - u.count);
  });
  const [resetsAt, setResetsAt] = useState<string>('');
  const [countdown, setCountdown] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [aiGallery, setAiGallery] = useState<DisplayCartoon[]>([]);

  const isHa = lang === 'ha';

  const refreshStudioStatus = useCallback(() => {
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
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    refreshStudioStatus();
  }, [refreshStudioStatus]);

  // Live countdown to refill — ticks when studio resting and auto-refreshes once midnight hits
  useEffect(() => {
    if (!quotaExhausted && remainingToday > 0) {
      setCountdown('');
      return;
    }
    const getTarget = () => {
      if (resetsAt) return new Date(resetsAt).getTime();
      const d = new Date();
      d.setUTCHours(24, 0, 0, 0);
      return d.getTime();
    };
    let refreshedAfterReset = false;
    const tick = () => {
      const diff = getTarget() - Date.now();
      if (diff <= 0) {
        setCountdown('00:00:00');
        if (!refreshedAfterReset) {
          refreshedAfterReset = true;
          refreshStudioStatus();
        }
        return;
      }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setCountdown(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [quotaExhausted, remainingToday, resetsAt, refreshStudioStatus]);

  const filteredScenarios = useMemo(
    () => (topic === 'random' ? CARTOON_SCENARIOS : CARTOON_SCENARIOS.filter((s) => s.topic === topic)),
    [topic]
  );

  // Reset selection index whenever topic changes to avoid out-of-bounds
  useEffect(() => {
    setSelectedIdx(0);
  }, [topic]);

  // High-resolution illustrated Northern Nigerian editorial cartoons (generated directly from our reference art)
  const illustratedCartoons = useMemo<DisplayCartoon[]>(
    () =>
      filteredScenarios.map((sc) => ({
        id: sc.id,
        imageSrc: sc.imageUrl,
        cleanImageSrc: sc.imageUrl,
        alreadyBranded: false,
        titleEn: sc.titleEn,
        titleHa: sc.titleHa,
        bubble1Ha: sc.bubble1Ha,
        bubble2Ha: sc.bubble2Ha,
        statBadge: sc.statBadge,
        sourceIds: sc.sourceIds,
        lang,
      })),
    [filteredScenarios, lang]
  );

  const allCartoons = useMemo(() => [...aiGallery, ...illustratedCartoons], [aiGallery, illustratedCartoons]);
  const activeCartoon = allCartoons[Math.min(selectedIdx, Math.max(0, allCartoons.length - 1))] ?? null;

  const canGenerateLiveAi = geminiConfigured && !loading && !quotaExhausted && remainingToday > 0;

  const handleGenerateLiveAi = async () => {
    if (!canGenerateLiveAi) return;
    haptics.tap();
    setLoading(true);
    setError(null);
    const deviceId = getCartoonDeviceId();

    try {
      const resp = await fetch('/api/generate-cartoon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
        return;
      }

      if (json?.deviceLimitReached) {
        setRemainingToday(0);
        writeLocalCartoonUsage(2);
        return;
      }

      if (!resp.ok || !json?.ok || !json?.imageDataUrl) {
        setError(json?.error || 'Could not generate AI cartoon right now.');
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

      const created: DisplayCartoon = {
        id: `ai-${json.scenario.id}-${Date.now()}`,
        imageSrc: stamped,
        cleanImageSrc: json.imageDataUrl,
        alreadyBranded: true,
        titleEn: json.scenario.titleEn,
        titleHa: json.scenario.titleHa,
        statBadge: json.scenario.statBadge,
        sourceIds: json.scenario.sourceIds,
        lang,
        isLiveAi: true,
      };
      setAiGallery((prev) => [created, ...prev]);
      setSelectedIdx(0);
      haptics.success();
      trackEvent('cartoon_generate', 'cartoons', `AI Cartoon: ${json.scenario.titleEn}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error.');
    } finally {
      setLoading(false);
    }
  };

  const handleShuffle = () => {
    haptics.select();
    if (allCartoons.length <= 1) return;
    let next = Math.floor(Math.random() * allCartoons.length);
    if (next === selectedIdx) next = (selectedIdx + 1) % allCartoons.length;
    setSelectedIdx(next);
  };

  const getExportDataUrl = async (item: DisplayCartoon, withFooter: boolean): Promise<string> => {
    if (!withFooter) {
      return stampCartoonWithBranding(item.cleanImageSrc, {
        statBadge: item.statBadge,
        sourceIds: item.sourceIds,
        lang,
        includeFooter: false,
      });
    }
    if (item.alreadyBranded) return item.imageSrc;
    return stampCartoonWithBranding(item.cleanImageSrc, {
      statBadge: item.statBadge,
      sourceIds: item.sourceIds,
      lang,
      includeFooter: true,
    });
  };

  const handleDownload = async (item: DisplayCartoon, withFooter: boolean) => {
    haptics.success();
    setDownloading(true);
    try {
      const exportUrl = await getExportDataUrl(item, withFooter);
      const suffix = withFooter ? '' : '_clean';
      const a = document.createElement('a');
      a.href = exportUrl;
      a.download = `kudinkatsina_cartoon_${item.id}${suffix}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      trackEvent(
        'card_download',
        'cartoons',
        `Downloaded Cartoon (${withFooter ? 'branded' : 'clean'}): ${item.titleEn}`
      );
    } finally {
      setDownloading(false);
    }
  };

  const handleShare = async (item: DisplayCartoon) => {
    haptics.tap();
    setDownloading(true);
    const caption = `${isHa ? item.titleHa : item.titleEn} (${item.statBadge}) — Verified on https://kudinkatsina.vercel.app`;
    try {
      const exportUrl = await getExportDataUrl(item, includeFooter);
      const suffix = includeFooter ? '' : '_clean';
      const res = await fetch(exportUrl);
      const blob = await res.blob();
      const file = new File([blob], `kudinkatsina_cartoon_${item.id}${suffix}.png`, { type: 'image/png' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title: item.titleEn, text: caption, files: [file] });
        trackEvent('card_share', 'cartoons', `Shared Cartoon: ${item.titleEn}`);
        return;
      }
      const a = document.createElement('a');
      a.href = exportUrl;
      a.download = `kudinkatsina_cartoon_${item.id}${suffix}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.open(`https://wa.me/?text=${encodeURIComponent(caption)}`, '_blank', 'noopener,noreferrer');
      trackEvent('card_share', 'cartoons', `WhatsApp Cartoon: ${item.titleEn}`);
    } catch {
      window.open(`https://wa.me/?text=${encodeURIComponent(caption)}`, '_blank', 'noopener,noreferrer');
    } finally {
      setDownloading(false);
    }
  };

  const todayDisplay = useMemo(() => {
    const now = new Date();
    return `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
  }, []);

  return (
    <div className="animate-tab-in space-y-6">
      {/* Studio Header */}
      <section className="civic-card relative overflow-hidden rounded-3xl p-5 sm:p-7">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#008751] via-amber-400 to-[#b45309]" />
        <div className="flex flex-col gap-4 pt-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-extrabold text-amber-800 dark:text-amber-300">
              <Palette className="h-4 w-4" />
              <span>{isHa ? 'Katun ɗin Wayar da Kai · Katsina' : 'Katsina Editorial Caricature Studio'}</span>
            </div>
            <h1 className="font-editorial mt-2 text-2xl font-black text-slate-950 sm:text-3xl dark:text-white">
              {isHa
                ? 'Katun ɗin Gaskiyar Kuɗin Katsina (Kyauta Don Saukewa)'
                : 'Katsina Civic Editorial Cartoons — Ready to Download & Share'}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {isHa
                ? 'Duba, sauke, ko raba katun 10 masu wayar da kai kan kuɗin Jihar Katsina (₦1.25T kashewar Jiha, ₦2.09T shigowa, LGAs 34, ruwa, tituna) — tare da tambarin kudinkatsina.vercel.app.'
                : 'Browse, download, and share 10 hand-inked Northern Nigerian editorial caricatures grounded in KudinKatsina’s 30 verified primary sources — stamped with kudinkatsina.vercel.app on export.'}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleShuffle}
              className="touch-press inline-flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-2 text-xs font-extrabold text-amber-900 sm:text-sm dark:text-amber-300"
            >
              <Shuffle className="h-4 w-4" />
              <span>{isHa ? 'Wani Katun' : 'Random Cartoon'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                haptics.tap();
                setLang((l) => (l === 'en' ? 'ha' : 'en'));
              }}
              className="touch-press inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-extrabold text-slate-700 sm:text-sm dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
            >
              <Languages className="h-4 w-4" />
              <span>{isHa ? 'English' : 'Hausa'}</span>
            </button>
          </div>
        </div>

        {/* Topic Filter Pills */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {TOPICS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                haptics.tap();
                setTopic(t.id);
                setSelectedIdx(0);
              }}
              className={`touch-press rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                topic === t.id
                  ? 'border-[#008751] bg-[#008751] text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-amber-400 dark:border-white/10 dark:bg-[#111318] dark:text-slate-200'
              }`}
            >
              {isHa ? t.labelHa : t.labelEn}
            </button>
          ))}
        </div>

        {/* Live Gemini Custom AI Generator Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-50/70 p-3.5 dark:bg-emerald-500/10">
          {geminiConfigured ? (
            <>
              <button
                type="button"
                disabled={!canGenerateLiveAi}
                onClick={handleGenerateLiveAi}
                className="touch-press inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#008751] via-emerald-600 to-amber-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
              >
                <Wand2 className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                <span>
                  {loading
                    ? isHa ? 'Ana Zana Sabon Katun AI…' : 'Generating Custom AI Cartoon…'
                    : (quotaExhausted || remainingToday === 0)
                      ? isHa ? 'Dawo Gobe — Studio Yana Hutawa' : 'Studio Resting — Back Tomorrow'
                      : isHa ? 'Ƙirƙiri Sabon Katun da Gemini AI' : 'Generate Custom Gemini AI Cartoon'}
                </span>
              </button>
              {(quotaExhausted || remainingToday === 0) ? (
                <div className="flex items-center gap-2 rounded-xl border border-slate-200/60 bg-white/60 px-3 py-1.5 dark:border-white/10 dark:bg-white/5">
                  <Moon className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                  <span className="font-mono text-xs font-bold tabular-nums text-slate-500 dark:text-slate-400">
                    {countdown || '…'}
                  </span>
                </div>
              ) : (
                <span className="font-mono-num text-xs font-bold text-[#006b3f] dark:text-emerald-300">
                  {remainingToday}/2 {isHa ? 'da suka rage yau' : 'left today'}
                </span>
              )}
            </>
          ) : (
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 sm:text-sm dark:text-slate-200">
                <Sparkles className="h-4 w-4 text-amber-500" />
                <span>
                  {isHa
                    ? 'Ƙirƙirar Sabon Katun da Gemini AI (2 a rana) — Yana Zuwa Nan Ba Da Jimawa Ba!'
                    : 'Live Custom Gemini AI Cartoon Generator (2 free/day) — Coming Soon!'}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                <Clock className="h-3.5 w-3.5" /> Coming Soon
              </span>
            </div>
          )}
        </div>

        {error && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {/* Featured Active Editorial Cartoon Stage */}
      {activeCartoon && (
        <section className="civic-card overflow-hidden rounded-3xl p-4 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="font-mono-num rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-extrabold text-[#006b3f] dark:text-emerald-300">
                {activeCartoon.statBadge}
              </span>
              <h2 className="font-editorial mt-1.5 text-xl font-black text-slate-950 sm:text-2xl dark:text-white">
                {isHa ? activeCartoon.titleHa : activeCartoon.titleEn}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={downloading}
                onClick={() => void handleDownload(activeCartoon, true)}
                className="touch-press inline-flex items-center gap-2 rounded-xl bg-[#008751] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#006b3f] disabled:opacity-60 sm:text-sm"
              >
                <Download className="h-4 w-4" />
                <span>
                  {downloading
                    ? 'Preparing PNG…'
                    : isHa
                      ? 'Sauke da Tambarin Ƙasa'
                      : 'Download with Footer'}
                </span>
              </button>
              <button
                type="button"
                disabled={downloading}
                onClick={() => void handleDownload(activeCartoon, false)}
                className="touch-press inline-flex items-center gap-2 rounded-xl border-2 border-amber-400/70 bg-amber-50 px-4 py-2.5 text-xs font-extrabold text-amber-950 shadow-xs hover:bg-amber-100 disabled:opacity-60 sm:text-sm dark:border-amber-400/45 dark:bg-amber-500/15 dark:text-amber-200 dark:hover:bg-amber-500/25"
              >
                <ImageIcon className="h-4 w-4" />
                <span>{isHa ? 'Sauke Tsantsa (Babu Footer)' : 'Download Clean (No Footer)'}</span>
              </button>
              <button
                type="button"
                disabled={downloading}
                onClick={() => void handleShare(activeCartoon)}
                className="touch-press inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-extrabold text-slate-800 hover:border-[#008751] disabled:opacity-60 sm:text-sm dark:border-white/15 dark:bg-white/5 dark:text-white"
              >
                <Share2 className="h-4 w-4" />
                <span>Share WhatsApp</span>
              </button>
            </div>
          </div>

          {/* Live Preview Footer Toggle */}
          <div className="mx-auto mb-3 flex max-w-4xl flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {isHa ? 'Zaɓi yanayin hoton da kake so:' : 'Preview & WhatsApp export style:'}
            </span>
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1 text-xs font-bold dark:border-white/10 dark:bg-white/[0.05]">
              <button
                type="button"
                onClick={() => {
                  haptics.tap();
                  setIncludeFooter(true);
                }}
                className={`rounded-lg px-3 py-1 transition ${
                  includeFooter
                    ? 'bg-white text-slate-950 shadow-xs dark:bg-[#008751] dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {isHa ? 'Da Footer & Hadisi' : 'With Footer & Hadith'}
              </button>
              <button
                type="button"
                onClick={() => {
                  haptics.tap();
                  setIncludeFooter(false);
                }}
                className={`rounded-lg px-3 py-1 transition ${
                  !includeFooter
                    ? 'bg-white text-slate-950 shadow-xs dark:bg-amber-400 dark:text-slate-950'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {isHa ? 'Tsantsar Hoto (Babu Footer)' : 'Clean Image (No Footer)'}
              </button>
            </div>
          </div>

          {/* Crisp Newspaper Framed Editorial Cartoon Canvas */}
          <div className="mx-auto max-w-4xl overflow-hidden rounded-2xl border-2 border-slate-900 bg-white shadow-xl dark:border-white/15">
            <div className="relative bg-[#f7f4ec]">
              <img
                src={includeFooter ? activeCartoon.imageSrc : activeCartoon.cleanImageSrc}
                alt={activeCartoon.titleEn}
                className="mx-auto max-h-[680px] w-full object-contain"
              />

              {/* Signature Newspaper Vertical KudinKatsina Badge (ALWAYS kept on the cartoon panel!) */}
              {(!activeCartoon.alreadyBranded || !includeFooter) && (
                <div className="pointer-events-none absolute right-2.5 bottom-2.5 flex items-end gap-2">
                  <div className="rounded-md bg-white/92 px-2.5 py-1 text-right shadow-xs ring-1 ring-slate-900/15 backdrop-blur-xs">
                    <div className="font-mono-num text-[10.5px] font-extrabold text-slate-900">
                      kudinkatsina.vercel.app
                    </div>
                    <div className="font-mono-num text-[10px] font-bold text-[#006b3f]">{todayDisplay}</div>
                  </div>
                  <div className="flex h-28 w-7 items-center justify-center rounded-sm border-2 border-[#008751] bg-white shadow-xs">
                    <span className="[writing-mode:vertical-rl] font-editorial text-xs font-black tracking-wide text-[#006b3f]">
                      KudinKatsina
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Official KudinKatsina Emerald Footer Strip (hidden when No Footer is selected) */}
            {includeFooter && !activeCartoon.alreadyBranded && (
              <div className="border-t-4 border-t-[#008751] bg-[#041b14] px-4 py-3 text-white sm:px-6 sm:py-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-editorial text-sm font-black tracking-tight text-white sm:text-base">
                    kudinkatsina.vercel.app
                  </span>
                  <span className="font-mono-num text-xs font-bold text-emerald-300">
                    {activeCartoon.statBadge} · SOURCES: {activeCartoon.sourceIds.join(' · ')}
                  </span>
                </div>
                <p className="mt-1.5 border-t border-amber-400/25 pt-1.5 text-xs leading-relaxed text-amber-200 italic">
                  {isHa
                    ? '“Duk wanda ya ga abin ƙi a cikinku, to ya canza shi da hannunsa; idan bai iya ba, da harshensa; idan bai iya ba, da zuciyarsa — mafi raunin imani.” — Annabi Muhammad (ﷺ)'
                    : '“Whoever among you sees an evil, let him change it with his hand; if not, with his tongue; if not, with his heart — weakest of faith.” — Prophet Muhammad (ﷺ), Sahih Muslim 49'}
                </p>
              </div>
            )}
          </div>

          {/* Hausa Speech Bubble Translation Panel whenever user toggles Hausa */}
          {isHa && activeCartoon.bubble1Ha && activeCartoon.bubble2Ha && (
            <div className="mx-auto mt-3 grid max-w-4xl grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 text-xs font-bold text-slate-900 sm:text-sm dark:border-emerald-500/25 dark:bg-emerald-950/25 dark:text-emerald-100">
                <span className="mr-1.5 text-[#008751] dark:text-emerald-400">Hagu:</span>
                “{activeCartoon.bubble1Ha}”
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs font-bold text-slate-900 sm:text-sm dark:border-amber-500/25 dark:bg-amber-950/25 dark:text-amber-100">
                <span className="mr-1.5 text-amber-700 dark:text-amber-400">Dama:</span>
                “{activeCartoon.bubble2Ha}”
              </div>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <SourcePills ids={activeCartoon.sourceIds} compact />
            <span className="font-mono-num text-xs font-medium text-slate-500 dark:text-slate-400">
              {includeFooter
                ? 'Includes KudinKatsina corner logo + footer & Hadith strip'
                : 'Keeps KudinKatsina corner logo · Footer & Hadith bar removed'}
            </span>
          </div>
        </section>
      )}

      {/* Illustrated Katsina Editorial Cartoon Gallery Grid */}
      <section className="civic-card rounded-3xl p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-editorial text-lg font-extrabold text-slate-950 sm:text-xl dark:text-white">
            {isHa
              ? `Dukkan Katun ɗin Katsina (${allCartoons.length})`
              : `All Katsina Editorial Cartoons (${allCartoons.length})`}
          </h3>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {isHa ? 'Latsa kowane don gani da saukewa' : 'Tap any cartoon to inspect, download & share'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {allCartoons.map((item, idx) => {
            const isAct = idx === selectedIdx;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  haptics.select();
                  setSelectedIdx(idx);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`touch-press group overflow-hidden rounded-2xl border-2 text-left transition ${
                  isAct
                    ? 'border-[#008751] ring-2 ring-[#008751]/40'
                    : 'border-slate-200 bg-white hover:border-amber-400 dark:border-white/10 dark:bg-[#111318]'
                }`}
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#f7f4ec]">
                  <img
                    src={item.imageSrc}
                    alt={item.titleEn}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-3.5">
                  <div className="font-mono-num text-[11px] font-extrabold text-[#006b3f] dark:text-emerald-300">
                    {item.statBadge}
                  </div>
                  <div className="font-editorial mt-1 truncate text-sm font-extrabold text-slate-950 dark:text-white">
                    {isHa ? item.titleHa : item.titleEn}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export default CivicCartoonsTab;
