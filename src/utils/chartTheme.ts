/**
 * Shared ECharts theme tokens — Disciplined Editorial Carbon Dark & Crisp Paper Light.
 */
export function getChartTokens(isDark: boolean) {
  return {
    text: isDark ? '#f4f5f7' : '#0f172a',
    muted: isDark ? '#94a3b8' : '#64748b',
    gridLine: isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(15, 23, 42, 0.07)',
    axisLine: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(15, 23, 42, 0.15)',
    tooltipBg: isDark ? '#14171f' : '#ffffff',
    tooltipBorder: isDark ? 'rgba(255, 255, 255, 0.14)' : '#e2e8f0',
    tooltipText: isDark ? '#f4f5f7' : '#0f172a',
    naijaGreen: isDark ? '#10b981' : '#008751',
    naijaBright: isDark ? '#34d399' : '#008751',
    naijaDeep: isDark ? '#059669' : '#005c37',
    sky: isDark ? '#38bdf8' : '#0284c7',
    amber: isDark ? '#f59e0b' : '#d97706',
    rose: isDark ? '#fb7185' : '#e11d48',
    violet: isDark ? '#818cf8' : '#4f46e5',
  };
}
