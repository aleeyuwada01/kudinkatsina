import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  Download,
  Eye,
  Languages,
  Loader2,
  Palette,
  Puzzle,
  Search,
  Share2,
  Shuffle,
  Sparkles,
  X,
} from 'lucide-react';
import {
  buildCivicShareCards,
  SITE_DISPLAY_URL,
  type CivicShareCard,
  type ShareCardSector,
} from '../data/shareCardsData';
import {
  downloadShareCardPng,
  renderShareCardToBlob,
  type PosterTheme,
} from '../utils/posterCanvas';
import { SITE_VISUALS } from '../data/projectVisuals';
import { SourcePills } from '../components/SourcePills';
import { haptics } from '../utils/haptics';
import { trackEvent } from '../utils/tracker';

const SECTORS: ('All' | ShareCardSector)[] = [
  'All',
  'Travels & Overheads',
  'Transparency & Gap (?)',
  '34 Local Governments',
  'Security & Frontline',
  'Roads & Infrastructure',
  'Health, Water & Schools',
  'Budgets, FAAC & Debt',
  'Agriculture & Energy',
];

const POSTER_THEMES: { id: PosterTheme; label: string; swatch: string }[] = [
  { id: 'obsidian', label: 'Obsidian Dark', swatch: 'bg-[#041710] border-emerald-400' },
  { id: 'naija', label: 'Naija Green', swatch: 'bg-[#00683d] border-white' },
  { id: 'light', label: 'Clean White', swatch: 'bg-white border-[#008751]' },
];

const BATCH_SIZE = 12;

function buildShareCaption(card: CivicShareCard, lang: 'en' | 'ha'): string {
  const isHa = lang === 'ha';
  const quote = isHa ? card.quoteHa : card.quote;
  const good = isHa ? card.ifSpentTrulyHa : card.ifSpentTruly;
  const bad = isHa ? card.insteadWeGotHa : card.insteadWeGot;
  return [
    `${isHa ? '🧩 SHIN KA SANI?' : '🧩 DID YOU KNOW?'} (${card.sector})`,
    `📊 ${card.statHighlight}`,
    '',
    `"${quote}"`,
    '',
    `${isHa ? '✅ DA AN KASHE DA GASKIYA:' : '✅ IF SPENT TRULY:'} ${good}`,
    `${isHa ? '⚠️ AMMA A YAU:' : '⚠️ INSTEAD TODAY:'} ${bad}`,
    '',
    `🔍 Sources: ${card.sourceIds.join(', ')}`,
    `🌐 Verify every Naira: https://${SITE_DISPLAY_URL}`,
    '#KudinKatsina #FollowTheMoney #Katsina',
  ].join('\n');
}

