import React, { useEffect, useRef, useState } from 'react';
import { Languages, Pause, Play, Radio, Volume2 } from 'lucide-react';
import { haptics } from '../utils/haptics';

interface FearItselfTaglineProps {
  variant?: 'hero' | 'epigraph';
}

const FDR_QUOTE_FULL_EN =
  'So, first of all, let me assert my firm belief that the only thing we have to fear is fear itself — nameless, unreasoning, unjustified terror which paralyzes needed efforts to convert retreat into advance.';

const FDR_QUOTE_HA =
  '“Da farko dai, bari in bayyana ƙaƙƙarfar imanina cewa abin da kaɗai ya kamata mu ji tsoro shi ne tsoro da kansa — tsoro marar suna, marar dalili, wanda ke kashe ƙarfin gwiwar da ake buƙata don mayar da ja da baya ya zama ci gaba.”';

const SPEECH_SEGMENTS = [
  { start: 0, end: 5.5, text: 'This great Nation will endure as it has endured, will revive and will prosper.' },
  {
    start: 5.5,
    end: 17.5,
    text: 'So, first of all, let me assert my firm belief that the only thing we have to fear is fear itself —',
    highlight: true,
  },
  {
    start: 17.5,
    end: 27.5,
    text: 'nameless, unreasoning, unjustified terror which paralyzes needed efforts to convert retreat into advance.',
  },
  {
    start: 27.5,
    end: 47,
    text: 'In every dark hour of our national life a leadership of frankness and vigor has met with that understanding and support of the people themselves which is essential to victory.',
  },
];

