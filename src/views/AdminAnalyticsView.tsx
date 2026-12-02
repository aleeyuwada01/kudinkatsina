import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import {
  Activity,
  ArrowLeft,
  CalendarClock,
  Download,
  Eye,
  FileText,
  Gamepad2,
  Globe2,
  LayoutDashboard,
  Lock,
  LogOut,
  MapPin,
  MessageSquareText,
  Monitor,
  Puzzle,
  Radio,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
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
  engagement?: {
    cardDownloads: number;
    cardShares: number;
    cartoonGenerations?: number;
    dailyPosters: number;
    gamePlays: number;
    quizzesSolved: number;
    gameCompletions: number;
    aiQuestions: number;
    lgaChecks: number;
    foiDrafts: number;
    dataDownloads: number;
    projectInspects: number;
  };
  topPages: { tabId: string; label: string; count: number }[];
  topLocations: { country: string; region: string; city: string; count: number; lat: number | null; lng: number | null }[];
  countryBreakdown?: { country: string; count: number }[];
  topActions: { eventType: string; count: number }[];
  topLgas: { lga: string; count: number }[];
  topCards?: { item: string; count: number }[];
  topGameStations?: { item: string; count: number }[];
  topAiQuestions?: { item: string; count: number }[];
  deviceKinds?: { kind: string; count: number }[];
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
    latitude?: number | null;
    longitude?: number | null;
    device_type: string | null;
    device_kind?: string | null;
    browser: string | null;
  }[];
}

type AdminSection = 'overview' | 'engagement' | 'locations' | 'devices' | 'live';
type FeedFilter = 'all' | 'cards' | 'game' | 'ai' | 'lga' | 'nav';

const ADMIN_KEY_STORAGE = 'eagle-eye-kt-admin-key';

