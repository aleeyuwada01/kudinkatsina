import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import {
  Activity,
  ArrowLeft,
  Eye,
  Globe2,
  Lock,
  LogOut,
  MapPin,
  Monitor,
  Radio,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Users,
} from 'lucide-react';
import { EChartBox } from '../components/EChartBox';
import { useTheme } from '../components/ThemeContext';
import { getChartTokens } from '../utils/chartTheme';
import { haptics } from '../utils/haptics';

interface AnalyticsPayload {
  ok: boolean;
  generatedAt: string;
  range: string;
  summary: {
    liveActiveNow: number;
    totalEvents: number;
    uniqueSessions: number;
    uniqueVisitors: number;
    topPage: string;
    topCity: string;
  };
  topPages: { tabId: string; label: string; count: number }[];
  topLocations: { country: string; region: string; city: string; count: number; lat: number | null; lng: number | null }[];
  topActions: { eventType: string; count: number }[];
  topLgas: { lga: string; count: number }[];
  deviceBreakdown: { device: string; count: number }[];
  browserBreakdown: { browser: string; count: number }[];
  timeline: { bucket: string; count: number }[];
  recentEvents: {
    id: string;
    created_at: string;
    session_id: string;
    event_type: string;
    page_path: string;
    tab_id: string | null;
    action_detail: string | null;
    country: string | null;
    region: string | null;
    city: string | null;
    device_type: string | null;
    browser: string | null;
  }[];
}

const ADMIN_KEY_STORAGE = 'eagle-eye-kt-admin-key';

