/**
 * Warm, soothing, studio-filtered Web Audio synthesizer for the 3D Katsina Money Road Game.
 *
 * - Zero harsh square/sawtooth waves (all musical voices use warm sine/triangle + low-pass warmth bus + soft stereo delay)
 * - Real bandpass-filtered white noise for silky acoustic shekere/shaker percussion
 * - 100% continuous seamless 4-bar lo-fi Afro-kalimba & Rhodes loop (96 BPM, D major pentatonic)
 * - 3 user audio modes: 'full' (Music + SFX), 'sfx' (SFX only), 'muted'
 */

import { fdrAudioManager } from './fdrAudio';

const SOUND_PREF_KEY = 'kudinkatsina-game-sound-mode-v2';

export type GameSoundMode = 'full' | 'sfx' | 'muted';

// ─── Musical constants (96 BPM — relaxed, warm, uplifting Afro-chill groove) ──
const BPM = 96;
const BEAT = 60 / BPM; // 0.625 s per beat
const BAR = BEAT * 4;  // 2.5 s per bar
const LOOP = BAR * 4;  // 10.0 s exact 4-bar continuous loop (16 beats — zero dead air!)

// Pure D Major Pentatonic scale (Hz): D4, E4, F#4, A4, B4, D5, E5, F#5, A5
const PENTA = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0];

// Warm Rhodes chord progression: Dmaj7 → Bm7 → Gmaj7 → A6 (pure consonant jazz-afro voicings)
const CHORDS: number[][] = [
  [293.66, 369.99, 440.0, 554.37], // Bar 1: Dmaj7
  [246.94, 293.66, 369.99, 440.0], // Bar 2: Bm7
  [196.0, 246.94, 293.66, 369.99], // Bar 3: Gmaj7
  [220.0, 277.18, 329.63, 369.99], // Bar 4: A6
];

// Velvet sub-bass roots (D2, B1, G1, A1)
const BASS_ROOTS = [73.42, 61.74, 49.0, 55.0];

// Gentle plucked kora/kalimba 16th-step patterns (indices into PENTA, -1 = rest)
const KALIMBA_A = [
  5, -1, 4, 3, -1, 5, 6, -1,
  4, -1, 3, 2, -1, 3, 4, -1,
  3, -1, 2, 0, -1, 2, 3, -1,
  4, -1, 5, 3, -1, 2, -1, -1,
];

const KALIMBA_B = [
  7, -1, 6, 5, -1, 4, 5, -1,
  6, -1, 5, 3, -1, 4, -1, 3,
  5, -1, 4, 3, -1, 2, 3, -1,
  5, -1, 4, 2, -1, 0, -1, -1,
];

interface TrackedAudioSource {
  node: AudioScheduledSourceNode;
  stopAt: number;
}

class GameAudioEngine {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private sfxFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private mode: GameSoundMode = 'full';
  private startPlayed = false;

