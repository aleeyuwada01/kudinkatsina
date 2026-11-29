import React from 'react';
import { SourcePills } from './SourcePills';

interface SectionVisualBannerProps {
  image: string;
  alt: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  metricLabel?: string;
  metricValue?: string;
  sourceIds?: string[];
  accentColor?: 'emerald' | 'rose' | 'amber' | 'sky';
}

export const SectionVisualBanner: React.FC<SectionVisualBannerProps> = ({
  image,
  alt,
  eyebrow,
  title,
  subtitle,
  icon,
  metricLabel,
  metricValue,
  sourceIds,
  accentColor = 'emerald',
}) => {
  const pillStyle =
    accentColor === 'rose'
      ? 'bg-rose-500/25 text-rose-100 ring-rose-300/35'
      : accentColor === 'amber'
        ? 'bg-amber-500/25 text-amber-100 ring-amber-300/35'
        : accentColor === 'sky'
          ? 'bg-sky-500/25 text-sky-100 ring-sky-300/35'
          : 'bg-emerald-500/25 text-emerald-100 ring-emerald-300/35';

  return (
    <section className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-950 shadow-sm dark:border-white/[0.1]">
      <img
        src={image}
        alt={alt}
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover object-center opacity-75"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#06130e]/95 via-[#091a14]/75 to-[#091a14]/40" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/25" />

      <div className="relative z-10 flex min-h-[126px] flex-col justify-between gap-2.5 p-3.5 sm:min-h-[168px] sm:gap-3 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={`inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wide uppercase ring-1 backdrop-blur-md sm:py-1 sm:text-[10.5px] ${pillStyle}`}>
            {icon}
            <span className="truncate">{eyebrow}</span>
          </span>
          <span className="hidden rounded-full bg-black/45 px-2.5 py-0.5 text-[10px] font-medium text-white/75 backdrop-blur-sm sm:inline-flex">
            Illustrative editorial visual
          </span>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h2 className="font-editorial text-base font-extrabold leading-snug text-white sm:text-2xl">
              {title}
            </h2>
            <p className="mt-0.5 line-clamp-2 max-w-2xl text-[11.5px] text-slate-200/90 sm:mt-1 sm:text-[13px]">
              {subtitle}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {metricValue && (
              <div className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-black/55 px-2.5 py-1 backdrop-blur-md sm:block sm:px-3 sm:py-1.5 sm:text-right">
                {metricLabel && <div className="text-[9px] font-semibold uppercase tracking-wide text-slate-300 sm:text-[9.5px]">{metricLabel}</div>}
                <div className="font-mono-num text-xs font-extrabold text-emerald-300 sm:text-base">{metricValue}</div>
              </div>
            )}
            {sourceIds && sourceIds.length > 0 && (
              <div className="hidden sm:block">
                <SourcePills ids={sourceIds} compact />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