const EVENT_LABELS: Record<string, { label: string; color: string }> = {
  page_view: { label: 'Page View', color: 'bg-slate-500/15 text-slate-700 dark:text-slate-300' },
  tab_switch: { label: 'Tab Switch', color: 'bg-sky-500/15 text-sky-700 dark:text-sky-300' },
  card_download: { label: 'Card Download', color: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300' },
  card_share: { label: 'Card Share', color: 'bg-teal-500/15 text-teal-800 dark:text-teal-300' },
  cartoon_generate: { label: 'AI Cartoon', color: 'bg-amber-500/20 text-amber-900 dark:text-amber-200' },
  daily_poster_download: { label: 'Decide Poster DL', color: 'bg-amber-500/15 text-amber-800 dark:text-amber-300' },
  daily_poster_share: { label: 'Decide Share', color: 'bg-orange-500/15 text-orange-800 dark:text-orange-300' },
  feynman_play: { label: '3D Game Play', color: 'bg-violet-500/15 text-violet-800 dark:text-violet-300' },
  feynman_quiz: { label: '3D Quiz Solved', color: 'bg-purple-500/15 text-purple-800 dark:text-purple-300' },
  feynman_complete: { label: '3D Game 8/8 🏆', color: 'bg-amber-500/20 text-amber-900 dark:text-amber-200' },
  ai_chat: { label: 'AI Question', color: 'bg-indigo-500/15 text-indigo-800 dark:text-indigo-300' },
  lga_check: { label: 'LGA Check', color: 'bg-green-500/15 text-green-800 dark:text-green-300' },
  foi_draft: { label: 'FOI Letter', color: 'bg-rose-500/15 text-rose-800 dark:text-rose-300' },
  data_download: { label: 'CSV/JSON DL', color: 'bg-cyan-500/15 text-cyan-800 dark:text-cyan-300' },
  project_inspect: { label: 'Project Audit', color: 'bg-fuchsia-500/15 text-fuchsia-800 dark:text-fuchsia-300' },
};

const PaginationBar: React.FC<{
  page: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (next: number) => void;
}> = ({ page, totalItems, pageSize, onPageChange }) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalPages <= 1) return null;
  return (
    <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5 text-[11px] dark:border-white/[0.07]">
      <span className="font-mono-num text-slate-500 dark:text-slate-400">
        Page {page}/{totalPages} ({totalItems})
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          className="touch-press rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 disabled:opacity-40 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-200"
        >
          Prev
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          className="touch-press rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 disabled:opacity-40 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-200"
        >
          Next
        </button>
      </div>
    </div>
  );
};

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

  const [section, setSection] = useState<AdminSection>('overview');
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

  const [feedFilter, setFeedFilter] = useState<FeedFilter>('all');
  const [feedPage, setFeedPage] = useState(1);
  const [feedPageSize, setFeedPageSize] = useState(15);
  const [locPage, setLocPage] = useState(1);
  const [cardsPage, setCardsPage] = useState(1);
  const [lgasPage, setLgasPage] = useState(1);
  const [gameAiPage, setGameAiPage] = useState(1);
  const [deviceKindPage, setDeviceKindPage] = useState(1);

  useEffect(() => {
    setFeedPage(1);
  }, [feedFilter, feedPageSize, range]);

  useEffect(() => {
    setLocPage(1);
    setCardsPage(1);
    setLgasPage(1);
    setGameAiPage(1);
    setDeviceKindPage(1);
  }, [range]);

  const fetchAnalytics = useCallback(async (keyToUse: string, activeRange: string) => {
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
  }, []);

  useEffect(() => {
    if (adminKey) fetchAnalytics(adminKey, range);
  }, [adminKey, range, fetchAnalytics]);

  useEffect(() => {
    if (!adminKey || !autoRefresh) return;
    const id = window.setInterval(() => fetchAnalytics(adminKey, range), 10_000);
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

  const filteredEvents = useMemo(() => {
    const list = data?.recentEvents || [];
    if (feedFilter === 'all') return list;
    if (feedFilter === 'cards') {
      return list.filter((e) =>
        ['card_download', 'card_share', 'cartoon_generate', 'daily_poster_download', 'daily_poster_share'].includes(
          e.event_type
        )
      );
    }
    if (feedFilter === 'game') {
      return list.filter((e) => ['feynman_play', 'feynman_quiz', 'feynman_complete'].includes(e.event_type));
    }
    if (feedFilter === 'ai') return list.filter((e) => e.event_type === 'ai_chat');
    if (feedFilter === 'lga') {
      return list.filter((e) => ['lga_check', 'foi_draft', 'data_download', 'project_inspect'].includes(e.event_type));
    }
    return list.filter((e) => ['page_view', 'tab_switch'].includes(e.event_type));
  }, [data?.recentEvents, feedFilter]);

  const pagedFeedEvents = useMemo(() => {
    const start = (feedPage - 1) * feedPageSize;
    return filteredEvents.slice(start, start + feedPageSize);
  }, [filteredEvents, feedPage, feedPageSize]);

  const combinedGameAi = useMemo(
    () => [...(data?.topGameStations || []), ...(data?.topAiQuestions || [])],
    [data?.topGameStations, data?.topAiQuestions]
  );

  const pagedLocations = useMemo(() => (data?.topLocations || []).slice((locPage - 1) * 8, locPage * 8), [data?.topLocations, locPage]);
  const pagedCards = useMemo(() => (data?.topCards || []).slice((cardsPage - 1) * 6, cardsPage * 6), [data?.topCards, cardsPage]);
  const pagedLgas = useMemo(() => (data?.topLgas || []).slice((lgasPage - 1) * 6, lgasPage * 6), [data?.topLgas, lgasPage]);
  const pagedGameAi = useMemo(() => combinedGameAi.slice((gameAiPage - 1) * 6, gameAiPage * 6), [combinedGameAi, gameAiPage]);
  const pagedDeviceKinds = useMemo(() => (data?.deviceKinds || []).slice((deviceKindPage - 1) * 8, deviceKindPage * 8), [data?.deviceKinds, deviceKindPage]);

  const timelineOption = useMemo<EChartsOption>(() => {
    const pts = data?.timeline || [];
    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis', backgroundColor: t.tooltipBg, borderColor: t.tooltipBorder, textStyle: { color: t.tooltipText, fontSize: 12 } },
      grid: { left: 10, right: 16, top: 18, bottom: 26, containLabel: true },
      xAxis: { type: 'category', data: pts.map((p) => p.bucket), axisLine: { lineStyle: { color: t.axisLine } }, axisLabel: { color: t.muted, fontSize: 10 } },
      yAxis: { type: 'value', minInterval: 1, splitLine: { lineStyle: { color: t.gridLine } }, axisLabel: { color: t.muted, fontSize: 10 } },
      series: [{
        type: 'line',
        smooth: true,
        symbolSize: 6,
        itemStyle: { color: '#10b981' },
        lineStyle: { color: '#10b981', width: 2.5 },
        areaStyle: { color: 'rgba(16, 185, 129, 0.18)' },
        data: pts.map((p) => p.count),
      }],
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
      series: [{
        type: 'bar',
        barMaxWidth: 18,
        data: items.map((i) => ({ value: i.count, itemStyle: { color: '#008751', borderRadius: [0, 5, 5, 0] } })),
        label: { show: true, position: 'right', color: t.text, fontFamily: 'IBM Plex Mono', fontSize: 10.5 },
      }],
    };
  }, [data?.topPages, t]);

  const geoChartOption = useMemo<EChartsOption>(() => {
    const locs = (data?.topLocations || []).slice(0, 10);
    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: t.tooltipBg, borderColor: t.tooltipBorder, textStyle: { color: t.tooltipText, fontSize: 12 } },
      grid: { left: 8, right: 34, top: 8, bottom: 18, containLabel: true },
      xAxis: { type: 'value', minInterval: 1, splitLine: { lineStyle: { color: t.gridLine } }, axisLabel: { color: t.muted, fontSize: 10 } },
      yAxis: {
        type: 'category',
        inverse: true,
        data: locs.map((l) => `${l.city}, ${l.country}`),
        axisLine: { lineStyle: { color: t.axisLine } },
        axisLabel: { color: t.text, fontSize: 10.5 },
      },
      series: [{
        type: 'bar',
        barMaxWidth: 18,
        data: locs.map((l) => ({ value: l.count, itemStyle: { color: '#f59e0b', borderRadius: [0, 5, 5, 0] } })),
        label: { show: true, position: 'right', color: t.text, fontFamily: 'IBM Plex Mono', fontSize: 10.5 },
      }],
    };
  }, [data?.topLocations, t]);

  const deviceOption = useMemo<EChartsOption>(() => {
    const devs = (data?.deviceBreakdown || []).filter((d) => d.count > 0);
    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'item', backgroundColor: t.tooltipBg, borderColor: t.tooltipBorder, textStyle: { color: t.tooltipText, fontSize: 12 } },
      series: [{
        type: 'pie',
        radius: ['48%', '76%'],
        label: { color: t.text, fontSize: 11, formatter: '{b}: {d}%' },
        data: devs.map((d) => ({
          name: d.device.charAt(0).toUpperCase() + d.device.slice(1),
          value: d.count,
          itemStyle: { color: d.device === 'mobile' ? '#10b981' : d.device === 'tablet' ? '#f59e0b' : '#0ea5e9' },
        })),
      }],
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
              Real-time KudinKatsina visitor tracking, GPS/IP locations, device brands, share card downloads, and 3D game activity.
            </p>
          </div>
          <form onSubmit={handleLogin} className="mt-5 space-y-3">
            <div>
              <label htmlFor="admin-access-key" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Admin Access Key
              </label>
              <input
                id="admin-access-key"
                name="adminAccessKey"
                autoComplete="current-password"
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

  const eng = data?.engagement;
  const navItems: { id: AdminSection; label: string; icon: React.ComponentType<{ className?: string }>; badge?: string | number }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard, badge: data?.summary.totalEvents ?? 0 },
    { id: 'engagement', label: 'Engagement', icon: Sparkles },
    { id: 'locations', label: 'Locations (Geo)', icon: Globe2, badge: data?.topLocations?.length ?? 0 },
    { id: 'devices', label: 'Device Kinds', icon: Smartphone, badge: data?.deviceKinds?.length ?? 0 },
    { id: 'live', label: 'Live Feed', icon: Activity, badge: data?.recentEvents?.length ?? 0 },
  ];

  return (
    <div className="bg-naija-canvas flex min-h-screen text-slate-900 dark:text-slate-100">
      {/* LEFT SIDEBAR (Desktop lg+) */}
      <aside className="sticky top-0 hidden h-screen w-[240px] shrink-0 flex-col justify-between border-r border-slate-200/90 bg-white p-4 lg:flex dark:border-white/[0.08] dark:bg-[#0c0e13]">
        <div className="space-y-6">
          {/* Brand */}
          <div className="flex items-center gap-2.5 px-1">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#008751] text-white">
              <Eye className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="font-editorial truncate text-base font-extrabold text-slate-950 dark:text-white">
                Eagle Eye
              </div>
              <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                <span className="h-1.5 w-1.5 animate-ping rounded-full bg-emerald-500" />
                <span>{data?.summary.liveActiveNow ?? 0} live now</span>
              </div>
            </div>
          </div>

          {/* Section Nav */}
          <nav className="space-y-1">
            <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Analytics Views
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isAct = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    haptics.tap();
                    setSection(item.id);
                  }}
                  className={`touch-press flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                    isAct
                      ? 'bg-[#008751] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`font-mono-num rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                        isAct ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer Controls */}
        <div className="space-y-2 border-t border-slate-200/80 pt-3 dark:border-white/[0.08]">
          <button
            type="button"
            onClick={onExit}
            className="touch-press flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Public Site
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="touch-press flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300"
          >
            <LogOut className="h-3.5 w-3.5" /> Lock Dashboard
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact Sticky Top Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-md sm:px-6 dark:border-white/[0.08] dark:bg-[#0c0e13]/90">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <h1 className="font-editorial text-base font-extrabold text-slate-950 sm:text-lg dark:text-white">
                {navItems.find((n) => n.id === section)?.label} · Eagle Eye
              </h1>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {data?.generatedAt ? `Synced ${timeAgo(data.generatedAt)}` : 'Syncing with Supabase…'}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-0.5 text-[11px] dark:border-white/10 dark:bg-white/[0.05]">
                {(['24h', '7d', '30d', 'all'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRange(r)}
                    className={`rounded-lg px-2 py-1 font-semibold uppercase transition ${
                      range === r ? 'bg-white text-slate-950 shadow-xs dark:bg-white/15 dark:text-white' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setAutoRefresh((v) => !v)}
                className={`touch-press inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold ${
                  autoRefresh
                    ? 'border-emerald-500/40 bg-emerald-500/12 text-[#006b3f] dark:text-emerald-300'
                    : 'border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
                }`}
              >
                <Radio className="h-3.5 w-3.5" />
                <span>{autoRefresh ? '10s' : 'Off'}</span>
              </button>

              <button
                type="button"
                onClick={() => fetchAnalytics(adminKey, range)}
                disabled={loading}
                className="touch-press inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>

              <button
                type="button"
                onClick={onExit}
                className="touch-press inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 lg:hidden dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Site
              </button>
            </div>
          </div>

          {/* Mobile Section Pills (< lg) */}
          <div className="no-scrollbar mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5 lg:hidden">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isAct = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`touch-press inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${
                    isAct
                      ? 'border-[#008751] bg-[#008751] text-white'
                      : 'border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-[#111318] dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </header>

        {/* Focused Workspace Body */}
        <main className="mx-auto w-full max-w-[1220px] flex-1 space-y-5 p-4 sm:p-6">
          {error && (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {/* SECTION 1: OVERVIEW */}
          {section === 'overview' && (
            <div className="animate-tab-in space-y-5">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="civic-card rounded-2xl p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Live Active (5m)</span>
                    <Radio className="h-4 w-4 text-emerald-500" />
                  </div>
                  <div className="font-mono-num mt-2 text-2xl font-extrabold text-emerald-600 sm:text-3xl dark:text-emerald-400">
                    {data?.summary.liveActiveNow ?? 0}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">Active sessions now</div>
                </div>

                <div className="civic-card rounded-2xl p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Total Events</span>
                    <Activity className="h-4 w-4 text-sky-500" />
                  </div>
                  <div className="font-mono-num mt-2 text-2xl font-extrabold text-slate-950 sm:text-3xl dark:text-white">
                    {(data?.summary.totalEvents ?? 0).toLocaleString()}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">Views &amp; actions</div>
                </div>

                <div className="civic-card rounded-2xl p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Unique Visitors</span>
                    <Users className="h-4 w-4 text-violet-500" />
                  </div>
                  <div className="font-mono-num mt-2 text-2xl font-extrabold text-slate-950 sm:text-3xl dark:text-white">
                    {(data?.summary.uniqueVisitors ?? 0).toLocaleString()}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">{data?.summary.uniqueSessions ?? 0} sessions</div>
                </div>

                <div className="civic-card rounded-2xl p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Top Page &amp; City</span>
                    <Globe2 className="h-4 w-4 text-amber-500" />
                  </div>
                  <div className="font-editorial mt-2 truncate text-base font-extrabold text-slate-950 sm:text-lg dark:text-white">
                    {data?.summary.topPage ?? 'Overview'}
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-slate-500">{data?.summary.topCity ?? '—'}</div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="civic-card rounded-2xl p-4 sm:p-5 lg:col-span-7">
                  <h2 className="font-editorial text-base font-bold text-slate-950 dark:text-white">
                    Traffic Timeline ({range.toUpperCase()})
                  </h2>
                  <div className="mt-3">
                    <EChartBox option={timelineOption} height={260} />
                  </div>
                </div>
                <div className="civic-card rounded-2xl p-4 sm:p-5 lg:col-span-5">
                  <h2 className="font-editorial text-base font-bold text-slate-950 dark:text-white">
                    Most Visited Pages
                  </h2>
                  <div className="mt-3">
                    <EChartBox option={pagesOption} height={260} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2: ENGAGEMENT */}
          {section === 'engagement' && (
            <div className="animate-tab-in space-y-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                <div className="civic-card rounded-2xl p-3.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#006b3f] dark:text-emerald-300">
                    <span>Share Cards</span>
                    <Puzzle className="h-3.5 w-3.5" />
                  </div>
                  <div className="font-mono-num mt-1.5 text-xl font-black text-slate-950 dark:text-white">
                    {(eng?.cardDownloads ?? 0) + (eng?.cardShares ?? 0) + (eng?.cartoonGenerations ?? 0)}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {eng?.cardDownloads ?? 0} DL · {eng?.cardShares ?? 0} sh · {eng?.cartoonGenerations ?? 0} AI
                  </div>
                </div>
                <div className="civic-card rounded-2xl p-3.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-amber-800 dark:text-amber-300">
                    <span>Daily Decide</span>
                    <CalendarClock className="h-3.5 w-3.5" />
                  </div>
                  <div className="font-mono-num mt-1.5 text-xl font-black text-slate-950 dark:text-white">
                    {eng?.dailyPosters ?? 0}
                  </div>
                  <div className="text-[10px] text-slate-500">Posters saved</div>
                </div>
                <div className="civic-card rounded-2xl p-3.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-violet-800 dark:text-violet-300">
                    <span>3D Game</span>
                    <Gamepad2 className="h-3.5 w-3.5" />
                  </div>
                  <div className="font-mono-num mt-1.5 text-xl font-black text-slate-950 dark:text-white">
                    {(eng?.gamePlays ?? 0) + (eng?.quizzesSolved ?? 0)}
                  </div>
                  <div className="text-[10px] text-slate-500">{eng?.quizzesSolved ?? 0} quizzes · {eng?.gameCompletions ?? 0} wins</div>
                </div>
                <div className="civic-card rounded-2xl p-3.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-indigo-800 dark:text-indigo-300">
                    <span>AI Analyst</span>
                    <MessageSquareText className="h-3.5 w-3.5" />
                  </div>
                  <div className="font-mono-num mt-1.5 text-xl font-black text-slate-950 dark:text-white">
                    {eng?.aiQuestions ?? 0}
                  </div>
                  <div className="text-[10px] text-slate-500">Questions asked</div>
                </div>
                <div className="civic-card rounded-2xl p-3.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-sky-800 dark:text-sky-300">
                    <span>LGA Checks</span>
                    <MapPin className="h-3.5 w-3.5" />
                  </div>
                  <div className="font-mono-num mt-1.5 text-xl font-black text-slate-950 dark:text-white">
                    {eng?.lgaChecks ?? 0}
                  </div>
                  <div className="text-[10px] text-slate-500">34-LGA lookups</div>
                </div>
                <div className="civic-card rounded-2xl p-3.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-rose-800 dark:text-rose-300">
                    <span>FOI &amp; Data</span>
                    <FileText className="h-3.5 w-3.5" />
                  </div>
                  <div className="font-mono-num mt-1.5 text-xl font-black text-slate-950 dark:text-white">
                    {(eng?.foiDrafts ?? 0) + (eng?.dataDownloads ?? 0)}
                  </div>
                  <div className="text-[10px] text-slate-500">{eng?.foiDrafts ?? 0} FOI · {eng?.dataDownloads ?? 0} DL</div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                <div className="civic-card flex flex-col justify-between rounded-2xl p-4 sm:p-5">
                  <div>
                    <div className="flex items-center justify-between">
                      <h2 className="font-editorial text-base font-bold text-slate-950 dark:text-white">Top Cards &amp; Posters</h2>
                      <Download className="h-4 w-4 text-[#008751]" />
                    </div>
                    <div className="mt-3 space-y-2">
                      {pagedCards.length === 0 ? (
                        <div className="py-6 text-center text-xs text-slate-500">No card downloads yet.</div>
                      ) : (
                        pagedCards.map((c) => (
                          <div key={c.item} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-2 text-xs dark:border-white/[0.07] dark:bg-white/[0.03]">
                            <span className="truncate font-semibold text-slate-800 dark:text-slate-200">{c.item}</span>
                            <span className="font-mono-num shrink-0 rounded-md bg-emerald-500/15 px-2 py-0.5 font-bold text-[#006b3f] dark:text-emerald-300">{c.count}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                  <PaginationBar page={cardsPage} totalItems={(data?.topCards || []).length} pageSize={6} onPageChange={setCardsPage} />
                </div>

                <div className="civic-card flex flex-col justify-between rounded-2xl p-4 sm:p-5">
                  <div>
                    <div className="flex items-center justify-between">
                      <h2 className="font-editorial text-base font-bold text-slate-950 dark:text-white">Most Checked LGAs</h2>
                      <MapPin className="h-4 w-4 text-sky-500" />
                    </div>
                    <div className="mt-3 space-y-2">
                      {pagedLgas.length === 0 ? (
                        <div className="py-6 text-center text-xs text-slate-500">No LGA checks yet.</div>
                      ) : (
                        pagedLgas.map((l) => (
                          <div key={l.lga} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-2 text-xs dark:border-white/[0.07] dark:bg-white/[0.03]">
                            <span className="truncate font-bold text-slate-900 dark:text-white">{l.lga} LGA</span>
                            <span className="font-mono-num shrink-0 rounded-md bg-sky-500/15 px-2 py-0.5 font-bold text-sky-700 dark:text-sky-300">{l.count}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                  <PaginationBar page={lgasPage} totalItems={(data?.topLgas || []).length} pageSize={6} onPageChange={setLgasPage} />
                </div>

                <div className="civic-card flex flex-col justify-between rounded-2xl p-4 sm:p-5">
                  <div>
                    <div className="flex items-center justify-between">
                      <h2 className="font-editorial text-base font-bold text-slate-950 dark:text-white">3D Game &amp; AI Highlights</h2>
                      <Gamepad2 className="h-4 w-4 text-violet-500" />
                    </div>
                    <div className="mt-3 space-y-2">
                      {pagedGameAi.length === 0 ? (
                        <div className="py-6 text-center text-xs text-slate-500">No 3D game or AI activity yet.</div>
                      ) : (
                        pagedGameAi.map((g, idx) => (
                          <div key={`${g.item}-${idx}`} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-2 text-xs dark:border-white/[0.07] dark:bg-white/[0.03]">
                            <span className="truncate font-medium text-slate-700 dark:text-slate-200">{g.item}</span>
                            <span className="font-mono-num shrink-0 rounded-md bg-violet-500/15 px-2 py-0.5 font-bold text-violet-700 dark:text-violet-300">{g.count}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                  <PaginationBar page={gameAiPage} totalItems={combinedGameAi.length} pageSize={6} onPageChange={setGameAiPage} />
                </div>
              </div>
            </div>
          )}

          {/* SECTION 3: LOCATIONS (GEO) */}
          {section === 'locations' && (
            <div className="animate-tab-in grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="civic-card rounded-2xl p-4 sm:p-5 lg:col-span-6">
                <h2 className="font-editorial text-base font-bold text-slate-950 dark:text-white">Top Visitor Cities</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Exact GPS (34 Katsina LGAs) + Multi-Provider IP Consensus
                </p>
                <div className="mt-3">
                  <EChartBox option={geoChartOption} height={320} />
                </div>
              </div>

              <div className="civic-card flex flex-col justify-between rounded-2xl p-4 sm:p-5 lg:col-span-6">
                <div>
                  <h2 className="font-editorial text-base font-bold text-slate-950 dark:text-white">
                    Precision Coordinates &amp; Source
                  </h2>
                  <div className="mt-3 space-y-2">
                    {pagedLocations.length === 0 ? (
                      <div className="py-10 text-center text-xs text-slate-500">No location data yet.</div>
                    ) : (
                      pagedLocations.map((loc) => {
                        const isGps = (loc.region || '').includes('(GPS)');
                        const isGateway = (loc.region || '').includes('ISP Gateway');
                        return (
                          <div key={`${loc.country}-${loc.city}`} className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-2 text-xs dark:border-white/[0.07] dark:bg-white/[0.03]">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                                <span className="truncate">{loc.city}, {loc.country}</span>
                                {isGps && <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9.5px] font-extrabold text-emerald-700 dark:text-emerald-300">GPS Exact</span>}
                                {isGateway && <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-800 dark:text-amber-300">ISP Gateway</span>}
                              </div>
                              <div className="text-[10.5px] text-slate-500">
                                {loc.region || 'Region N/A'}
                                {loc.lat !== null && loc.lng !== null && (
                                  <>
                                    {' · '}
                                    <a href={`https://www.google.com/maps?q=${loc.lat},${loc.lng}`} target="_blank" rel="noopener noreferrer" className="text-[#008751] underline dark:text-emerald-400">
                                      {loc.lat.toFixed(2)}, {loc.lng.toFixed(2)}
                                    </a>
                                  </>
                                )}
                              </div>
                            </div>
                            <span className="font-mono-num rounded-lg bg-emerald-500/15 px-2 py-0.5 font-bold text-[#006b3f] dark:text-emerald-300">{loc.count}</span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
                <PaginationBar page={locPage} totalItems={(data?.topLocations || []).length} pageSize={8} onPageChange={setLocPage} />
              </div>
            </div>
          )}

          {/* SECTION 4: DEVICE KINDS & BROWSERS */}
          {section === 'devices' && (
            <div className="animate-tab-in grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="civic-card rounded-2xl p-4 sm:p-5 lg:col-span-5">
                <h2 className="font-editorial text-base font-bold text-slate-950 dark:text-white">Device Category Split</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Mobile vs Desktop vs Tablet</p>
                <div className="mt-3">
                  <EChartBox option={deviceOption} height={260} />
                </div>
              </div>

              <div className="civic-card flex flex-col justify-between rounded-2xl p-4 sm:p-5 lg:col-span-7">
                <div>
                  <h2 className="font-editorial text-base font-bold text-slate-950 dark:text-white">
                    Device Kinds &amp; Phone Brands
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Tecno, Infinix, itel, Samsung Galaxy, iPhone, Xiaomi, Windows &amp; Mac
                  </p>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {pagedDeviceKinds.map((dk) => (
                      <div key={dk.kind} className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-2.5 text-xs dark:border-white/[0.07] dark:bg-white/[0.03]">
                        <span className="truncate font-bold text-slate-800 dark:text-slate-200">{dk.kind}</span>
                        <span className="font-mono-num rounded-md bg-emerald-500/15 px-2 py-0.5 font-bold text-[#006b3f] dark:text-emerald-300">{dk.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <PaginationBar page={deviceKindPage} totalItems={(data?.deviceKinds || []).length} pageSize={8} onPageChange={setDeviceKindPage} />
              </div>
            </div>
          )}

          {/* SECTION 5: LIVE VISITOR ACTIVITY STREAM */}
          {section === 'live' && (
            <div className="animate-tab-in civic-card overflow-hidden rounded-2xl">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 px-4 py-3.5 sm:px-5 dark:border-white/[0.08]">
                <h2 className="font-editorial text-base font-bold text-slate-950 dark:text-white">
                  Live Visitor Activity Stream ({filteredEvents.length})
                </h2>
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'cards', label: 'Cards & Cartoons' },
                      { id: 'game', label: '3D Game' },
                      { id: 'ai', label: 'AI Chat' },
                      { id: 'lga', label: 'LGA & FOI' },
                      { id: 'nav', label: 'Pages' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFeedFilter(f.id)}
                      className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                        feedFilter === f.id
                          ? 'bg-[#008751] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/[0.06] dark:text-slate-300'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-xs">
                  <thead className="border-b border-slate-200/80 bg-slate-50 text-[10.5px] uppercase tracking-wider text-slate-500 dark:border-white/[0.08] dark:bg-white/[0.03]">
                    <tr>
                      <th className="px-4 py-2.5">Time</th>
                      <th className="px-4 py-2.5">Action</th>
                      <th className="px-4 py-2.5">Page / Tab</th>
                      <th className="px-4 py-2.5">What They Did</th>
                      <th className="px-4 py-2.5">Location</th>
                      <th className="px-4 py-2.5">Device Kind</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/60 dark:divide-white/[0.06]">
                    {pagedFeedEvents.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-10 text-center text-xs text-slate-500">
                          No matching events recorded yet.
                        </td>
                      </tr>
                    ) : (
                      pagedFeedEvents.map((ev) => {
                        const meta = EVENT_LABELS[ev.event_type] || {
                          label: ev.event_type,
                          color: 'bg-slate-500/15 text-slate-700 dark:text-slate-300',
                        };
                        return (
                          <tr key={ev.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                            <td className="font-mono-num whitespace-nowrap px-4 py-2.5 text-slate-500">{timeAgo(ev.created_at)}</td>
                            <td className="whitespace-nowrap px-4 py-2.5">
                              <span className={`rounded-md px-2 py-0.5 text-[10.5px] font-bold ${meta.color}`}>{meta.label}</span>
                            </td>
                            <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-white">{ev.tab_id || ev.page_path}</td>
                            <td className="max-w-[260px] truncate px-4 py-2.5 text-slate-600 dark:text-slate-300">{ev.action_detail || '—'}</td>
                            <td className="whitespace-nowrap px-4 py-2.5 text-slate-700 dark:text-slate-300">{ev.city || 'Unknown'}, {ev.country || 'Unknown'}</td>
                            <td className="whitespace-nowrap px-4 py-2.5 text-slate-500">
                              <span className="inline-flex items-center gap-1">
                                {ev.device_type === 'mobile' ? <Smartphone className="h-3.5 w-3.5 text-emerald-500" /> : <Monitor className="h-3.5 w-3.5 text-sky-500" />}
                                <strong className="font-semibold text-slate-700 dark:text-slate-200">{ev.device_kind || ev.device_type}</strong> · {ev.browser}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 px-4 py-3 text-xs sm:px-5 dark:border-white/[0.08]">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Rows:</span>
                  {([15, 30, 50] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setFeedPageSize(sz)}
                      className={`rounded-lg px-2 py-0.5 font-mono-num text-[11px] font-bold transition ${
                        feedPageSize === sz ? 'bg-[#008751] text-white' : 'bg-slate-100 text-slate-600 dark:bg-white/[0.06] dark:text-slate-300'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
                <div className="min-w-[180px]">
                  <PaginationBar page={feedPage} totalItems={filteredEvents.length} pageSize={feedPageSize} onPageChange={setFeedPage} />
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default AdminAnalyticsView;
