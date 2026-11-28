import React from 'react';
import { ChevronRight } from 'lucide-react';
import { SourcePills } from './SourcePills';
import { haptics } from '../utils/haptics';

/**
 * Orion Multi-Segment Activity Bar + Crisp Tabular Breakdown
 * Inspired by "Current activity" bar in Orion Dark & Light UI.
 */
export const OrionActivityBar: React.FC<{
  title: string;
  segments: { label: string; valueText: string; pct: number; color: string }[];
  sourceIds?: string[];
}> = ({ title, segments, sourceIds }) => (
  <div className="space-y-3">
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs font-bold tracking-wide text-slate-700 dark:text-indigo-200/90">{title}</span>
      {sourceIds && <SourcePills ids={sourceIds} compact />}
    </div>

    {/* Segmented Neon Progress Track */}
    <div className="flex h-2.5 w-full gap-1 overflow-hidden rounded-full bg-indigo-950/10 p-0.5 dark:bg-white/6">
      {segments.map((seg) => (
        <div
          key={seg.label}
          style={{ width: `${Math.max(4, seg.pct)}%`, backgroundColor: seg.color }}
          title={`${seg.label}: ${seg.valueText} (${seg.pct}%)`}
          className="h-full rounded-full transition-all duration-500"
        />
      ))}
    </div>

    {/* Tabular Breakdown Rows */}
    <div className="divide-y divide-indigo-500/10">
      {segments.map((seg) => (
        <div key={seg.label} className="flex items-center justify-between gap-2 py-2 text-xs">
          <div className="flex min-w-0 items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: seg.color }} />
            <span className="truncate font-semibold text-slate-700 dark:text-indigo-100/90">{seg.label}</span>
          </div>
          <div className="flex shrink-0 items-center gap-3 font-mono-num">
            <span className="font-bold text-slate-900 dark:text-white">{seg.valueText}</span>
            <span className="w-10 text-right font-bold text-slate-500 dark:text-indigo-300/70">{seg.pct}%</span>
          </div>
        </div>
      ))}
    </div>
  </div>
);

/**
 * Orion Circular Radial Donut Ring Card
 * Inspired by "23% · Total coverage · 53,430,001" card in Orion samples.
 */
export const OrionDonutRingCard: React.FC<{
  pct: number;
  label: string;
  valueText: string;
  subtext: string;
  strokeColor: string;
  onClick?: () => void;
}> = ({ pct, label, valueText, subtext, strokeColor, onClick }) => {
  const clamped = Math.max(0, Math.min(100, pct));
  const r = 28;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div
      onClick={
        onClick
          ? () => {
              haptics.tap();
              onClick();
            }
          : undefined
      }
      className={`civic-card flex items-center gap-4 rounded-2xl p-4 ${onClick ? 'civic-card-interactive cursor-pointer' : ''}`}
    >
      <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
        <svg viewBox="0 0 72 72" className="h-full w-full -rotate-90">
          <circle
            cx="36"
            cy="36"
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
            className="text-indigo-950/10 dark:text-white/10"
          />
          <circle
            cx="36"
            cy="36"
            r={r}
            fill="none"
            stroke={strokeColor}
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            style={{ filter: `drop-shadow(0 0 6px ${strokeColor}80)` }}
          />
        </svg>
        <span className="font-mono-num absolute text-sm font-extrabold text-slate-900 dark:text-white">
          {Math.round(clamped)}
          <span className="text-[10px] opacity-75">%</span>
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-bold text-slate-500 dark:text-indigo-300/75">{label}</div>
        <div className="font-mono-num mt-0.5 truncate text-xl font-extrabold text-slate-950 dark:text-white">
          {valueText}
        </div>
        <div className="mt-0.5 truncate text-[11px] font-medium text-slate-500 dark:text-indigo-300/65">{subtext}</div>
      </div>
    </div>
  );
};

/**
 * Orion Equalizer Capsule Pill-Bar Card
 * Inspired by "Total earning $12,875 ▲10%" vertical glowing floating pill bars in Orion Dark & Light UI!
 */
