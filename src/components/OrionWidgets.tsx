import React from 'react';
import { ChevronRight } from 'lucide-react';
import { SourcePills } from './SourcePills';
import { haptics } from '../utils/haptics';

/**
 * Clean Editorial Multi-Segment Activity Bar + Tabular Breakdown
 */
export const OrionActivityBar: React.FC<{
  title: string;
  segments: { label: string; valueText: string; pct: number; color: string }[];
  sourceIds?: string[];
}> = ({ title, segments, sourceIds }) => (
  <div className="space-y-3">
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{title}</span>
      {sourceIds && <SourcePills ids={sourceIds} compact />}
    </div>

    <div className="flex h-2 w-full gap-1 overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/[0.07]">
      {segments.map((seg) => (
        <div
          key={seg.label}
          style={{ width: `${Math.max(4, seg.pct)}%`, backgroundColor: seg.color }}
          title={`${seg.label}: ${seg.valueText} (${seg.pct}%)`}
          className="h-full rounded-full transition-all duration-500"
        />
      ))}
    </div>

    <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
      {segments.map((seg) => (
        <div key={seg.label} className="flex items-center justify-between gap-2 py-2.5 text-sm">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: seg.color }} />
            <span className="truncate text-xs font-medium text-slate-700 sm:text-[13px] dark:text-slate-200">{seg.label}</span>
          </div>
          <div className="flex shrink-0 items-center gap-3 font-mono-num text-xs">
            <span className="font-semibold text-slate-950 dark:text-white">{seg.valueText}</span>
            <span className="w-9 text-right text-slate-500 dark:text-slate-400">{seg.pct}%</span>
          </div>
        </div>
      ))}
    </div>
  </div>
);

/**
 * Clean Circular Progress Ring Card (No excessive glow)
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
  const r = 27;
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
      <div className="relative flex h-15 w-15 shrink-0 items-center justify-center">
        <svg viewBox="0 0 68 68" className="h-full w-full -rotate-90">
          <circle
            cx="34"
            cy="34"
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth="4.5"
            className="text-slate-200 dark:text-white/10"
          />
          <circle
            cx="34"
            cy="34"
            r={r}
            fill="none"
            stroke={strokeColor}
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
          />
        </svg>
        <span className="font-mono-num absolute text-xs font-bold text-slate-900 dark:text-white">
          {Math.round(clamped)}%
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</div>
        <div className="font-mono-num mt-0.5 truncate text-lg font-bold text-slate-950 sm:text-xl dark:text-white">
          {valueText}
        </div>
        <div className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">{subtext}</div>
      </div>
    </div>
  );
};

/**
 * Clean Editorial Vertical Equalizer Bar Card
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
    <div className="civic-card flex flex-col justify-between rounded-2xl p-5 sm:p-6">
      <div>
        <div className="mb-5 flex h-20 items-end justify-between gap-1.5 px-1">
          {bars.map((val, idx) => {
            const norm = Math.max(0.24, val / maxVal);
            const hPct = Math.round(norm * 92);
            const isPeak = val >= maxVal * 0.9;
            return (
              <div key={idx} className="flex h-full flex-1 flex-col items-center justify-end">
                <span
                  className="w-full max-w-[10px] rounded-full transition-all duration-500"
                  style={{
                    height: `${hPct}%`,
                    backgroundColor: isPeak ? '#008751' : idx >= 9 ? '#10b981' : '#6366f1',
                    opacity: isPeak ? 1 : 0.78,
                  }}
                />
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">{title}</div>
          {sourceIds && <SourcePills ids={sourceIds} compact />}
        </div>

        <div className="mt-1 flex items-baseline gap-2.5">
          <span className="font-mono-num text-2xl font-bold text-slate-950 dark:text-white">{valueText}</span>
          <span className="font-mono-num text-xs font-semibold text-[#008751] dark:text-emerald-400">
            {deltaText}
          </span>
        </div>
        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtext}</div>
      </div>

      <div className="mt-4 space-y-2.5 border-t border-slate-200/80 pt-3.5 text-xs dark:border-white/[0.08]">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-2">
            <span className="font-medium text-slate-700 dark:text-slate-300">{r.label}</span>
            <div className="flex items-center gap-3 font-mono-num">
              <span className="text-slate-500 dark:text-slate-400">{r.col1}</span>
              <span className="font-semibold text-slate-950 dark:text-white">{r.col2}</span>
              <span className={r.trend === 'up' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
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
 * Clean Horizontal Progress Bars Card
 */
export const OrionHorizontalBarsCard: React.FC<{
  title: string;
  headline: string;
  delta?: string;
  subtext: string;
  items: { label: string; valueText: string; pct: number; gradient: string }[];
  sourceIds?: string[];
}> = ({ title, headline, delta, subtext, items, sourceIds }) => (
  <div className="civic-card rounded-2xl p-5 sm:p-6">
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{title}</span>
      {sourceIds && <SourcePills ids={sourceIds} compact />}
    </div>
    <div className="mt-1 flex items-baseline gap-2.5">
      <span className="font-mono-num text-2xl font-bold text-slate-950 dark:text-white">{headline}</span>
      {delta && <span className="font-mono-num text-xs font-semibold text-[#008751] dark:text-emerald-400">{delta}</span>}
    </div>
    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtext}</p>

    <div className="mt-5 space-y-3.5">
      {items.map((it) => (
        <div key={it.label} className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-200">{it.label}</span>
            <span className="font-mono-num font-semibold text-slate-950 dark:text-white">{it.valueText}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/[0.07]">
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
 * Clean Editorial Dynamics Strip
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
    className={`orion-ribbon-card group flex flex-col items-start justify-between gap-4 rounded-2xl px-5 py-4 text-white sm:flex-row sm:items-center sm:px-6 ${
      onAction ? 'cursor-pointer transition hover:border-white/25' : ''
    }`}
  >
    <div>
      <div className="text-xs font-medium text-slate-400">{label}</div>
      <div className="font-mono-num mt-0.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">{headline}</div>
      <div className="mt-0.5 text-xs text-slate-400">{sublabel}</div>
    </div>

    <div className="flex w-full items-center justify-between gap-4 sm:w-auto">
      <svg viewBox="0 0 220 50" className="h-11 w-44 overflow-visible">
        <path
          d="M 4 40 C 38 40, 56 14, 96 20 C 134 26, 160 34, 212 12"
          fill="none"
          stroke="#10b981"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M 4 44 C 46 28, 86 38, 134 22 C 166 12, 186 24, 212 18"
          fill="none"
          stroke="#6366f1"
          strokeWidth="1.8"
          strokeOpacity="0.65"
        />
        <circle cx="212" cy="12" r="4" fill="#111318" stroke="#10b981" strokeWidth="2.5" />
      </svg>

      <div className="shrink-0 text-right">
        <div className="font-mono-num text-sm font-bold text-emerald-400">{badgeText}</div>
        {onAction && (
          <div className="mt-0.5 inline-flex items-center gap-0.5 text-xs font-medium text-slate-300 group-hover:text-white">
            <span>Open Radar</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </div>
        )}
      </div>
    </div>
  </div>
);

/**
 * Clean Editorial Icon Stat Tile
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
    <div className={`orion-icon-${variant} flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white`}>
      {icon}
    </div>
    <div className="min-w-0 flex-1">
      <div className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">{label}</div>
      <div className="font-mono-num truncate text-base font-bold text-slate-950 dark:text-white">{valueText}</div>
      {subtext && <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">{subtext}</div>}
    </div>
  </button>
);