export const ShareCardsTab: React.FC = () => {
  const allCards = useMemo(() => buildCivicShareCards(), []);
  const [cardOrder, setCardOrder] = useState<CivicShareCard[]>(allCards);
  const [selectedSector, setSelectedSector] = useState<'All' | ShareCardSector>('All');
  const [search, setSearch] = useState('');
  const [lang, setLang] = useState<'en' | 'ha'>('en');
  const [posterTheme, setPosterTheme] = useState<PosterTheme>('naija');
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);

  // Action feedback states
  const [busyCardId, setBusyCardId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Poster Studio Preview Modal
  const [previewCard, setPreviewCard] = useState<CivicShareCard | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const filteredCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cardOrder.filter((c) => {
      if (selectedSector !== 'All' && c.sector !== selectedSector) return false;
      if (!q) return true;
      return `${c.statHighlight} ${c.quote} ${c.quoteHa} ${c.ifSpentTruly} ${c.insteadWeGot} ${c.sector} ${c.eyebrow}`
        .toLowerCase()
        .includes(q);
    });
  }, [cardOrder, selectedSector, search]);

  const visibleCards = useMemo(() => filteredCards.slice(0, visibleCount), [filteredCards, visibleCount]);
  const remaining = Math.max(0, filteredCards.length - visibleCards.length);

  // Live render PNG preview whenever Preview Modal card, theme, or language changes
  useEffect(() => {
    if (!previewCard) {
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      return;
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewCard(null);
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    let cancelled = false;
    setPreviewLoading(true);
    renderShareCardToBlob(previewCard, allCards.length, { theme: posterTheme, lang })
      .then((blob) => {
        if (cancelled) return;
        const url = URL.createObjectURL(blob);
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
      })
      .finally(() => {
        if (!cancelled) setPreviewLoading(false);
      });

    return () => {
      cancelled = true;
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [previewCard, posterTheme, lang, allCards.length]);

  const handleShuffle = () => {
    haptics.select();
    const copy = [...allCards];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setCardOrder(copy);
    setVisibleCount(BATCH_SIZE);
  };

  const handleDownload = async (card: CivicShareCard) => {
    setBusyCardId(card.id);
    try {
      await downloadShareCardPng(card, allCards.length, { theme: posterTheme, lang });
      haptics.success();
      trackEvent('card_download', 'cards', `${card.id} (${card.sector}): ${card.statHighlight}`);
    } finally {
      setBusyCardId(null);
    }
  };

  const handleNativeShareImage = async (card: CivicShareCard) => {
    setBusyCardId(card.id);
    const caption = buildShareCaption(card, lang);
    try {
      const blob = await renderShareCardToBlob(card, allCards.length, { theme: posterTheme, lang });
      const file = new File([blob], `kudinkatsina_${card.id.toLowerCase()}_${lang}.png`, {
        type: 'image/png',
      });
      if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: `KudinKatsina — ${card.statHighlight}`,
          text: caption,
          files: [file],
        });
        haptics.success();
        trackEvent('card_share', 'cards', `${card.id} (${card.sector}): ${card.statHighlight}`);
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: `KudinKatsina — ${card.statHighlight}`,
          text: caption,
          url: `https://${SITE_DISPLAY_URL}`,
        });
        haptics.success();
        trackEvent('card_share', 'cards', `${card.id} (${card.sector}): ${card.statHighlight}`);
        return;
      }
      // Desktop fallback: download PNG AND open WhatsApp share text
      await downloadShareCardPng(card, allCards.length, { theme: posterTheme, lang });
      window.open(`https://wa.me/?text=${encodeURIComponent(caption)}`, '_blank', 'noopener,noreferrer');
      haptics.success();
      trackEvent('card_share', 'cards', `WhatsApp ${card.id}: ${card.statHighlight}`);
    } catch {
      // User cancelled share sheet
    } finally {
      setBusyCardId(null);
    }
  };

  const handleCopyCaption = (card: CivicShareCard) => {
    const caption = buildShareCaption(card, lang);
    navigator.clipboard?.writeText(caption).catch(() => undefined);
    setCopiedId(card.id);
    haptics.success();
    trackEvent('card_share', 'cards', `Copy ${card.id}: ${card.statHighlight}`);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const isHa = lang === 'ha';

  return (
    <div className="animate-tab-in space-y-6">
      {/* VIRAL CIVIC SHARE CARDS HERO STUDIO */}
      <section className="relative overflow-hidden rounded-2xl border border-emerald-500/30 bg-[#041d14] p-4 text-white shadow-lg sm:rounded-3xl sm:p-7">
        <img
          src={SITE_VISUALS.shareCardsBg}
          alt="Deep emerald and gold geometric civic poster studio backdrop"
          loading="lazy"
          decoding="async"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-55"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#03160f]/92 via-[#042318]/80 to-[#063222]/85" />

        <div className="relative z-10 flex flex-col justify-between gap-4 sm:gap-5 lg:flex-row lg:items-center">
          <div className="space-y-2 sm:space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-200 sm:px-3 sm:py-1 sm:text-xs">
                <Puzzle className="h-3.5 w-3.5 shrink-0" />
                {allCards.length} VERIFIED “DID YOU KNOW?” CARDS
              </span>
              <span className="font-mono-num hidden rounded-full border border-amber-400/35 bg-amber-500/20 px-3 py-1 text-[11px] font-bold text-amber-200 sm:inline-flex">
                1080×1350 HD PNG · {SITE_DISPLAY_URL}
              </span>
            </div>

            <h1 className="font-editorial text-xl font-bold tracking-tight text-white sm:text-4xl">
              {isHa
                ? 'Katunan Wayar Da Kai (111+) — Sauke, Raba & Tambayi Gaskiya'
                : 'Civic Know-How Puzzle Cards (111+) — Download & Share to Spark Reasoning'}
            </h1>

            <p className="max-w-3xl text-sm font-medium leading-relaxed text-emerald-50/90">
              {isHa
                ? 'Kowane kati yana nuna ainihin alkaluman kashe kuɗi da ke da tambaya (?), tare da kwatanta ainihin ci gaban da za a samu idan aka kashe kuɗin da gaskiya — a shirye don WhatsApp, X, Instagram da Facebook.'
                : 'Every card spotlights a verified spending item, disclosure gap, or LGA inflow that feels off — paired with what true transformation that exact money could deliver instead. Download crisp 1080×1350 PNG posters stamped with kudinkatsina.com and share everywhere.'}
            </p>
          </div>

          {/* Controls: Language + Poster Theme + Shuffle */}
          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            {/* EN / HA toggle */}
            <div className="inline-flex items-center rounded-2xl border border-emerald-300 bg-emerald-50 p-1 dark:border-white/[0.09] dark:bg-[#161922]">
              <button
                type="button"
                onClick={() => {
                  haptics.tap();
                  setLang('en');
                }}
                className={`touch-press inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  lang === 'en' ? 'bg-[#008751] text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Languages className="h-3.5 w-3.5" />
                English
              </button>
              <button
                type="button"
                onClick={() => {
                  haptics.tap();
                  setLang('ha');
                }}
                className={`touch-press rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  lang === 'ha' ? 'bg-[#008751] text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Hausa
              </button>
            </div>

            {/* Poster PNG Color Theme Picker */}
            <div className="inline-flex items-center gap-1.5 rounded-2xl border border-emerald-300 bg-white px-3 py-1.5 dark:border-white/[0.09] dark:bg-[#161922]">
              <Palette className="h-3.5 w-3.5 text-[#008751] dark:text-emerald-400" />
              <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">PNG:</span>
              {POSTER_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  title={`Poster theme: ${t.label}`}
                  onClick={() => {
                    haptics.tap();
                    setPosterTheme(t.id);
                  }}
                  className={`h-5 w-5 rounded-full border-2 transition ${t.swatch} ${
                    posterTheme === t.id ? 'scale-115 ring-2 ring-emerald-400 ring-offset-2 ring-offset-white dark:ring-offset-[#111318]' : 'opacity-70 hover:opacity-100'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={handleShuffle}
              className="touch-press inline-flex items-center gap-1.5 rounded-2xl bg-[#008751] px-4 py-2 text-xs font-bold text-white shadow-md hover:bg-[#006b3f] dark:bg-gradient-to-r dark:from-[#00a862] dark:to-[#007a47]"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>{isHa ? 'Garwaya Katuna' : 'Shuffle Deck'}</span>
            </button>
          </div>
        </div>

        {/* Search & Sector Filter Bar */}
        <div className="mt-5 space-y-3 border-t border-emerald-200/80 pt-4 dark:border-white/[0.09]">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-400" />
              <input
                id="share-cards-search"
                name="shareCardsSearch"
                aria-label="Search shareable fact cards"
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setVisibleCount(BATCH_SIZE);
                }}
                placeholder={
                  isHa
                    ? 'Nemo kati ta ƙaramar hukuma (Daura, Funtua, Batsari), tafiye-tafiye, tsaro, ko aiki...'
                    : 'Search 111 cards by LGA (Daura, Funtua, Jibia...), sector (Travel, Security, Roads, Zobe, TSA)...'
                }
                className="w-full rounded-2xl border border-emerald-300/80 bg-[#f7fbf8] py-2.5 pr-4 pl-10 text-xs font-semibold text-slate-900 placeholder-slate-400 focus:border-[#008751] focus:outline-none sm:text-sm dark:border-white/[0.09] dark:bg-[#161922] dark:text-white dark:placeholder-slate-500"
              />
            </div>

            <div className="font-mono-num shrink-0 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2 text-xs font-bold text-[#005c37] dark:border-white/[0.09] dark:bg-[#161922] dark:text-emerald-300">
              Showing {visibleCards.length} of {filteredCards.length} cards
            </div>
          </div>

          {/* Sector Filter Chips */}
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
            {SECTORS.map((sec) => {
              const count = sec === 'All' ? allCards.length : allCards.filter((c) => c.sector === sec).length;
              const active = selectedSector === sec;
              return (
                <button
                  key={sec}
                  type="button"
                  onClick={() => {
                    haptics.tap();
                    setSelectedSector(sec);
                    setVisibleCount(BATCH_SIZE);
                  }}
                  className={`touch-press inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-[#008751] text-white shadow-sm'
                      : 'border border-emerald-200 bg-white text-slate-700 hover:border-[#008751] dark:border-white/[0.09] dark:bg-[#161922] dark:text-slate-300'
                  }`}
                >
                  <span>{sec}</span>
                  <span
                    className={`font-mono-num rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                      active ? 'bg-white/20 text-white' : 'bg-emerald-500/12 text-[#006b3f] dark:text-emerald-300'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* VIRAL PUZZLE QUOTE CARDS GRID */}
      {visibleCards.length === 0 ? (
        <div className="civic-card rounded-3xl p-10 text-center text-sm font-semibold text-slate-600 dark:text-slate-300">
          No cards match "{search}". Clear your search to browse all {allCards.length} verified cards.
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {visibleCards.map((card) => {
            const isBusy = busyCardId === card.id;
            const caption = buildShareCaption(card, lang);
            const accentRing =
              card.accent === 'rose'
                ? 'border-t-rose-500'
                : card.accent === 'amber'
                  ? 'border-t-amber-500'
                  : card.accent === 'sky'
                    ? 'border-t-sky-500'
                    : card.accent === 'violet'
                      ? 'border-t-violet-500'
                      : 'border-t-[#008751]';

            return (
              <article
                key={card.id}
                className={`civic-card group relative flex flex-col justify-between overflow-hidden rounded-3xl border-t-4 ${accentRing} p-5 transition hover:-translate-y-0.5`}
              >
                {/* Decorative Puzzle Watermark Top-Right */}
                <Puzzle className="pointer-events-none absolute -top-3 -right-3 h-24 w-24 rotate-12 text-emerald-500/[0.06] dark:text-emerald-300/[0.07]" />

                <div className="relative space-y-3.5">
                  {/* Top Eyebrow & Card Number */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/12 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#005c37] dark:text-emerald-300">
                      <Sparkles className="h-2.5 w-2.5" />
                      {isHa ? card.eyebrowHa : card.eyebrow}
                    </span>
                    <span className="font-mono-num shrink-0 text-[11px] font-bold text-slate-400 dark:text-slate-400">
                      #{String(card.number).padStart(3, '0')}
                    </span>
                  </div>

                  {/* Punchy Bold Headline Stat */}
                  <div className="rounded-2xl border border-emerald-200/80 bg-[#f4faf6] px-3.5 py-2.5 dark:border-white/[0.09] dark:bg-[#14171f]">
                    <div className="font-mono-num text-base font-bold tracking-tight text-[#006b3f] sm:text-lg dark:text-emerald-300">
                      {card.statHighlight}
                    </div>
                  </div>

                  {/* BrainyQuote-style Main Quote */}
                  <blockquote className="text-[15px] font-bold leading-snug text-slate-950 dark:text-white">
                    “{isHa ? card.quoteHa : card.quote}”
                  </blockquote>

                  {/* DUAL TRANSFORMATION COMPARISON */}
                  <div className="space-y-2">
                    <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-3 dark:bg-emerald-500/14">
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#006b3f] dark:text-emerald-300">
                        ✦ {isHa ? 'DA AN KASHE DA GASKIYA (AINIHIN CANJI):' : 'IF SPENT TRULY & TRANSPARENTLY:'}
                      </div>
                      <p className="mt-1 text-xs font-semibold leading-relaxed text-slate-800 dark:text-emerald-50">
                        {isHa ? card.ifSpentTrulyHa : card.ifSpentTruly}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3 dark:bg-amber-500/12">
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                        ⚠ {isHa ? 'AMMA ABIN DA MUKE GANI A YAU:' : 'INSTEAD WHAT CITIZENS SEE TODAY:'}
                      </div>
                      <p className="mt-1 text-xs font-semibold leading-relaxed text-slate-800 dark:text-amber-50/95">
                        {isHa ? card.insteadWeGotHa : card.insteadWeGot}
                      </p>
                    </div>
                  </div>

                  {/* Reflection Question */}
                  <p className="text-[11.5px] font-semibold italic text-slate-600 dark:text-slate-400">
                    {card.reflectionPrompt}
                  </p>
                </div>

                {/* Card Footer: Sources + URL Watermark + Social Share Actions */}
                <div className="relative mt-4 space-y-3 border-t border-emerald-200/80 pt-3.5 dark:border-white/[0.09]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <SourcePills ids={card.sourceIds.slice(0, 3)} compact />
                    <span className="font-mono-num text-[11px] font-bold text-[#006b3f] dark:text-emerald-400">
                      {SITE_DISPLAY_URL}
                    </span>
                  </div>

                  {/* Primary Action Buttons */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDownload(card)}
                      className="touch-press inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#008751] px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#006b3f] disabled:opacity-60 dark:bg-gradient-to-r dark:from-[#00a862] dark:to-[#007a47]"
                    >
                      {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                      <span>{isHa ? 'Sauke Hoto PNG' : 'Download PNG'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleNativeShareImage(card)}
                      className="touch-press inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/12 px-3 py-2 text-xs font-bold text-[#005c37] hover:bg-emerald-500/22 dark:text-emerald-300"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      <span>{isHa ? 'Raba Kati' : 'Share Poster'}</span>
                    </button>
                  </div>

                  {/* Quick Social Links Row */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5 text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(caption)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => haptics.tap()}
                        className="touch-press rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 font-bold text-[#006b3f] hover:bg-[#008751] hover:text-white dark:text-emerald-300"
                      >
                        WhatsApp
                      </a>
                      <a
                        href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
                          `${isHa ? 'SHIN KA SANI?' : 'DID YOU KNOW?'} ${card.statHighlight} — "${(isHa ? card.quoteHa : card.quote).slice(0, 155)}..." Verify on https://${SITE_DISPLAY_URL} #KudinKatsina`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => haptics.tap()}
                        className="touch-press rounded-lg border border-slate-300 bg-slate-100 px-2 py-1 font-bold text-slate-800 hover:bg-slate-900 hover:text-white dark:border-white/[0.09] dark:bg-[#181c26] dark:text-slate-100"
                      >
                        X / Twitter
                      </a>
                      <a
                        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(`https://${SITE_DISPLAY_URL}`)}&quote=${encodeURIComponent(caption)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => haptics.tap()}
                        className="touch-press rounded-lg border border-sky-500/30 bg-sky-500/10 px-2 py-1 font-bold text-sky-700 hover:bg-sky-600 hover:text-white dark:text-sky-300"
                      >
                        FB
                      </a>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          haptics.tap();
                          setPreviewCard(card);
                        }}
                        title="Preview 1080x1350 HD Poster"
                        className="touch-press inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2 py-1 font-bold text-slate-700 hover:border-[#008751] dark:border-white/[0.09] dark:bg-[#161922] dark:text-slate-300"
                      >
                        <Eye className="h-3 w-3" />
                        <span>HD</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopyCaption(card)}
                        title="Copy formatted social text"
                        className="touch-press inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2 py-1 font-bold text-slate-700 hover:border-[#008751] dark:border-white/[0.09] dark:bg-[#161922] dark:text-slate-300"
                      >
                        {copiedId === card.id ? (
                          <Check className="h-3 w-3 text-emerald-500" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* CONTINUOUS LOAD MORE BAR (Browse all 111+ Cards smoothly!) */}
      {remaining > 0 && (
        <div className="flex flex-col items-center justify-center gap-3 py-4 sm:flex-row">
          <button
            type="button"
            onClick={() => {
              haptics.select();
              setVisibleCount((prev) => prev + BATCH_SIZE);
            }}
            className="touch-press inline-flex items-center gap-2 rounded-2xl bg-[#008751] px-6 py-3.5 text-sm font-bold text-white shadow-xl shadow-emerald-950/35 transition hover:bg-[#006b3f] dark:bg-gradient-to-r dark:from-[#00a862] dark:to-[#007a47]"
          >
            <Puzzle className="h-4 w-4" />
            <span>
              {isHa
                ? `Ƙara Buɗe Katuna +${Math.min(BATCH_SIZE, remaining)} (Saura ${remaining})`
                : `Load ${Math.min(BATCH_SIZE, remaining)} More Puzzle Cards (${remaining} Remaining)`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              haptics.tap();
              setVisibleCount(filteredCards.length);
            }}
            className="touch-press rounded-2xl border border-emerald-300 bg-white px-5 py-3 text-xs font-bold text-[#006b3f] hover:border-[#008751] dark:border-white/[0.09] dark:bg-[#161922] dark:text-emerald-300"
          >
            {isHa ? `Nuna Duka (${filteredCards.length})` : `Show All ${filteredCards.length} Cards`}
          </button>
        </div>
      )}

      {/* HD 1080×1350 POSTER STUDIO PREVIEW MODAL (Portal-mounted on body so fixed inset-0 is always viewport-centered) */}
      {previewCard &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-3 backdrop-blur-md sm:p-6"
            onClick={() => setPreviewCard(null)}
          >
            <div
              className="flex max-h-[92dvh] w-full max-w-xl min-h-0 flex-col overflow-hidden rounded-3xl border border-emerald-500/35 bg-white shadow-2xl dark:bg-[#111318]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-emerald-200 px-5 py-3.5 dark:border-white/[0.09]">
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    1080×1350 HD Social Poster Studio ({previewCard.id})
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Switch theme or language below, then download or share directly
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewCard(null)}
                  className="rounded-xl border border-emerald-200 p-1.5 text-slate-600 dark:border-white/[0.09] dark:text-slate-300"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Theme + Language live switcher */}
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-emerald-200/70 bg-[#f6fbf8] px-5 py-2.5 dark:border-white/[0.09] dark:bg-[#0c0e13]">
                <div className="flex items-center gap-1.5">
                  {POSTER_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        haptics.tap();
                        setPosterTheme(t.id);
                      }}
                      className={`rounded-xl px-2.5 py-1 text-[11px] font-bold transition ${
                        posterTheme === t.id
                          ? 'bg-[#008751] text-white'
                          : 'border border-emerald-200 bg-white text-slate-700 dark:border-white/[0.09] dark:bg-[#181c26] dark:text-slate-300'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1">
                  {(['en', 'ha'] as const).map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => {
                        haptics.tap();
                        setLang(l);
                      }}
                      className={`rounded-xl px-2.5 py-1 text-[11px] font-bold uppercase ${
                        lang === l
                          ? 'bg-[#008751] text-white'
                          : 'border border-emerald-200 bg-white text-slate-700 dark:border-white/[0.09] dark:bg-[#181c26] dark:text-slate-300'
                      }`}
                    >
                      {l === 'en' ? 'English' : 'Hausa'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Rendered Canvas PNG Preview */}
              <div className="flex flex-1 min-h-0 items-center justify-center overflow-hidden bg-slate-950/90 p-3 sm:p-4">
                {previewLoading || !previewUrl ? (
                  <div className="flex flex-col items-center gap-2 py-12 text-xs font-bold text-emerald-300">
                    <Loader2 className="h-6 w-6 animate-spin" />
                    Rendering 1080×1350 HD Poster...
                  </div>
                ) : (
                  <img
                    src={previewUrl}
                    alt={`KudinKatsina Share Poster ${previewCard.id}`}
                    className="h-auto max-h-[calc(92dvh-230px)] sm:max-h-[calc(92dvh-205px)] w-auto max-w-full rounded-2xl border border-emerald-500/30 object-contain shadow-2xl"
                  />
                )}
              </div>

              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-emerald-200 px-5 py-3.5 dark:border-white/[0.09]">
                <span className="font-mono-num text-xs font-bold text-[#006b3f] dark:text-emerald-300">
                  {SITE_DISPLAY_URL}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleNativeShareImage(previewCard)}
                    className="touch-press inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/12 px-3.5 py-2 text-xs font-bold text-[#005c37] dark:text-emerald-300"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>Share Image</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDownload(previewCard)}
                    className="touch-press inline-flex items-center gap-1.5 rounded-xl bg-[#008751] px-4 py-2 text-xs font-bold text-white shadow-md hover:bg-[#006b3f]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download HD PNG</span>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

