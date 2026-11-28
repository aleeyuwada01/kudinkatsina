/**
 * Shared ECharts theme tokens synchronized with Orion Cosmic Midnight Dark Mode
 * and Orion Frost-Lavender Daylight Mode.
 */
export function getChartTokens(isDark: boolean) {
  return {
    text: isDark ? '#f4f6ff' : '#17173b',
    muted: isDark ? '#9498c4' : '#616692',
    gridLine: isDark ? 'rgba(134, 118, 255, 0.12)' : 'rgba(108, 92, 231, 0.10)',
    axisLine: isDark ? 'rgba(134, 118, 255, 0.28)' : 'rgba(108, 92, 231, 0.22)',
    tooltipBg: isDark ? 'rgba(14, 14, 34, 0.97)' : '#ffffff',
    tooltipBorder: isDark ? 'rgba(134, 118, 255, 0.45)' : 'rgba(108, 92, 231, 0.28)',
    tooltipText: isDark ? '#f4f6ff' : '#17173b',
    naijaGreen: isDark ? '#10f5a8' : '#008751',
    naijaBright: isDark ? '#10f5a8' : '#00a862',
    naijaDeep: isDark ? '#059669' : '#005c37',
    sky: isDark ? '#00e5ff' : '#0284c7',
    amber: isDark ? '#ff9f43' : '#f59e0b',
    rose: isDark ? '#ff477e' : '#e11d48',
    violet: isDark ? '#8676ff' : '#6c5ce7',
  };
}
