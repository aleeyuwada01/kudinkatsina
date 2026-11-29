/**
 * Native-Feel Cross-Platform Mobile Haptics Engine:
 * - Android Chrome / Samsung / Firefox: Web Vibration API with crisp native-style patterns
 * - iOS Safari (17.4+): Native Taptic Engine via hidden `<input type="checkbox" switch />` gesture trigger
 * - Global coarse-pointer touch listener so every mobile button/tab feels like a native app
 */

let lastTickAt = 0;
let lastPulseAt = 0;
let iosSwitchLabel: HTMLLabelElement | null = null;
let globalBound = false;

function isReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

function isIosTouch(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function triggerIosTaptic(): void {
  if (typeof document === 'undefined' || !isIosTouch()) return;
  try {
    if (!iosSwitchLabel) {
      const label = document.createElement('label');
      label.setAttribute('aria-hidden', 'true');
      label.style.position = 'fixed';
      label.style.left = '-9999px';
      label.style.top = '-9999px';
      label.style.opacity = '0';
      label.style.pointerEvents = 'none';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.setAttribute('switch', '');
      label.appendChild(input);
      document.body.appendChild(label);
      iosSwitchLabel = label;
    }
    iosSwitchLabel.click();
  } catch {
    // Ignore unsupported iOS versions
  }
}

function pulse(pattern: number | number[], minGapMs = 35): void {
  if (isReducedMotion()) return;
  const now = Date.now();
  if (now - lastPulseAt < minGapMs) return;
  lastPulseAt = now;

  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
      return;
    } catch {
      // Ignore blocked vibration calls
    }
  }

  // Fallback for iPhone / iPad Taptic Engine (iOS 17.4+)
  triggerIosTaptic();
}

export const haptics = {
  /** Subtle tactile click for tabs, chips, toggles, and mobile buttons */
  tap: () => pulse(10, 45),
  /** Medium detent for selecting an LGA, project card, gate, or map pin */
  select: () => pulse(16, 30),
  /** Crisp double-tick for downloads, shares, quiz wins, and drawer opens */
  success: () => pulse([12, 28, 18], 20),
  /** Gentle double-bump for wrong answer or blocked action */
  error: () => pulse([20, 36, 20], 20),
  /** Joyful triple-pulse for unlocking Sarkin Gaskiya (800/800) */
  celebrate: () => pulse([14, 28, 14, 28, 28], 20),
  /** Throttled micro-tick for range sliders and smooth scrubbing */
  tick: () => {
    const now = Date.now();
    if (now - lastTickAt > 45) {
      lastTickAt = now;
      pulse(6, 20);
    }
  },
};

/**
 * Automatically gives every mobile touch button / tab / pill subtle native haptic feedback
 * without needing manual calls on every single element.
 */
export function initGlobalMobileHaptics(): () => void {
  if (globalBound || typeof window === 'undefined' || typeof document === 'undefined') {
    return () => undefined;
  }
  const isTouchDevice =
    window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window;
  if (!isTouchDevice) return () => undefined;

  globalBound = true;
  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') return;
    const target = e.target as HTMLElement | null;
    if (!target) return;
    const interactive = target.closest('button, a, [role="button"], .touch-press, select');
    if (interactive && !(interactive as HTMLButtonElement).disabled) {
      haptics.tap();
    }
  };

  document.addEventListener('pointerdown', onPointerDown, { passive: true });
  return () => {
    globalBound = false;
    document.removeEventListener('pointerdown', onPointerDown);
  };
}