  // Music session state (strictly isolated per startMusic session so loops never stack)
  private musicMaster: GainNode | null = null;
  private musicWarmFilter: BiquadFilterNode | null = null;
  private musicSessionId = 0;
  private scheduledSources: TrackedAudioSource[] = [];
  private musicScheduledUntil = 0;
  private musicSchedulerId: ReturnType<typeof setInterval> | null = null;
  private musicWanted = false;
  private musicActive = false;
  private loopCount = 0;
  private pausedByVisibility = false;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(SOUND_PREF_KEY) as GameSoundMode | null;
        if (saved === 'full' || saved === 'sfx' || saved === 'muted') {
          this.mode = saved;
        }
      } catch {
        // ignore
      }

      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) {
            if (this.musicActive) {
              this.pausedByVisibility = true;
              this.pauseMusic();
            }
          } else if (this.pausedByVisibility) {
            this.pausedByVisibility = false;
            this.resumeMusic();
          }
        });
      }

      // Mutually exclusive with the FDR 1933 broadcast so the two never overlap
      window.addEventListener('kudinkatsina-fdr-play', () => {
        if (this.musicActive || this.musicWanted) {
          this.pauseMusic();
        }
      });
    }
  }

  public getMode(): GameSoundMode {
    return this.mode;
  }

  public isEnabled(): boolean {
    return this.mode !== 'muted';
  }

  public setMode(next: GameSoundMode): void {
    this.mode = next;
    try {
      localStorage.setItem(SOUND_PREF_KEY, next);
    } catch {
      // ignore
    }
    if (next !== 'full') {
      this.teardownMusicNodes(0.3);
    } else if (this.musicWanted && typeof document !== 'undefined' && !document.hidden) {
      this.startMusic();
    }
  }

  public setEnabled(next: boolean): void {
    this.setMode(next ? 'full' : 'muted');
  }

  public cycleMode(): GameSoundMode {
    const next: GameSoundMode =
      this.mode === 'full' ? 'sfx' : this.mode === 'sfx' ? 'muted' : 'full';
    this.setMode(next);
    return next;
  }

  private getCtx(): AudioContext | null {
    if (this.mode === 'muted' || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();

        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
        this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
        this.compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
        this.compressor.connect(this.ctx.destination);

        // Smooth warmth filter for all SFX so nothing ever sounds piercing
        this.sfxFilter = this.ctx.createBiquadFilter();
        this.sfxFilter.type = 'lowpass';
        this.sfxFilter.frequency.setValueAtTime(4800, this.ctx.currentTime);
        this.sfxFilter.Q.setValueAtTime(0.6, this.ctx.currentTime);
        this.sfxFilter.connect(this.compressor);

        // Pre-render 0.8s smooth white noise buffer for silky shakers & breeze whooshes
        const len = Math.floor(this.ctx.sampleRate * 0.8);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          ch[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => undefined);
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  /** Warm rounded SFX note (pure sine/triangle through gentle warmth low-pass filter). */
  private playWarmNote(
    freq: number,
    startOffset: number,
    duration: number,
    type: 'sine' | 'triangle' = 'sine',
    peakGain = 0.13,
    endFreq?: number
  ): void {
    const ctx = this.getCtx();
    if (!ctx || !this.sfxFilter) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxFilter);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  // ─── Background Music Engine (Warm Afro-Kalimba & Soft Rhodes) ────────────

  private trackSource(node: AudioScheduledSourceNode, stopAt: number): void {
    this.scheduledSources.push({ node, stopAt });
  }

  private pruneFinished(now: number): void {
    if (this.scheduledSources.length > 350) {
      this.scheduledSources = this.scheduledSources.filter((n) => n.stopAt > now);
    }
  }

  private teardownMusicNodes(fadeSec = 0.4): void {
    if (this.musicSchedulerId) {
      clearInterval(this.musicSchedulerId);
      this.musicSchedulerId = null;
    }
    this.musicActive = false;
    this.musicSessionId += 1;

    const ctx = this.ctx;
    const oldMaster = this.musicMaster;
    const oldFilter = this.musicWarmFilter;
    const oldSources = this.scheduledSources;
    this.musicMaster = null;
    this.musicWarmFilter = null;
    this.scheduledSources = [];

    if (!ctx || !oldMaster) {
      oldSources.forEach(({ node }) => {
        try {
          node.stop();
          node.disconnect();
        } catch {
          // ignore
        }
      });
      return;
    }

    const now = ctx.currentTime;
    try {
      oldMaster.gain.cancelScheduledValues(now);
      oldMaster.gain.setValueAtTime(Math.max(0.0001, oldMaster.gain.value), now);
      oldMaster.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
    } catch {
      // ignore
    }

    const killAt = now + fadeSec + 0.05;
    for (const { node, stopAt } of oldSources) {
      try {
        if (stopAt > now) node.stop(Math.min(stopAt, killAt));
      } catch {
        // ignore
      }
    }

    window.setTimeout(() => {
      try {
        oldMaster.disconnect();
        oldFilter?.disconnect();
      } catch {
        // ignore
      }
    }, Math.ceil((fadeSec + 0.15) * 1000));
  }

  /** Schedule one seamless 4-bar (10-second) warm Afro-kalimba & Rhodes groove. */
  private scheduleLoop(startAt: number, dest: AudioNode): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const loopNum = this.loopCount++;
    this.pruneFinished(ctx.currentTime);

    const scheduleSine = (
      type: 'sine' | 'triangle',
      freq: number,
      t: number,
      dur: number,
      peak: number,
      attack = 0.012,
      endFreq?: number
    ) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(g);
      g.connect(dest);
      osc.start(t);
      const end = t + dur + 0.03;
      osc.stop(end);
      this.trackSource(osc, end);
    };

    const scheduleShaker = (t: number, dur: number, peak: number) => {
      if (!this.noiseBuffer) return;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(4400, t);
      bp.Q.setValueAtTime(2.6, t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      src.connect(bp);
      bp.connect(g);
      g.connect(dest);
      src.start(t, Math.random() * 0.25, dur + 0.02);
      this.trackSource(src, t + dur + 0.03);
    };

    // 1. SOFT WARM RHODES CHORDS (1 lush chord per bar across all 4 bars)
    CHORDS.forEach((notes, barIdx) => {
      const t = startAt + barIdx * BAR;
      notes.forEach((freq, i) => {
        scheduleSine('sine', freq, t + i * 0.018, BAR * 0.92, 0.042 / (1 + i * 0.12), 0.06);
      });
    });

    // 2. VELVET SUB-BASS (pure warm sine following each bar's root with gentle Afro bounce)
    BASS_ROOTS.forEach((root, barIdx) => {
      const barStart = startAt + barIdx * BAR;
      scheduleSine('sine', root, barStart, BEAT * 1.4, 0.24, 0.02);
      scheduleSine('sine', root, barStart + BEAT * 1.5, BEAT * 0.9, 0.16, 0.02);
      scheduleSine('sine', root * 1.5, barStart + BEAT * 2.5, BEAT * 0.7, 0.11, 0.02);
      scheduleSine('sine', root, barStart + BEAT * 3.25, BEAT * 0.65, 0.15, 0.02);
    });

    // 3. SOFT ACOUSTIC KICK & WARM WOODEN RIM-TAP (syncopated Afrobeats feel, zero harshness)
    for (let bar = 0; bar < 4; bar++) {
      const barStart = startAt + bar * BAR;
      // Soft pillowy kick on beats 1 and 3
      scheduleSine('sine', 112, barStart, 0.19, 0.26, 0.006, 44);
      scheduleSine('sine', 108, barStart + BEAT * 2, 0.17, 0.22, 0.006, 44);
      // Warm gentle wooden rim-click on Afrobeats off-beats (1.75 & 3.5)
      scheduleSine('triangle', 580, barStart + BEAT * 1.75, 0.042, 0.055, 0.004, 290);
      scheduleSine('triangle', 620, barStart + BEAT * 3.5, 0.042, 0.048, 0.004, 310);
    }

    // 4. SILKY FILTERED SHEKERE SHAKER (gentle acoustic rhythm across 32 eighth-notes)
    for (let eighth = 0; eighth < 32; eighth++) {
      const t = startAt + eighth * (BEAT / 2);
      const isOff = eighth % 2 === 1;
      scheduleShaker(t, isOff ? 0.055 : 0.032, isOff ? 0.034 : 0.018);
    }

    // 5. WARM PLUCKED KORA / KALIMBA MELODY (alternates pattern A & B, 100% pure D-major pentatonic)
    const pat = loopNum % 2 === 0 ? KALIMBA_A : KALIMBA_B;
    pat.forEach((noteIdx, step) => {
      if (noteIdx < 0) return;
      const t = startAt + step * (BEAT / 2);
      const freq = PENTA[noteIdx % PENTA.length];
      // Fundamental warm kalimba sine + tiny woody harmonic shimmer
      scheduleSine('sine', freq, t, BEAT * 0.85, 0.085, 0.008);
      scheduleSine('triangle', freq * 2, t, BEAT * 0.22, 0.016, 0.005);
    });
  }

  public startMusic(): void {
    this.musicWanted = true;
    this.pausedByVisibility = false;
    if (this.mode !== 'full') return;

    // Never clash with the 1933 FDR broadcast audio
    fdrAudioManager.pause();

    const ctx = this.getCtx();
    if (!ctx || !this.compressor) return;

    this.teardownMusicNodes(0.15);

    const sessionId = ++this.musicSessionId;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);

    // Master warmth lowpass filter + gentle studio echo delay for soothing atmospheric sheen
    const warmFilter = ctx.createBiquadFilter();
    warmFilter.type = 'lowpass';
    warmFilter.frequency.setValueAtTime(2200, ctx.currentTime);
    warmFilter.Q.setValueAtTime(0.65, ctx.currentTime);

    const delay = ctx.createDelay(0.6);
    delay.delayTime.setValueAtTime(0.28, ctx.currentTime);
    const delayLp = ctx.createBiquadFilter();
    delayLp.type = 'lowpass';
    delayLp.frequency.setValueAtTime(1250, ctx.currentTime);
    const feedback = ctx.createGain();
    feedback.gain.setValueAtTime(0.16, ctx.currentTime);
    const wet = ctx.createGain();
    wet.gain.setValueAtTime(0.18, ctx.currentTime);

    warmFilter.connect(master);
    warmFilter.connect(delay);
    delay.connect(delayLp);
    delayLp.connect(feedback);
    feedback.connect(delay);
    delayLp.connect(wet);
    wet.connect(master);

    master.connect(this.compressor);
    master.gain.linearRampToValueAtTime(0.32, ctx.currentTime + 1.0);

    this.musicMaster = master;
    this.musicWarmFilter = warmFilter;
    this.musicActive = true;
    this.loopCount = 0;
    this.musicScheduledUntil = ctx.currentTime;
    this._advanceSchedule(sessionId);

    this.musicSchedulerId = setInterval(() => this._advanceSchedule(sessionId), 4500);
  }

  private _advanceSchedule(sessionId: number): void {
    if (!this.musicActive || sessionId !== this.musicSessionId) return;
    const ctx = this.getCtx();
    const dest = this.musicWarmFilter;
    if (!ctx || !dest) return;

    const horizon = ctx.currentTime + LOOP * 1.4;
    while (this.musicScheduledUntil < horizon) {
      this.scheduleLoop(this.musicScheduledUntil, dest);
      this.musicScheduledUntil += LOOP;
    }
  }

  public stopMusic(): void {
    this.musicWanted = false;
    this.pausedByVisibility = false;
    this.teardownMusicNodes(0.5);
  }

  public pauseMusic(): void {
    this.teardownMusicNodes(0.35);
  }

  public resumeMusic(): void {
    if (!this.musicWanted || this.mode !== 'full' || this.musicActive) return;
    this.startMusic();
  }

  public duckMusic(duckDuration = 2.4): void {
    const ctx = this.ctx;
    const master = this.musicMaster;
    if (!ctx || !master || !this.musicActive) return;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(0.32, now);
    master.gain.linearRampToValueAtTime(0.08, now + 0.15);
    master.gain.linearRampToValueAtTime(0.08, now + duckDuration - 0.35);
    master.gain.linearRampToValueAtTime(0.32, now + duckDuration);
  }

  // ─── Pleasant, Modern Game SFX ─────────────────────────────────────────────

  /** Warm kalimba sunrise chord when unmuting or launching */
  public playGameStart(force = false): void {
    if (this.startPlayed && !force) return;
    this.startPlayed = true;
    this.playWarmNote(587.33, 0.0, 0.24, 'sine', 0.12);
    this.playWarmNote(739.99, 0.08, 0.26, 'sine', 0.12);
    this.playWarmNote(880.0, 0.16, 0.32, 'sine', 0.13);
    this.playWarmNote(1174.66, 0.24, 0.42, 'sine', 0.11);
  }

  /** Silky warm welcome engine purr + inviting kalimba chord (no harsh sawtooth!) */
  public playEngineStart(): void {
    fdrAudioManager.pause();
    this.playWarmNote(110, 0.0, 0.38, 'sine', 0.14, 165);
    this.playWarmNote(165, 0.08, 0.34, 'triangle', 0.06, 220);
    this.playWarmNote(587.33, 0.28, 0.24, 'sine', 0.12);
    this.playWarmNote(880.0, 0.38, 0.34, 'sine', 0.13);
  }

  /** Sparkling road coin pickup chime — gently climbs D-major pentatonic with combo! */
  public playRoadCoin(combo = 1): void {
    const baseIdx = Math.min(PENTA.length - 2, Math.max(0, (combo - 1) % 6 + 2));
    const f1 = PENTA[baseIdx];
    const f2 = PENTA[Math.min(PENTA.length - 1, baseIdx + 2)];
    this.playWarmNote(f1 * 1.5, 0.0, 0.11, 'sine', 0.14);
    this.playWarmNote(f2 * 1.5, 0.055, 0.26, 'sine', 0.15);
  }

  /** Warm crystal harp shimmer for solving a landmark quiz (+100 coins) */
  public playCoinCollect(): void {
    this.playWarmNote(587.33, 0.0, 0.16, 'sine', 0.13);
    this.playWarmNote(739.99, 0.06, 0.18, 'sine', 0.13);
    this.playWarmNote(880.0, 0.12, 0.24, 'sine', 0.14);
    this.playWarmNote(1174.66, 0.18, 0.36, 'sine', 0.13);
  }

  /** Airy turbo nitro boost whoosh + warm uplifting fifth chord */
  public playTurboBoost(): void {
    const ctx = this.getCtx();
    if (ctx && this.sfxFilter && this.noiseBuffer) {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(550, now);
      bp.frequency.exponentialRampToValueAtTime(2200, now + 0.38);
      bp.Q.setValueAtTime(1.5, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.09, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.sfxFilter);
      src.start(now, 0, 0.48);
    }
    this.playWarmNote(293.66, 0.0, 0.32, 'sine', 0.11, 440.0);
    this.playWarmNote(440.0, 0.05, 0.34, 'triangle', 0.06, 659.25);
  }

  /** Cheerful playful Katsina double-beep horn ("toot-toot!") */
  public playHorn(): void {
    // Beep 1
    this.playWarmNote(349.23, 0.0, 0.11, 'triangle', 0.11);
    this.playWarmNote(440.0, 0.0, 0.11, 'sine', 0.12);
    // Beep 2
    this.playWarmNote(349.23, 0.15, 0.16, 'triangle', 0.11);
    this.playWarmNote(440.0, 0.15, 0.16, 'sine', 0.12);
  }

  /** Soft warm kalimba tap when switching stations */
  public playDriveStep(): void {
    this.playWarmNote(369.99, 0.0, 0.09, 'sine', 0.1, 440.0);
    this.playWarmNote(587.33, 0.04, 0.11, 'sine', 0.07);
  }

  /** Gentle soft muted wooden thud on wrong guess (never harsh!) */
  public playWrongTap(): void {
    this.playWarmNote(220.0, 0.0, 0.16, 'sine', 0.11, 174.61);
  }

  /** Lush harp ascending fanfare for conquering 8/8 landmarks */
  public playVictoryFanfare(): void {
    this.duckMusic(2.8);
    const notes = [587.33, 739.99, 880.0, 1174.66, 1479.98, 1760.0];
    notes.forEach((n, i) => {
      this.playWarmNote(n, i * 0.09, i === notes.length - 1 ? 0.65 : 0.28, 'sine', 0.14);
    });
  }

  /** Warm ascending kalimba rank-up chime */
  public playRankUp(): void {
    [587.33, 739.99, 880.0, 1174.66].forEach((n, i) => {
      this.playWarmNote(n, i * 0.085, i === 3 ? 0.45 : 0.2, 'sine', 0.13);
    });
  }

  /** Gentle sparkle for streaks */
  public playStreakSpark(): void {
    [880.0, 1174.66, 1479.98].forEach((n, i) => {
      this.playWarmNote(n, i * 0.06, 0.18, 'sine', 0.11);
    });
  }
}

export const gameAudio = new GameAudioEngine();