function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export const FearItselfTagline: React.FC<FearItselfTaglineProps> = ({ variant = 'epigraph' }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [usingSpeechFallback, setUsingSpeechFallback] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(47);
  const [showHa, setShowHa] = useState(false);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopPlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
    setUsingSpeechFallback(false);
  };

  const triggerSpeechFallback = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setIsPlaying(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(FDR_QUOTE_FULL_EN);
    utter.rate = 0.88;
    utter.pitch = 0.9;
    utter.lang = 'en-US';
    utter.onend = () => {
      setIsPlaying(false);
      setUsingSpeechFallback(false);
    };
    utter.onerror = () => {
      setIsPlaying(false);
      setUsingSpeechFallback(false);
    };
    setUsingSpeechFallback(true);
    setIsPlaying(true);
    window.speechSynthesis.speak(utter);
  };

  const togglePlay = async () => {
    haptics.tap();
    if (isPlaying) {
      stopPlayback();
      return;
    }

    const audio = audioRef.current;
    if (!audio) {
      triggerSpeechFallback();
      return;
    }

    try {
      // Jump straight to the iconic "So, first of all, let me assert..." sentence on first play if at 0
      if (audio.currentTime < 1 || audio.currentTime >= (audio.duration || 47) - 1) {
        audio.currentTime = 5.2;
      }
      await audio.play();
      setUsingSpeechFallback(false);
      setIsPlaying(true);
    } catch {
      // Graceful fallback (e.g. Safari/iOS without Ogg Vorbis codec)
      triggerSpeechFallback();
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const activeSegment =
    SPEECH_SEGMENTS.find((s) => currentTime >= s.start && currentTime < s.end) || SPEECH_SEGMENTS[1];

  const hiddenAudio = (
    <audio
      ref={audioRef}
      preload="none"
      onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
      onLoadedMetadata={(e) => {
        if (Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0) {
          setDuration(e.currentTarget.duration);
        }
      }}
      onEnded={() => {
        setIsPlaying(false);
        setCurrentTime(0);
      }}
      onError={() => {
        if (isPlaying) triggerSpeechFallback();
      }}
    >
      <source src="/audio/fdr-fear-itself-1933.ogg" type="audio/ogg" />
    </audio>
  );

  // COMPACT SITE-WIDE FOOTER EPIGRAPH (Iconic Pirate-Bay-style civic motto)
  if (variant === 'epigraph') {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-[#071912] via-[#0a131a] to-[#081214] px-4 py-4 text-center text-white shadow-sm sm:px-6">
        {hiddenAudio}
        <div className="pointer-events-none absolute -top-12 left-1/2 h-24 w-64 -translate-x-1/2 rounded-full bg-emerald-500/12 blur-2xl" />

        <div className="relative z-10 mx-auto max-w-3xl space-y-2">
          <div className="inline-flex flex-wrap items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-300/90">
            <Radio className="h-3 w-3 text-amber-300" />
            <span>KudinKatsina Motto · The Fifth Estate Opening Archival Broadcast (1933)</span>
          </div>

          <blockquote className="font-editorial text-sm leading-relaxed font-semibold text-white/95 italic sm:text-[15.5px]">
            &ldquo;So, first of all, let me assert my firm belief that{' '}
            <span className="not-italic text-amber-300 underline decoration-amber-400/50 underline-offset-4">
              the only thing we have to fear is fear itself
            </span>{' '}
            — nameless, unreasoning, unjustified terror which paralyzes needed efforts to convert retreat into advance.&rdquo;
          </blockquote>

          {showHa && (
            <p className="text-xs leading-relaxed text-emerald-100/85 italic">{FDR_QUOTE_HA}</p>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => void togglePlay()}
              className={`touch-press inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold transition ${
                isPlaying
                  ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'border border-emerald-400/40 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30'
              }`}
            >
              {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3 fill-current" />}
              <span>
                {isPlaying
                  ? usingSpeechFallback
                    ? 'Stop Narration'
                    : `Playing 1933 Broadcast · ${fmtTime(currentTime)}`
                  : 'Play 1933 Archival Snippet'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                haptics.tap();
                setShowHa((v) => !v);
              }}
              className="touch-press inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1.5 text-[10.5px] font-semibold text-slate-200 hover:bg-white/12"
            >
              <Languages className="h-3 w-3" />
              <span>{showHa ? 'Hide Hausa' : 'Hausa'}</span>
            </button>

            <span className="font-mono-num text-[10.5px] text-slate-400">
              — Franklin D. Roosevelt, March 4, 1933 (Public Domain)
            </span>
          </div>
        </div>
      </div>
    );
  }

  // FULL HERO ARCHIVAL MANIFESTO CARD (Overview / Landing Showcase)
  return (
    <figure className="relative overflow-hidden rounded-2xl border border-emerald-400/30 bg-gradient-to-br from-[#071912] via-[#0c141d] to-[#091216] p-4 text-white shadow-md sm:p-5">
      {hiddenAudio}
      <div className="pointer-events-none absolute -top-14 -right-12 h-40 w-40 rounded-full bg-emerald-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-16 -left-10 h-36 w-36 rounded-full bg-amber-400/10 blur-3xl" />

      <div className="relative z-10 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/12 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
            <Radio className={`h-3 w-3 ${isPlaying ? 'animate-pulse text-amber-300' : ''}`} />
            <span>The Fifth Estate Intro · Archival Broadcast (1933)</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                haptics.tap();
                setShowHa((v) => !v);
              }}
              className="touch-press inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/[0.06] px-2 py-1 text-[10.5px] font-semibold text-slate-200 hover:bg-white/12"
            >
              <Languages className="h-3 w-3" />
              <span>{showHa ? 'English' : 'Hausa'}</span>
            </button>
          </div>
        </div>

        <blockquote className="font-editorial text-sm leading-relaxed font-semibold text-white sm:text-base">
          {showHa ? (
            FDR_QUOTE_HA
          ) : (
            <>
              &ldquo;So, first of all, let me assert my firm belief that{' '}
              <span className="text-amber-300">the only thing we have to fear is fear itself</span>{' '}
              — nameless, unreasoning, unjustified terror which paralyzes needed efforts to convert retreat into advance.&rdquo;
            </>
          )}
        </blockquote>

        {/* Interactive Archival Audio Player Bar */}
        <div className="rounded-xl border border-white/10 bg-black/35 p-2.5 backdrop-blur-sm">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void togglePlay()}
              className={`touch-press inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                isPlaying
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-[#008751] text-white hover:bg-[#00a862]'
              }`}
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
              <span>{isPlaying ? 'Pause' : 'Listen (1933 Audio)'}</span>
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between text-[10px] font-mono-num text-emerald-200/80">
                <span className="inline-flex items-center gap-1 truncate">
                  <Volume2 className="h-3 w-3 shrink-0 text-amber-300" />
                  <span className="truncate">
                    {isPlaying ? activeSegment.text : 'FDR First Inaugural Address · March 4, 1933 (Public Domain)'}
                  </span>
                </span>
                <span className="ml-2 shrink-0">
                  {usingSpeechFallback ? 'Narration' : `${fmtTime(currentTime)} / ${fmtTime(duration)}`}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full rounded-full bg-gradient-to-r from-[#008751] via-emerald-400 to-amber-300 transition-all duration-200 ${
                    isPlaying && usingSpeechFallback ? 'w-full animate-pulse' : ''
                  }`}
                  style={usingSpeechFallback ? undefined : { width: `${Math.max(isPlaying ? 4 : 0, progressPct)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <figcaption className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
          <span className="font-bold text-amber-300">— President Franklin D. Roosevelt (1933)</span>
          <span className="text-[10.5px] text-emerald-200/80">
            Civic accountability requires courage over silence · Open Data, Zero Fear
          </span>
        </figcaption>
      </div>
    </figure>
  );
};
