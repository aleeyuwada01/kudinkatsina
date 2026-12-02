import { useEffect, useState } from 'react';

export const FDR_QUOTE_FULL_EN =
  'So, first of all, let me assert my firm belief that the only thing we have to fear is fear itself — nameless, unreasoning, unjustified terror which paralyzes needed efforts to convert retreat into advance.';

export const FDR_SPEECH_SEGMENTS = [
  { start: 0, end: 5.5, text: 'This great Nation will endure as it has endured, will revive and will prosper.' },
  {
    start: 5.5,
    end: 17.5,
    text: 'So, first of all, let me assert my firm belief that the only thing we have to fear is fear itself —',
    highlight: true,
  },
  {
    start: 17.5,
    end: 27.5,
    text: 'nameless, unreasoning, unjustified terror which paralyzes needed efforts to convert retreat into advance.',
  },
  {
    start: 27.5,
    end: 47.5,
    text: 'In every dark hour of our national life a leadership of frankness and vigor has met with that understanding and support of the people themselves which is essential to victory.',
  },
];

const START_OFFSET_SEC = 5.2;

export interface FdrAudioState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  awaitingGesture: boolean;
  hasAutoplayed: boolean;
  usingSpeechFallback: boolean;
}

type Listener = (state: FdrAudioState) => void;

class FdrAudioManager {
  private audio: HTMLAudioElement | null = null;
  private listeners = new Set<Listener>();
  private userPaused = false;
  private gestureAttached = false;
  private initialized = false;
  private state: FdrAudioState = {
    isPlaying: false,
    currentTime: START_OFFSET_SEC,
    duration: 46.95,
    awaitingGesture: false,
    hasAutoplayed: false,
    usingSpeechFallback: false,
  };

  private emit() {
    const snap = { ...this.state };
    this.listeners.forEach((fn) => fn(snap));
  }

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (this.audio) return this.audio;

    const el = new Audio();
    el.preload = 'auto';
    el.volume = 0.92;
    // Universal MP3 plays natively on iOS Safari, macOS Safari, Chrome, Edge & Firefox
    const canMp3 = el.canPlayType('audio/mpeg');
    el.src = canMp3 ? '/audio/fdr-fear-itself-1933.mp3' : '/audio/fdr-fear-itself-1933.ogg';

