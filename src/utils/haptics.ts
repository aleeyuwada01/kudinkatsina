/**
 * Native-feel Web Haptics Engine (gracefully no-ops where Vibration API is unavailable).
 */
let lastTickAt = 0;

function vibrate(pattern: number | number[]) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore blocked vibration calls
    }
  }
}

export const haptics = {
  /** Subtle tactile click for tabs, chips, toggles */
  tap: () => vibrate(10),
  /** Medium detent for selecting an LGA, project card, or map pin */
  select: () => vibrate(18),
  /** Crisp double-tick for downloads, presets, and Drawer opens */
  success: () => vibrate([12, 30, 16]),
  /** Throttled micro-tick for range sliders */
  tick: () => {
    const now = Date.now();
    if (now - lastTickAt > 45) {
      lastTickAt = now;
      vibrate(6);
    }
  },
};
