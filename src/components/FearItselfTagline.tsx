import React, { useState } from 'react';
import { Languages, Pause, Play, Radio, Volume2, VolumeX } from 'lucide-react';
import { FDR_SPEECH_SEGMENTS, fdrAudioManager, useFdrAudio } from '../utils/fdrAudio';
import { haptics } from '../utils/haptics';

interface FearItselfTaglineProps {
  variant?: 'hero' | 'epigraph';
}

const FDR_QUOTE_HA =
  '“Da farko dai, bari in bayyana ƙaƙƙarfar imanina cewa abin da kaɗai ya kamata mu ji tsoro shi ne tsoro da kansa — tsoro marar suna, marar dalili, wanda ke kashe ƙarfin gwiwar da ake buƙata don mayar da ja da baya ya zama ci gaba.”';

function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export const FearItselfTagline: React.FC<FearItselfTaglineProps> = ({ variant = 'epigraph' }) => {
  const audio = useFdrAudio();
  const [showHa, setShowHa] = useState(false);

  const progressPct = audio.duration > 0 ? Math.min(100, (audio.currentTime / audio.duration) * 100) : 0;
  const activeSegment =
    FDR_SPEECH_SEGMENTS.find((s) => audio.currentTime >= s.start && audio.currentTime < s.end) ||
    FDR_SPEECH_SEGMENTS[1];

  const handleToggle = () => {
    haptics.tap();
    fdrAudioManager.toggle();
  };

  // ICONIC MONUMENTAL SITE-WIDE EPIGRAPH (Global Footer — Pirate-Bay-style civic litany)
  if (variant === 'epigraph') {
    return (
      <div className="relative overflow-hidden rounded-3xl border border-amber-400/35 bg-gradient-to-br from-[#061812] via-[#09121a] to-[#071114] px-5 py-7 text-center text-white shadow-lg sm:px-9 sm:py-9">
        <div className="pointer-events-none absolute -top-16 left-1/2 h-36 w-80 -translate-x-1/2 rounded-full bg-amber-400/12 blur-3xl" />

        <div className="relative z-10 mx-auto max-w-4xl space-y-4">
          <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-amber-400/35 bg-amber-400/12 px-3.5 py-1 text-xs font-extrabold uppercase tracking-[0.16em] text-amber-200">
            <Radio className={`h-3.5 w-3.5 text-amber-300 ${audio.isPlaying ? 'animate-pulse' : ''}`} />
            <span>
              {audio.isPlaying
                ? audio.autoplayRun > 0
                  ? `ON AIR · 1933 BROADCAST (${audio.autoplayRun}/2)`
                  : 'ON AIR · 1933 ARCHIVAL BROADCAST PLAYING'
                : 'KUDINKATSINA MOTTO · THE FIFTH ESTATE (1933 SPEECH)'}
            </span>
          </div>

          <blockquote className="font-editorial text-lg leading-relaxed font-bold text-white sm:text-2xl sm:leading-snug lg:text-[26px]">
            &ldquo;So, first of all, let me assert my firm belief that{' '}
            <span className="text-amber-300 underline decoration-amber-400/70 decoration-2 underline-offset-4">
              the only thing we have to fear is fear itself
            </span>{' '}
            — nameless, unreasoning, unjustified terror which paralyzes needed efforts to convert retreat into advance.&rdquo;
          </blockquote>

          {showHa && (
            <p className="mx-auto max-w-3xl text-sm leading-relaxed font-medium text-emerald-100/90 italic sm:text-base">
              {FDR_QUOTE_HA}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleToggle}
              className={`touch-press inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-extrabold transition sm:text-sm ${
                audio.isPlaying
                  ? 'bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/25'
                  : 'bg-[#008751] text-white shadow-md hover:bg-[#00a862]'
              }`}
            >
              {audio.isPlaying ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4 fill-current" />
              )}
              <span>
                {audio.isPlaying
                  ? `Pause 1933 Audio · ${fmtTime(audio.currentTime)}`
                  : 'Play 1933 Archival Broadcast'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                haptics.tap();
                setShowHa((v) => !v);
              }}
              className="touch-press inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20 sm:text-sm"
            >
              <Languages className="h-4 w-4" />
              <span>{showHa ? 'Hide Hausa' : 'Hausa'}</span>
            </button>

            <span className="font-mono-num text-xs font-semibold text-slate-300">
              — President Franklin D. Roosevelt, March 4, 1933
            </span>
          </div>
        </div>
      </div>
    );
  }

  // BOLD CINEMATIC HERO ARCHIVAL BROADCAST BANNER (Overview & Alternate Reality Showcase)
  return (
    <figure className="relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border-2 border-amber-400/45 bg-gradient-to-br from-[#061b14] via-[#0a141f] to-[#081216] p-5 text-white shadow-xl sm:p-7">
      <div className="pointer-events-none absolute -top-16 -right-12 h-48 w-48 rounded-full bg-amber-400/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-12 h-44 w-44 rounded-full bg-emerald-500/15 blur-3xl" />

      <div className="relative z-10 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/45 bg-amber-400/15 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-amber-200">
            <Radio className={`h-3.5 w-3.5 text-amber-300 ${audio.isPlaying ? 'animate-pulse' : ''}`} />
            <span>
              {audio.isPlaying
                ? audio.autoplayRun > 0
                  ? `ON AIR · PLAYING 1933 SPEECH (${audio.autoplayRun}/2)`
                  : 'ON AIR · PLAYING 1933 ARCHIVAL SPEECH'
                : audio.awaitingGesture
                  ? 'TAP ANYWHERE TO AUTOPLAY · 1933 SPEECH'
                  : 'THE FIFTH ESTATE INTRO · 1933 BROADCAST'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              haptics.tap();
              setShowHa((v) => !v);
            }}
            className="touch-press inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20"
          >
            <Languages className="h-3.5 w-3.5" />
            <span>{showHa ? 'English' : 'Hausa'}</span>
          </button>
        </div>

        <blockquote className="font-editorial text-xl leading-snug font-extrabold tracking-tight text-white sm:text-2xl lg:text-[27px] lg:leading-[1.3]">
          {showHa ? (
            FDR_QUOTE_HA
          ) : (
            <>
              &ldquo;So, first of all, let me assert my firm belief that{' '}
              <span className="text-amber-300 underline decoration-amber-400/70 decoration-2 underline-offset-4">
                the only thing we have to fear is fear itself
              </span>{' '}
              — nameless, unreasoning, unjustified terror which paralyzes needed efforts to convert retreat into advance.&rdquo;
            </>
          )}
        </blockquote>
      </div>

      {/* Prominent Interactive Broadcast Player Bar */}
      <div className="relative z-10 mt-5 space-y-3">
        <div className="rounded-2xl border border-white/15 bg-black/45 p-3.5 backdrop-blur-sm">
          <div className="flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={handleToggle}
              className={`touch-press inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition sm:text-sm ${
                audio.isPlaying
                  ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-500/25'
                  : 'bg-[#008751] text-white hover:bg-[#00a862]'
              }`}
            >
              {audio.isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
              <span>{audio.isPlaying ? 'Pause Audio' : 'Play 1933 Audio'}</span>
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2 font-mono-num text-xs font-semibold text-emerald-100">
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Volume2 className="h-4 w-4 shrink-0 text-amber-300" />
                  <span className="truncate">
                    {audio.isPlaying
                      ? activeSegment.text
                      : 'Franklin D. Roosevelt · March 4, 1933 First Inaugural Address'}
                  </span>
                </span>
                <span className="shrink-0 text-amber-200">
                  {audio.usingSpeechFallback
                    ? 'Live'
                    : `${fmtTime(audio.currentTime)} / ${fmtTime(audio.duration)}`}
                </span>
              </div>

              {/* Clickable Seekable Audio Progress Bar */}
              <div
                role="slider"
                aria-label="1933 speech audio progress"
                aria-valuemin={0}
                aria-valuemax={Math.round(audio.duration)}
                aria-valuenow={Math.round(audio.currentTime)}
                tabIndex={0}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  fdrAudioManager.seek(ratio * audio.duration);
                }}
                className="mt-2 h-2 w-full cursor-pointer overflow-hidden rounded-full bg-white/15"
              >
                <div
                  className={`h-full rounded-full bg-gradient-to-r from-[#008751] via-emerald-400 to-amber-300 transition-all duration-200 ${
                    audio.isPlaying && audio.usingSpeechFallback ? 'w-full animate-pulse' : ''
                  }`}
                  style={
                    audio.usingSpeechFallback
                      ? undefined
                      : { width: `${Math.max(audio.isPlaying ? 5 : 0, progressPct)}%` }
                  }
                />
              </div>
            </div>
          </div>
        </div>

        <figcaption className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          <span className="font-extrabold text-amber-300">— President Franklin D. Roosevelt (1933)</span>
          <span className="font-medium text-emerald-200/85">
            Civic courage over silence · Open Data, Zero Fear
          </span>
        </figcaption>
      </div>
    </figure>
  );
};
