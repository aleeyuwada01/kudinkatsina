/**
 * Shared ECharts theme tokens synchronized with Nigerian Daylight (Green-White-Green)
 * and Night Intel Dark Mode.
 */
export function getChartTokens(isDark: boolean) {
  return {
    text: isDark ? '#e6f2ec' : '#0b2217',
    muted: isDark ? '#94b3a4' : '#4b6b5c',
    gridLine: isDark ? 'rgba(52, 211, 153, 0.12)' : '#e2eee7',
    axisLine: isDark ? '#1e4231' : '#b7d4c4',
    tooltipBg: isDark ? '#061a12' : '#ffffff',
    tooltipBorder: isDark ? '#0f4c34' : '#b7d4c4',
    tooltipText: isDark ? '#ecfdf5' : '#0b2217',
    naijaGreen: '#008751',
    naijaBright: isDark ? '#10b981' : '#008751',
    naijaDeep: isDark ? '#34d399' : '#005c37',
    sky: isDark ? '#38bdf8' : '#0284c7',
    amber: isDark ? '#fbbf24' : '#d97706',
    rose: isDark ? '#fb7185' : '#dc2626',
    violet: isDark ? '#a78bfa' : '#7c3aed',
  };
}