function timeAgo(iso: string): string {
  const diff = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export const AdminAnalyticsView: React.FC<{ onExit: () => void }> = ({ onExit }) => {
  const { isDark } = useTheme();
  const t = getChartTokens(isDark);

  const [secretInput, setSecretInput] = useState('');
  const [adminKey, setAdminKey] = useState<string>(() => {
    try {
      return sessionStorage.getItem(ADMIN_KEY_STORAGE) || '';
    } catch {
      return '';
    }
  });
  const [range, setRange] = useState<'24h' | '7d' | '30d' | 'all'>('7d');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<AnalyticsPayload | null>(null);

  const fetchAnalytics = useCallback(
    async (keyToUse: string, activeRange: string) => {
      if (!keyToUse) return;
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/analytics-admin', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-admin-key': keyToUse,
          },
          body: JSON.stringify({ range: activeRange }),
        });
        const json = await res.json().catch(() => null);
        if (res.status === 401) {
          setError('Invalid Eagle Eye access key.');
          setAdminKey('');
          try {
            sessionStorage.removeItem(ADMIN_KEY_STORAGE);
          } catch {}
          return;
        }
        if (!res.ok || !json?.ok) {
          setError(json?.error || `Failed to load analytics (${res.status})`);
          return;
        }
        setData(json as AnalyticsPayload);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Network error loading analytics');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (adminKey) {
      fetchAnalytics(adminKey, range);
    }
  }, [adminKey, range, fetchAnalytics]);

  useEffect(() => {
    if (!adminKey || !autoRefresh) return;
    const id = window.setInterval(() => {
      fetchAnalytics(adminKey, range);
    }, 10_000);
    return () => window.clearInterval(id);
  }, [adminKey, autoRefresh, range, fetchAnalytics]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = secretInput.trim();
    if (!cleaned) return;
    haptics.tap();
    try {
      sessionStorage.setItem(ADMIN_KEY_STORAGE, cleaned);
    } catch {}
    setAdminKey(cleaned);
  };

  const handleLogout = () => {
    haptics.tap();
    try {
      sessionStorage.removeItem(ADMIN_KEY_STORAGE);
    } catch {}
    setAdminKey('');
    setData(null);
    setSecretInput('');
  };

  const timelineOption = useMemo<EChartsOption>(() => {
    const pts = data?.timeline || [];
    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis', backgroundColor: t.tooltipBg, borderColor: t.tooltipBorder, textStyle: { color: t.tooltipText, fontSize: 12 } },
      grid: { left: 10, right: 16, top: 18, bottom: 26, containLabel: true },
      xAxis: { type: 'category', data: pts.map((p) => p.bucket), axisLine: { lineStyle: { color: t.axisLine } }, axisLabel: { color: t.muted, fontSize: 10 } },
      yAxis: { type: 'value', minInterval: 1, splitLine: { lineStyle: { color: t.gridLine } }, axisLabel: { color: t.muted, fontSize: 10 } },
      series: [
        {
          type: 'line',
          smooth: true,
          symbolSize: 6,
          itemStyle: { color: '#10b981' },
          lineStyle: { color: '#10b981', width: 2.5 },
          areaStyle: { color: 'rgba(16, 185, 129, 0.18)' },
          data: pts.map((p) => p.count),
        },
      ],
    };
  }, [data?.timeline, t]);

  const pagesOption = useMemo<EChartsOption>(() => {
    const items = (data?.topPages || []).slice(0, 8);
    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: t.tooltipBg, borderColor: t.tooltipBorder, textStyle: { color: t.tooltipText, fontSize: 12 } },
      grid: { left: 8, right: 34, top: 10, bottom: 20, containLabel: true },
      xAxis: { type: 'value', minInterval: 1, splitLine: { lineStyle: { color: t.gridLine } }, axisLabel: { color: t.muted, fontSize: 10 } },
      yAxis: { type: 'category', inverse: true, data: items.map((i) => i.label), axisLine: { lineStyle: { color: t.axisLine } }, axisLabel: { color: t.text, fontSize: 10.5 } },
      series: [
        {
          type: 'bar',
          barMaxWidth: 18,
          data: items.map((i) => ({ value: i.count, itemStyle: { color: '#008751', borderRadius: [0, 5, 5, 0] } })),
          label: { show: true, position: 'right', color: t.text, fontFamily: 'IBM Plex Mono', fontSize: 10.5 },
        },
      ],
    };
  }, [data?.topPages, t]);

  const deviceOption = useMemo<EChartsOption>(() => {
    const devs = (data?.deviceBreakdown || []).filter((d) => d.count > 0);
    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'item', backgroundColor: t.tooltipBg, borderColor: t.tooltipBorder, textStyle: { color: t.tooltipText, fontSize: 12 } },
      series: [
        {
          type: 'pie',
          radius: ['48%', '76%'],
          label: { color: t.text, fontSize: 11, formatter: '{b}: {d}%' },
          data: devs.map((d) => ({
            name: d.device.charAt(0).toUpperCase() + d.device.slice(1),
            value: d.count,
            itemStyle: {
              color: d.device === 'mobile' ? '#10b981' : d.device === 'tablet' ? '#f59e0b' : '#0ea5e9',
            },
          })),
        },
      ],
    };
  }, [data?.deviceBreakdown, t]);

  // Auth Gate Screen
  if (!adminKey) {
    return (
      <div className="bg-naija-canvas flex min-h-screen items-center justify-center p-4">
        <div className="civic-card w-full max-w-md rounded-3xl p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#008751] text-white shadow-sm">
              <Eye className="h-5 w-5" />
            </div>
            <button
              type="button"
              onClick={onExit}
              className="touch-press inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-950 dark:border-white/10 dark:text-slate-300"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Public Site
            </button>
          </div>

          <div className="mt-5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10.5px] font-bold text-[#006b3f] dark:text-emerald-300">
              <Lock className="h-3 w-3" /> HIDDEN TELEMETRY ENDPOINT
            </div>
            <h1 className="font-editorial mt-2 text-2xl font-extrabold text-slate-950 dark:text-white">
              Eagle Eye · Visitor Analytics
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Real-time KudinKatsina visitor tracking, geo-locations, most visited pages, and citizen actions backed by Supabase.
            </p>
          </div>

          <form onSubmit={handleLogin} className="mt-5 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Admin Access Key
              </label>
              <input
                type="password"
                value={secretInput}
                onChange={(e) => setSecretInput(e.target.value)}
                placeholder="Enter Eagle Eye access key..."
                autoFocus
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 focus:border-[#008751] focus:outline-none dark:border-white/15 dark:bg-[#161922] dark:text-white"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="touch-press flex w-full items-center justify-center gap-2 rounded-xl bg-[#008751] py-2.5 text-sm font-bold text-white shadow-xs hover:bg-[#006b3f]"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Unlock Eagle Eye Dashboard</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-naija-canvas min-h-screen px-3 py-5 text-slate-900 sm:px-6 dark:text-slate-100">
      <div className="mx-auto max-w-[1340px] space-y-5">
        {/* Top Admin Header */}
        <header className="civic-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#008751] text-white">
              <Eye className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-editorial text-lg font-extrabold text-slate-950 sm:text-xl dark:text-white">
                  Eagle Eye · Real-Time Analytics
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                  <span className="h-1.5 w-1.5 animate-ping rounded-full bg-emerald-500" />
                  LIVE SUPABASE
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {data?.generatedAt ? `Last synced ${timeAgo(data.generatedAt)}` : 'Connecting to EagleEye...'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Time Range Pills */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-0.5 text-xs dark:border-white/10 dark:bg-white/[0.05]">
              {(['24h', '7d', '30d', 'all'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`rounded-lg px-2.5 py-1 font-semibold uppercase transition ${
                    range === r
                      ? 'bg-white text-slate-950 shadow-xs dark:bg-white/15 dark:text-white'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              className={`touch-press inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                autoRefresh
                  ? 'border-emerald-500/40 bg-emerald-500/12 text-[#006b3f] dark:text-emerald-300'
                  : 'border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
              }`}
            >
              <Radio className="h-3.5 w-3.5" />
              <span>{autoRefresh ? '10s Auto' : 'Paused'}</span>
            </button>

            <button
              type="button"
              onClick={() => fetchAnalytics(adminKey, range)}
              disabled={loading}
              className="touch-press inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={onExit}
              className="touch-press inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Site
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="touch-press inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300"
            >
              <LogOut className="h-3.5 w-3.5" /> Lock
            </button>
          </div>
        </header>

        {error && (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {/* 4 Real-Time KPI Cards */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="civic-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Live Active (5m)</span>
              <Radio className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="font-mono-num mt-2 text-2xl font-extrabold text-emerald-600 sm:text-3xl dark:text-emerald-400">
              {data?.summary.liveActiveNow ?? 0}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">Active sessions right now</div>
          </div>

          <div className="civic-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Total Events</span>
              <Activity className="h-4 w-4 text-sky-500" />
            </div>
            <div className="font-mono-num mt-2 text-2xl font-extrabold text-slate-950 sm:text-3xl dark:text-white">
              {(data?.summary.totalEvents ?? 0).toLocaleString()}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">Page views &amp; citizen actions</div>
          </div>

          <div className="civic-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Unique Visitors</span>
              <Users className="h-4 w-4 text-violet-500" />
            </div>
            <div className="font-mono-num mt-2 text-2xl font-extrabold text-slate-950 sm:text-3xl dark:text-white">
              {(data?.summary.uniqueVisitors ?? 0).toLocaleString()}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              {data?.summary.uniqueSessions ?? 0} unique sessions
            </div>
          </div>

          <div className="civic-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Top Page &amp; City</span>
              <Globe2 className="h-4 w-4 text-amber-500" />
            </div>
            <div className="font-editorial mt-2 truncate text-base font-extrabold text-slate-950 sm:text-lg dark:text-white">
              {data?.summary.topPage ?? 'Overview'}
            </div>
            <div className="mt-0.5 truncate text-[11px] text-slate-500">
              Top location: {data?.summary.topCity ?? '—'}
            </div>
          </div>
        </div>

        {/* Charts Row 1: Timeline + Most Visited Pages */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="civic-card rounded-2xl p-4 sm:p-5 lg:col-span-7">
            <h2 className="font-editorial text-base font-bold text-slate-950 dark:text-white">
              Traffic Timeline ({range.toUpperCase()})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Visitor page views and interactive actions over time
            </p>
            <div className="mt-3">
              <EChartBox option={timelineOption} height={240} />
            </div>
          </div>

          <div className="civic-card rounded-2xl p-4 sm:p-5 lg:col-span-5">
            <h2 className="font-editorial text-base font-bold text-slate-950 dark:text-white">
              Most Visited Pages &amp; Modules
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ranked by total visits &amp; interactions
            </p>
            <div className="mt-3">
              <EChartBox option={pagesOption} height={240} />
            </div>
          </div>
        </div>

        {/* Charts Row 2: Visitor Locations + Device Split + Citizen Actions */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="civic-card rounded-2xl p-4 sm:p-5 lg:col-span-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-editorial text-base font-bold text-slate-950 dark:text-white">
                  Visitor Locations (Geo)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  City, region &amp; country captured per visit
                </p>
              </div>
              <MapPin className="h-4 w-4 text-[#008751]" />
            </div>
            <div className="mt-3 space-y-2">
              {(data?.topLocations || []).length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">No location data recorded yet.</div>
              ) : (
                (data?.topLocations || []).slice(0, 8).map((loc) => (
                  <div
                    key={`${loc.country}-${loc.city}`}
                    className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-2 text-xs dark:border-white/[0.07] dark:bg-white/[0.03]"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-bold text-slate-900 dark:text-white">
                        {loc.city}, {loc.country}
                      </div>
                      <div className="text-[10.5px] text-slate-500">
                        {loc.region || 'Region N/A'}
                        {loc.lat !== null && loc.lng !== null
                          ? ` · ${loc.lat.toFixed(2)}, ${loc.lng.toFixed(2)}`
                          : ''}
                      </div>
                    </div>
                    <span className="font-mono-num rounded-lg bg-emerald-500/15 px-2 py-0.5 font-bold text-[#006b3f] dark:text-emerald-300">
                      {loc.count}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="civic-card rounded-2xl p-4 sm:p-5 lg:col-span-4">
            <h2 className="font-editorial text-base font-bold text-slate-950 dark:text-white">
              Device Split
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Mobile vs Desktop vs Tablet sessions
            </p>
            <div className="mt-2">
              <EChartBox option={deviceOption} height={220} />
            </div>
          </div>

          <div className="civic-card rounded-2xl p-4 sm:p-5 lg:col-span-3">
            <h2 className="font-editorial text-base font-bold text-slate-950 dark:text-white">
              Action Types
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Breakdown by citizen interaction
            </p>
            <div className="mt-3 space-y-2">
              {(data?.topActions || []).map((a) => (
                <div
                  key={a.eventType}
                  className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-2 text-xs dark:border-white/[0.07] dark:bg-white/[0.03]"
                >
                  <span className="font-mono-num font-semibold text-slate-700 dark:text-slate-200">
                    {a.eventType}
                  </span>
                  <span className="font-mono-num font-bold text-[#008751] dark:text-emerald-400">
                    {a.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Live Real-Time Visitor Event Feed */}
        <div className="civic-card overflow-hidden rounded-2xl">
          <div className="border-b border-slate-200/80 px-4 py-3.5 sm:px-5 dark:border-white/[0.08]">
            <h2 className="font-editorial text-base font-bold text-slate-950 dark:text-white">
              Live Visitor Activity Stream (Latest 60)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-slate-200/80 bg-slate-50 text-[10.5px] uppercase tracking-wider text-slate-500 dark:border-white/[0.08] dark:bg-white/[0.03]">
                <tr>
                  <th className="px-4 py-2.5">Time</th>
                  <th className="px-4 py-2.5">Action</th>
                  <th className="px-4 py-2.5">Page / Tab</th>
                  <th className="px-4 py-2.5">Detail</th>
                  <th className="px-4 py-2.5">Location</th>
                  <th className="px-4 py-2.5">Device</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 dark:divide-white/[0.06]">
                {(data?.recentEvents || []).map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                    <td className="font-mono-num whitespace-nowrap px-4 py-2.5 text-slate-500">
                      {timeAgo(ev.created_at)}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="font-mono-num rounded-md bg-emerald-500/12 px-2 py-0.5 text-[10.5px] font-bold text-[#006b3f] dark:text-emerald-300">
                        {ev.event_type}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-white">
                      {ev.tab_id || ev.page_path}
                    </td>
                    <td className="max-w-[220px] truncate px-4 py-2.5 text-slate-600 dark:text-slate-300">
                      {ev.action_detail || '—'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-slate-700 dark:text-slate-300">
                      {ev.city || 'Unknown'}, {ev.country || 'NG'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        {ev.device_type === 'mobile' ? (
                          <Smartphone className="h-3.5 w-3.5" />
                        ) : (
                          <Monitor className="h-3.5 w-3.5" />
                        )}
                        {ev.device_type} · {ev.browser}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminAnalyticsView;