export const OrionEqualizerCard: React.FC<{
  title: string;
  valueText: string;
  deltaText: string;
  subtext: string;
  bars: number[];
  rows: { label: string; col1: string; col2: string; trend: 'up' | 'down' }[];
  sourceIds?: string[];
}> = ({ title, valueText, deltaText, subtext, bars, rows, sourceIds }) => {
  const maxVal = Math.max(...bars, 1);

  return (
    <div className="civic-card flex flex-col justify-between rounded-3xl p-5">
      <div>
        {/* Floating Rounded Capsule Equalizer Bars */}
        <div className="mb-4 flex h-24 items-center justify-between gap-1.5 px-1">
          {bars.map((val, idx) => {
            const norm = Math.max(0.22, val / maxVal);
            const hPct = Math.round(norm * 88);
            const topHalf = Math.round(hPct * 0.56);
            const botHalf = Math.max(12, hPct - topHalf);
            const isCyan = idx % 3 === 1;
            const isCoral = idx % 5 === 4;
            const topColor = isCoral ? '#ff477e' : isCyan ? '#00e5ff' : '#8676ff';
            const botColor = isCoral ? '#ff9f43' : isCyan ? '#10f5a8' : '#5e50f5';
            return (
              <div key={idx} className="flex h-full flex-1 flex-col items-center justify-center gap-1">
                <span
                  className="w-2 rounded-full transition-all duration-500"
                  style={{
                    height: `${topHalf}%`,
                    backgroundColor: topColor,
                    boxShadow: `0 0 10px ${topColor}66`,
                  }}
                />
                <span
                  className="w-2 rounded-full opacity-85 transition-all duration-500"
                  style={{ height: `${botHalf}%`, backgroundColor: botColor }}
                />
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-bold text-slate-600 dark:text-indigo-200/80">{title}</div>
          {sourceIds && <SourcePills ids={sourceIds} compact />}
        </div>

        <div className="mt-1 flex items-baseline gap-2">
          <span className="font-mono-num text-2xl font-extrabold text-slate-950 dark:text-white">{valueText}</span>
          <span className="font-mono-num inline-flex items-center text-xs font-bold text-emerald-600 dark:text-[#10f5a8]">
            ▲ {deltaText}
          </span>
        </div>
        <div className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-indigo-300/65">{subtext}</div>
      </div>

      {/* Bottom 3 Compact Tabular Rows */}
      <div className="mt-4 space-y-2 border-t border-indigo-500/12 pt-3 text-xs">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-700 dark:text-indigo-100/85">{r.label}</span>
            <div className="flex items-center gap-3 font-mono-num">
              <span className="text-slate-500 dark:text-indigo-300/65">{r.col1}</span>
              <span className="font-bold text-slate-900 dark:text-white">{r.col2}</span>
              <span className={r.trend === 'up' ? 'text-emerald-500 dark:text-[#10f5a8]' : 'text-rose-500 dark:text-[#ff477e]'}>
                {r.trend === 'up' ? '▲' : '▼'}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Orion Horizontal Gradient Progress Bars Card
 * Inspired by "January / February / March" bars in Images #1 and #3.
 */
export const OrionHorizontalBarsCard: React.FC<{
  title: string;
  headline: string;
  delta?: string;
  subtext: string;
  items: { label: string; valueText: string; pct: number; gradient: string }[];
  sourceIds?: string[];
}> = ({ title, headline, delta, subtext, items, sourceIds }) => (
  <div className="civic-card rounded-3xl p-5">
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs font-bold text-slate-600 dark:text-indigo-200/85">{title}</span>
      {sourceIds && <SourcePills ids={sourceIds} compact />}
    </div>
    <div className="mt-1 flex items-baseline gap-2">
      <span className="font-mono-num text-2xl font-extrabold text-slate-950 dark:text-white">{headline}</span>
      {delta && (
        <span className="font-mono-num text-xs font-bold text-emerald-600 dark:text-[#10f5a8]">{delta}</span>
      )}
    </div>
    <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-indigo-300/65">{subtext}</p>

    <div className="mt-4 space-y-3.5">
      {items.map((it) => (
        <div key={it.label} className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700 dark:text-indigo-100/90">{it.label}</span>
            <span className="font-mono-num font-bold text-slate-900 dark:text-white">{it.valueText}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-indigo-950/10 dark:bg-white/8">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${Math.max(6, Math.min(100, it.pct))}%`, background: it.gradient }}
            />
          </div>
        </div>
      ))}
    </div>
  </div>
);

/**
 * Orion Glowing Dual-Wave Dynamics Strip
 * Inspired by the sleek dark "Dynamics 875 · 34%" glowing spline ribbon in Image #1!
 */
export const OrionDynamicsStrip: React.FC<{
  label: string;
  headline: string;
  badgeText: string;
  sublabel: string;
  onAction?: () => void;
}> = ({ label, headline, badgeText, sublabel, onAction }) => (
  <div
    onClick={
      onAction
        ? () => {
            haptics.select();
            onAction();
          }
        : undefined
    }
    className={`orion-ribbon-card group relative flex flex-col items-start justify-between gap-4 overflow-hidden rounded-3xl px-5 py-4 text-white sm:flex-row sm:items-center sm:px-6 ${
      onAction ? 'cursor-pointer transition hover:scale-[1.005]' : ''
    }`}
  >
    <div className="flex items-center gap-4">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-cyan-400/35 bg-cyan-400/12 text-cyan-300 shadow-[0_0_24px_rgba(0,229,255,0.3)]">
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.2">
          <polyline points="4 16 9 11 13 14 20 7" />
          <polyline points="15 7 20 7 20 12" />
        </svg>
      </div>
      <div>
        <div className="text-xs font-bold tracking-wide text-indigo-200/80">{label}</div>
        <div className="font-mono-num text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{headline}</div>
        <div className="text-[11px] font-medium text-cyan-200/75">{sublabel}</div>
      </div>
    </div>

    {/* Glowing Dual Bezier Wave SVG */}
    <div className="flex w-full items-center gap-3 sm:w-auto">
      <svg viewBox="0 0 260 64" className="h-14 w-full max-w-[260px] overflow-visible">
        <defs>
          <linearGradient id="orionWaveA" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#8676ff" />
            <stop offset="55%" stopColor="#00e5ff" />
            <stop offset="100%" stopColor="#10f5a8" />
          </linearGradient>
          <linearGradient id="orionWaveB" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ff477e" />
            <stop offset="55%" stopColor="#8676ff" />
            <stop offset="100%" stopColor="#00e5ff" />
          </linearGradient>
        </defs>
        <path
          d="M 4 50 C 42 50, 58 14, 102 22 C 146 30, 174 44, 212 20 C 232 8, 244 16, 252 18"
          fill="none"
          stroke="url(#orionWaveB)"
          strokeWidth="2.5"
          strokeOpacity="0.65"
        />
        <path
          d="M 4 52 C 36 32, 70 46, 114 28 C 156 11, 188 38, 250 18"
          fill="none"
          stroke="url(#orionWaveA)"
          strokeWidth="3.2"
          strokeLinecap="round"
          style={{ filter: 'drop-shadow(0 0 8px rgba(0,229,255,0.75))' }}
        />
        <circle cx="250" cy="18" r="5" fill="#09091a" stroke="#10f5a8" strokeWidth="3" />
      </svg>

      <div className="shrink-0 text-right">
        <div className="font-mono-num text-sm font-extrabold text-[#10f5a8]">{badgeText}</div>
        {onAction && (
          <div className="mt-1 inline-flex items-center gap-0.5 text-[10.5px] font-bold text-indigo-200 group-hover:text-white">
            <span>Inspect</span>
            <ChevronRight className="h-3 w-3" />
          </div>
        )}
      </div>
    </div>
  </div>
);

/**
 * Orion Icon Stat Tile
 * Inspired by "Total earning 540,320 / Sales 1,205,677" glowing icon tiles in Images #1 & #3.
 */
export const OrionIconStatTile: React.FC<{
  icon: React.ReactNode;
  variant: 'violet' | 'cyan' | 'amber' | 'rose' | 'emerald';
  label: string;
  valueText: string;
  subtext?: string;
  onClick?: () => void;
}> = ({ icon, variant, label, valueText, subtext, onClick }) => (
  <button
    type="button"
    onClick={
      onClick
        ? () => {
            haptics.tap();
            onClick();
          }
        : undefined
    }
    className={`civic-card touch-press flex w-full items-center gap-3.5 rounded-2xl p-3.5 text-left ${
      onClick ? 'civic-card-interactive cursor-pointer' : 'cursor-default'
    }`}
  >
    <div
      className={`orion-icon-${variant} flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white`}
    >
      {icon}
    </div>
    <div className="min-w-0 flex-1">
      <div className="truncate text-[11.5px] font-semibold text-slate-500 dark:text-indigo-300/75">{label}</div>
      <div className="font-mono-num truncate text-lg font-extrabold text-slate-950 dark:text-white">{valueText}</div>
      {subtext && <div className="truncate text-[10.5px] font-medium text-slate-400 dark:text-indigo-300/60">{subtext}</div>}
    </div>
  </button>
);
