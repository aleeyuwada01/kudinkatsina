/**
 * Shared ECharts theme tokens synchronized with Refined Obsidian-Emerald Dark Mode
 * and Nigerian Green-White-Green Daylight Mode.
 */
export function getChartTokens(isDark: boolean) {
  return {
    text: isDark ? '#effaf4' : '#0b2217',
    muted: isDark ? '#8fb8a4' : '#4b6b5c',
    gridLine: isDark ? 'rgba(52, 211, 153, 0.10)' : '#e2eee7',
    axisLine: isDark ? 'rgba(52, 211, 153, 0.24)' : '#b7d4c4',
    tooltipBg: isDark ? 'rgba(5, 22, 16, 0.96)' : '#ffffff',
    tooltipBorder: isDark ? 'rgba(52, 211, 153, 0.38)' : '#b7d4c4',
    tooltipText: isDark ? '#ecfdf5' : '#0b2217',
    naijaGreen: isDark ? '#10b981' : '#008751',
    naijaBright: isDark ? '#34d399' : '#008751',
    naijaDeep: isDark ? '#059669' : '#005c37',
    sky: isDark ? '#38bdf8' : '#0284c7',
    amber: isDark ? '#fbbf24' : '#d97706',
    rose: isDark ? '#fb7185' : '#dc2626',
    violet: isDark ? '#a78bfa' : '#7c3aed',
  };
}
