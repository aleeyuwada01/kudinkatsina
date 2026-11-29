/**
 * Zero-download procedural Web Audio API sound effects for the 3D Katsina Money Road Game.
 * Instant playback (0ms network latency), works offline on low-end Android & iOS.
 */

const SOUND_PREF_KEY = 'kudinkatsina-game-sound-v1';

class GameAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private startPlayed = false;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(SOUND_PREF_KEY);
        if (saved === '0') this.enabled = false;
      } catch {
        // ignore
      }
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    try {
      localStorage.setItem(SOUND_PREF_KEY, next ? '1' : '0');
    } catch {
      // ignore
    }
  }

  private getCtx(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => undefined);
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    freq: number,
    startOffset: number,
    duration: number,
    type: OscillatorType = 'triangle',
    peakGain = 0.16,
    endFreq?: number
  ): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Joyful warm pentatonic welcome fanfare when starting the 3D Katsina journey */
  public playGameStart(force = false): void {
    if (this.startPlayed && !force) return;
    this.startPlayed = true;
    // Warm D-major pentatonic Katsina chime (D5 -> F#5 -> A5 -> D6)
    this.playTone(587.33, 0.0, 0.18, 'triangle', 0.15);
    this.playTone(739.99, 0.09, 0.18, 'triangle', 0.15);
    this.playTone(880.0, 0.18, 0.2, 'triangle', 0.16);
    this.playTone(1174.66, 0.28, 0.36, 'sine', 0.18);
    // Subtle golden shimmer overtone
    this.playTone(1760.0, 0.3, 0.28, 'sine', 0.06);
  }

  /** Iconic crisp 2-tone arcade golden Naira Coin Collect sound (B5 -> E6) */
  public playCoinCollect(): void {
    this.playTone(987.77, 0.0, 0.09, 'sine', 0.18);
    this.playTone(1318.51, 0.075, 0.28, 'sine', 0.2);
    this.playTone(1975.53, 0.075, 0.22, 'triangle', 0.07);
  }

  /** Subtle warm Kalangu-inspired tap + glide when driving to a station or Katsina Gate */
  public playDriveStep(): void {
    this.playTone(320, 0.0, 0.08, 'triangle', 0.11, 460);
    this.playTone(520, 0.04, 0.07, 'sine', 0.07);
  }

  /** Gentle muted low note on wrong quiz guess */
  public playWrongTap(): void {
    this.playTone(230, 0.0, 0.14, 'triangle', 0.12, 175);
  }

  /** Triumphant Sarkin Gaskiya (800/800) royal victory fanfare */
  public playVictoryFanfare(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((n, i) => {
      this.playTone(n, i * 0.085, i === notes.length - 1 ? 0.5 : 0.2, 'triangle', 0.17);
    });
  }

  /** Engine-rev style rising sweep when the player presses Start Driving */
  public playEngineStart(): void {
    this.playTone(90, 0.0, 0.45, 'sawtooth', 0.07, 210);
    this.playTone(140, 0.12, 0.4, 'triangle', 0.06, 320);
    // Bright "go" sparkle on top
    this.playTone(1046.5, 0.42, 0.14, 'sine', 0.14);
    this.playTone(1568.0, 0.5, 0.3, 'sine', 0.16);
  }

  /** Ascending 4-note rank-up jingle */
  public playRankUp(): void {
    [659.25, 830.61, 987.77, 1318.51].forEach((n, i) => {
      this.playTone(n, i * 0.09, i === 3 ? 0.4 : 0.14, 'triangle', 0.16);
    });
    this.playTone(1975.53, 0.36, 0.34, 'sine', 0.07);
  }

  /** Quick sparkle for streak milestones */
  public playStreakSpark(): void {
    [1174.66, 1568.0, 2093.0].forEach((n, i) => {
      this.playTone(n, i * 0.06, 0.12, 'sine', 0.13);
    });
  }
}

export const gameAudio = new GameAudioEngine();