    el.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(el.duration) && el.duration > 0) {
        this.state.duration = el.duration;
        this.emit();
      }
    });

    el.addEventListener('timeupdate', () => {
      this.state.currentTime = el.currentTime;
      this.emit();
    });

    el.addEventListener('playing', () => {
      this.state.isPlaying = true;
      this.state.awaitingGesture = false;
      this.state.hasAutoplayed = true;
      this.state.usingSpeechFallback = false;
      window.dispatchEvent(new CustomEvent('kudinkatsina-fdr-play'));
      this.emit();
    });

    el.addEventListener('pause', () => {
      this.state.isPlaying = false;
      this.emit();
    });

    el.addEventListener('ended', () => {
      this.state.isPlaying = false;
      this.state.currentTime = START_OFFSET_SEC;
      window.dispatchEvent(new CustomEvent('kudinkatsina-fdr-stop'));
      this.emit();
    });

    el.addEventListener('error', () => {
      // Fallback to .ogg if .mp3 ever failed
      if (el.src.endsWith('.mp3')) {
        el.src = '/audio/fdr-fear-itself-1933.ogg';
      }
    });

    this.audio = el;
    return el;
  }

  private attachFirstGestureUnlock() {
    if (this.gestureAttached || typeof window === 'undefined') return;
    this.gestureAttached = true;

    const unlock = () => {
      this.detachFirstGestureUnlock();
      if (!this.userPaused && !this.state.hasAutoplayed && !this.state.isPlaying) {
        void this.play(true);
      }
    };

    (window as unknown as Record<string, () => void>).__fdrUnlockHandler = unlock;
    window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
    window.addEventListener('click', unlock, { capture: true, passive: true });
    window.addEventListener('keydown', unlock, { capture: true, passive: true });
    window.addEventListener('touchstart', unlock, { capture: true, passive: true });
  }

  private detachFirstGestureUnlock() {
    if (!this.gestureAttached || typeof window === 'undefined') return;
    const unlock = (window as unknown as Record<string, () => void>).__fdrUnlockHandler;
    if (unlock) {
      window.removeEventListener('pointerdown', unlock, { capture: true });
      window.removeEventListener('click', unlock, { capture: true });
      window.removeEventListener('keydown', unlock, { capture: true });
      window.removeEventListener('touchstart', unlock, { capture: true });
    }
    this.gestureAttached = false;
  }

  public initAutoplay() {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;
    this.ensureAudio();
    // Attempt immediate autoplay on load; if blocked by browser autoplay policy, unlock on first tap/click
    void this.play(true);
  }

  public triggerOnUserContinue() {
    if (this.userPaused || this.state.hasAutoplayed || this.state.isPlaying) return;
    this.detachFirstGestureUnlock();
    void this.play(true);
  }

  public async play(fromAutoplay = false): Promise<void> {
    if (!fromAutoplay) {
      this.userPaused = false;
      this.detachFirstGestureUnlock();
    }

    const el = this.ensureAudio();
    if (!el) return;

    try {
      if (el.currentTime < 1 || el.currentTime >= (this.state.duration || 46.95) - 1) {
        try {
          el.currentTime = START_OFFSET_SEC;
        } catch {
          // If metadata not loaded yet, seek once loaded
          const onMeta = () => {
            el.removeEventListener('loadedmetadata', onMeta);
            try {
              el.currentTime = START_OFFSET_SEC;
            } catch {
              // ignore
            }
          };
          el.addEventListener('loadedmetadata', onMeta);
        }
      }
      await el.play();
      this.state.isPlaying = true;
      this.state.awaitingGesture = false;
      this.state.hasAutoplayed = true;
      this.emit();
    } catch {
      if (fromAutoplay) {
        // Browser blocked unmuted cold autoplay — arm seamless first-gesture autoplay!
        this.state.awaitingGesture = true;
        this.emit();
        this.attachFirstGestureUnlock();
      } else {
        this.triggerSpeechFallback();
      }
    }
  }

  private triggerSpeechFallback() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(FDR_QUOTE_FULL_EN);
    utter.rate = 0.88;
    utter.pitch = 0.9;
    utter.lang = 'en-US';
    utter.onend = () => {
      this.state.isPlaying = false;
      this.state.usingSpeechFallback = false;
      window.dispatchEvent(new CustomEvent('kudinkatsina-fdr-stop'));
      this.emit();
    };
    utter.onerror = () => {
      this.state.isPlaying = false;
      this.state.usingSpeechFallback = false;
      this.emit();
    };
    this.state.usingSpeechFallback = true;
    this.state.isPlaying = true;
    this.state.hasAutoplayed = true;
    window.dispatchEvent(new CustomEvent('kudinkatsina-fdr-play'));
    this.emit();
    window.speechSynthesis.speak(utter);
  }

  public pause(silent = false) {
    const wasPlaying = this.state.isPlaying || this.state.usingSpeechFallback;
    this.userPaused = true;
    this.detachFirstGestureUnlock();
    if (this.audio) {
      this.audio.pause();
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.state.isPlaying = false;
    this.state.awaitingGesture = false;
    this.state.usingSpeechFallback = false;
    if (!silent && wasPlaying && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('kudinkatsina-fdr-stop'));
    }
    this.emit();
  }

  public toggle() {
    if (this.state.isPlaying) {
      this.pause();
    } else {
      void this.play(false);
    }
  }

  public seek(seconds: number) {
    const el = this.ensureAudio();
    if (!el) return;
    const clamped = Math.max(0, Math.min(this.state.duration || 46.95, seconds));
    try {
      el.currentTime = clamped;
      this.state.currentTime = clamped;
      this.emit();
    } catch {
      // ignore
    }
  }

  public getState(): FdrAudioState {
    return { ...this.state };
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener({ ...this.state });
    return () => {
      this.listeners.delete(listener);
    };
  }
}

export const fdrAudioManager = new FdrAudioManager();

export function useFdrAudio(): FdrAudioState {
  const [state, setState] = useState<FdrAudioState>(() => fdrAudioManager.getState());
  useEffect(() => fdrAudioManager.subscribe(setState), []);
  return state;
}
