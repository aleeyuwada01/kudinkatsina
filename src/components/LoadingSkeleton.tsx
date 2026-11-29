import React from 'react';
import { Landmark, MapPin, ShieldCheck } from 'lucide-react';

interface TopProgressBarProps {
  /** Incrementing key retriggers a smooth non-blocking top sweep */
  pulseKey: number;
  active: boolean;
}

/**
 * Slim emerald-gold navigation progress hairline at the very top of the viewport.
 */
export const TopProgressBar: React.FC<TopProgressBarProps> = ({ pulseKey, active }) => {
  if (!active) return null;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[2.5px] overflow-hidden bg-transparent"
    >
      <div
        key={pulseKey}
        className="animate-topbar-sweep h-full w-full origin-left bg-gradient-to-r from-[#008751] via-amber-400 to-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.6)]"
      />
    </div>
  );
};

interface TabContentSkeletonProps {
  variant?: 'default' | 'game3d' | 'map' | 'admin';
  label?: string;
}

/**
 * Clean, layout-matched shimmer skeleton so tab switches & lazy views feel natural and calm.
 */
export const TabContentSkeleton: React.FC<TabContentSkeletonProps> = ({
  variant = 'default',
  label,
}) => {
  if (variant === 'game3d') {
    return (
      <div className="animate-tab-in space-y-4">
        <div className="civic-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-2">
              <div className="shimmer-box h-4 w-44 rounded-full" />
              <div className="shimmer-box h-6 w-64 max-w-full rounded-lg" />
            </div>
            <div className="shimmer-box h-8 w-24 rounded-xl" />
          </div>
          <div className="shimmer-box mt-4 h-2 w-full rounded-full" />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="civic-card relative flex h-[250px] flex-col items-center justify-center gap-2.5 overflow-hidden rounded-2xl bg-[#0d1714] p-4 sm:h-[360px] lg:col-span-7">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/35 bg-amber-500/15 text-amber-300">
              <Landmark className="h-6 w-6 animate-pulse" />
            </div>
            <div className="text-xs font-bold text-amber-100">
              {label || 'Preparing Gobarau Minaret 3D World…'}
            </div>
            <div className="h-1.5 w-36 overflow-hidden rounded-full bg-white/10">
              <div className="shimmer-box h-full w-full rounded-full bg-emerald-500/40" />
            </div>
          </div>

          <div className="civic-card space-y-3 rounded-2xl p-4 sm:p-5 lg:col-span-5">
            <div className="flex justify-between gap-2">
              <div className="shimmer-box h-5 w-36 rounded-lg" />
              <div className="shimmer-box h-5 w-24 rounded-lg" />
            </div>
            <div className="shimmer-box h-6 w-4/5 rounded-lg" />
            <div className="shimmer-box h-24 w-full rounded-xl" />
            <div className="shimmer-box h-20 w-full rounded-xl" />
            <div className="shimmer-box h-12 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'map') {
    return (
      <div className="animate-tab-in space-y-4">
        <div className="civic-card rounded-2xl p-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-[#008751] dark:text-emerald-400">
              <MapPin className="h-4 w-4 animate-pulse" />
            </div>
            <div className="space-y-1.5">
              <div className="shimmer-box h-4 w-48 rounded-md" />
              <div className="shimmer-box h-3 w-32 rounded-md" />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="shimmer-box h-[340px] rounded-2xl lg:col-span-7" />
          <div className="space-y-3 lg:col-span-5">
            <div className="shimmer-box h-28 rounded-2xl" />
            <div className="shimmer-box h-48 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'admin') {
    return (
      <div className="bg-naija-canvas flex min-h-screen items-center justify-center p-4">
        <div className="civic-card w-full max-w-md space-y-4 rounded-2xl p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-[#008751] dark:text-emerald-400">
            <ShieldCheck className="h-6 w-6 animate-pulse" />
          </div>
          <div className="text-sm font-bold text-slate-900 dark:text-white">
            {label || 'Connecting to Eagle Eye Telemetry…'}
          </div>
          <div className="space-y-2">
            <div className="shimmer-box h-3 w-3/4 mx-auto rounded-full" />
            <div className="shimmer-box h-2.5 w-1/2 mx-auto rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-tab-in space-y-4">
      {/* Header Banner Skeleton */}
      <div className="civic-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="shimmer-box h-4 w-36 rounded-full" />
            <div className="shimmer-box h-6 w-64 max-w-full rounded-lg" />
            <div className="shimmer-box h-3.5 w-80 max-w-full rounded-md" />
          </div>
          <div className="shimmer-box h-9 w-28 rounded-xl" />
        </div>
      </div>

      {/* 3 KPI Tiles Skeleton */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((k) => (
          <div key={k} className="civic-card space-y-2.5 rounded-2xl p-4">
            <div className="shimmer-box h-3 w-24 rounded-md" />
            <div className="shimmer-box h-7 w-32 rounded-lg" />
            <div className="shimmer-box h-3 w-40 rounded-md" />
          </div>
        ))}
      </div>

      {/* Main Content Split Skeleton */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="civic-card space-y-3 rounded-2xl p-4 lg:col-span-7">
          <div className="shimmer-box h-5 w-44 rounded-md" />
          <div className="shimmer-box h-52 w-full rounded-xl" />
        </div>
        <div className="civic-card space-y-3 rounded-2xl p-4 lg:col-span-5">
          <div className="shimmer-box h-5 w-36 rounded-md" />
          <div className="shimmer-box h-16 w-full rounded-xl" />
          <div className="shimmer-box h-16 w-full rounded-xl" />
          <div className="shimmer-box h-14 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
};
