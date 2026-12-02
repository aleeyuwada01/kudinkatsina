/**
 * Warm, soothing, studio-filtered Web Audio synthesizer for KudinKatsina:
 * - Powers BOTH the continuous global app soundtrack AND the 3D Katsina Money Road Game
 * - Strict single-stream arbitration so Global Ambient, 3D Game Audio, and FDR 1933 Speech
 *   NEVER overlap (only one active sound channel plays at a time!)
 * - Zero harsh square/sawtooth waves (warm sine/triangle + low-pass warmth bus + soft stereo delay)
 * - Real bandpass-filtered white noise for silky acoustic shekere/shaker percussion
 * - 100% continuous seamless 4-bar lo-fi Afro-kalimba & Rhodes loop (96 BPM, D major pentatonic)
 */

import { useEffect, useState } from 'react';
import { fdrAudioManager } from './fdrAudio';

const SOUND_PREF_KEY = 'kudinkatsina-game-sound-mode-v2';
const GLOBAL_SOUND_PREF_KEY = 'kudinkatsina-global-sound-v1';

export type GameSoundMode = 'full' | 'sfx' | 'muted';

export interface GameAudioSnapshot {
  globalEnabled: boolean;
  mode: GameSoundMode;
  gameSessionActive: boolean;
  musicActive: boolean;
  awaitingGesture: boolean;
}

type AudioListener = (snap: GameAudioSnapshot) => void;

// ─── Musical constants (96 BPM — relaxed, warm, uplifting Afro-chill groove) ──
const BPM = 96;
const BEAT = 60 / BPM; // 0.625 s per beat
const BAR = BEAT * 4;  // 2.5 s per bar
const LOOP = BAR * 4;  // 10.0 s exact 4-bar continuous loop (16 beats — zero dead air!)

const AMBIENT_GAIN = 0.12; // Soft, unobtrusive background bed while browsing (quietly beneath 3D game volume)
const GAME_GAIN = 0.32;    // Rich, present 3D Money Road gameplay level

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

  private globalEnabled = true;
  private mode: GameSoundMode = 'full';
  private gameSessionActive = false;
  private startPlayed = false;

  // Single-stream music session state (strictly isolated so two loops NEVER stack)
  private musicMaster: GainNode | null = null;
  private musicWarmFilter: BiquadFilterNode | null = null;
  private musicSessionId = 0;
  private scheduledSources: TrackedAudioSource[] = [];
  private musicScheduledUntil = 0;
  private musicSchedulerId: ReturnType<typeof setInterval> | null = null;
  private musicActive = false;
  private loopCount = 0;

  private pausedByVisibility = false;
  private pausedByFdr = false;
  private awaitingGesture = false;
  private gestureAttached = false;
  private globalInitialized = false;
  private listeners = new Set<AudioListener>();

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const savedGlobal = localStorage.getItem(GLOBAL_SOUND_PREF_KEY);
        if (savedGlobal === 'false') {
          this.globalEnabled = false;
        }
        const savedMode = localStorage.getItem(SOUND_PREF_KEY) as GameSoundMode | null;
        if (savedMode === 'full' || savedMode === 'sfx' || savedMode === 'muted') {
          this.mode = savedMode;
        }
      } catch {
        // ignore storage errors
      }

      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) {
            if (this.musicActive) {
              this.pausedByVisibility = true;
              this.teardownMusicNodes(0.3);
            }
          } else if (this.pausedByVisibility) {
            this.pausedByVisibility = false;
            this.syncPlayback();
          }
        });
      }

      // Mutually exclusive with the FDR 1933 broadcast so the two NEVER overlap
      window.addEventListener('kudinkatsina-fdr-play', () => {
        this.pausedByFdr = true;
        if (this.musicActive) {
          this.teardownMusicNodes(0.35);
        }
        this.emit();
      });

      window.addEventListener('kudinkatsina-fdr-stop', () => {
        this.pausedByFdr = false;
        this.syncPlayback();
      });
    }
  }

  private emit(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  public getSnapshot(): GameAudioSnapshot {
    return {
      globalEnabled: this.globalEnabled,
      mode: this.mode,
      gameSessionActive: this.gameSessionActive,
      musicActive: this.musicActive,
      awaitingGesture: this.awaitingGesture,
    };
  }

  public subscribe(listener: AudioListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  // ─── Global App Ambient Controls (Navbar) ──────────────────────────────────

  private attachGestureUnlock(): void {
    if (this.gestureAttached || typeof window === 'undefined') return;
    this.gestureAttached = true;

    const unlock = () => {
      this.detachGestureUnlock();
      // Silently unlock Web Audio during the first user gesture so ambient music can fade in
      // automatically the moment the 2-play 1933 FDR intro broadcast completes!
      this.primeContextOnGesture();
      if (this.shouldPlayMusic()) {
        this.unlockGlobalAmbient();
      }
    };

    (window as unknown as Record<string, () => void>).__kkAudioUnlock = unlock;
    window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
    window.addEventListener('click', unlock, { capture: true, passive: true });
    window.addEventListener('keydown', unlock, { capture: true, passive: true });
    window.addEventListener('touchstart', unlock, { capture: true, passive: true });
  }

  private detachGestureUnlock(): void {
    if (!this.gestureAttached || typeof window === 'undefined') return;
    const unlock = (window as unknown as Record<string, () => void>).__kkAudioUnlock;
    if (unlock) {
      window.removeEventListener('pointerdown', unlock, { capture: true });
      window.removeEventListener('click', unlock, { capture: true });
      window.removeEventListener('keydown', unlock, { capture: true });
      window.removeEventListener('touchstart', unlock, { capture: true });
    }
    this.gestureAttached = false;
  }

  /**
   * Silently unlocks/resumes Web Audio inside a user gesture without starting notes yet
   * (so once the 2-play 1933 FDR broadcast finishes, Afro-Kalimba fades in seamlessly).
   */
  public primeContextOnGesture(): void {
    if (!this.globalEnabled && !this.gameSessionActive) return;
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => undefined);
    }
  }

  /**
   * Called once on App mount. Arms silent Web Audio unlock and waits cleanly if the
   * 2-play 1933 FDR broadcast is scheduled first; otherwise starts ambient music directly.
   */
  public initGlobalAmbient(): void {
    if (this.globalInitialized || typeof window === 'undefined') return;
    this.globalInitialized = true;
    if (!this.globalEnabled) return;

    // Always arm first-gesture silent AudioContext unlock so seamless handoff works on Safari/Chrome
    this.attachGestureUnlock();

    if (fdrAudioManager.isAutoplayPendingOrPlaying()) {
      this.pausedByFdr = true;
      this.emit();
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === 'running') {
      this.awaitingGesture = false;
      this.syncPlayback();
    } else {
      ctx
        .resume()
        .then(() => {
          if (ctx.state === 'running' && this.shouldPlayMusic()) {
            this.awaitingGesture = false;
            this.detachGestureUnlock();
            this.syncPlayback();
          } else if (this.shouldPlayMusic()) {
            this.awaitingGesture = true;
            this.emit();
          }
        })
        .catch(() => {
          if (this.shouldPlayMusic()) {
            this.awaitingGesture = true;
            this.emit();
          }
        });
      this.awaitingGesture = true;
      this.emit();
    }
  }

  /** Called from explicit user gesture (e.g. clicking Enter on opening modal). */
  public unlockGlobalAmbient(): void {
    this.detachGestureUnlock();
    if (!this.globalEnabled && !this.gameSessionActive) return;
    if (this.pausedByFdr) return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const kick = () => {
      if (ctx.state === 'running') {
        this.awaitingGesture = false;
        this.syncPlayback();
      }
    };

    if (ctx.state === 'suspended') {
      ctx.resume().then(kick).catch(() => undefined);
    } else {
      kick();
    }
  }

  public isGlobalEnabled(): boolean {
    return this.globalEnabled;
  }

  /**
   * Master Navbar Global Sound toggle.
   * - Turning OFF silences the entire app immediately (Global Ambient, 3D Game Music, and FDR speech).
   * - Turning ON resumes the single soothing soundtrack cleanly (pausing FDR so there's never overlap).
   */
  public setGlobalEnabled(next: boolean): void {
    this.globalEnabled = next;
    try {
      localStorage.setItem(GLOBAL_SOUND_PREF_KEY, String(next));
    } catch {
      // ignore
    }

    if (!next) {
      this.awaitingGesture = false;
      this.detachGestureUnlock();
      this.pausedByFdr = false;
      fdrAudioManager.pause(true);
      this.teardownMusicNodes(0.3);
      this.emit();
      return;
    }

    // Turning Global Sound ON: ensure FDR stops so only ONE sound plays
    this.pausedByFdr = false;
    fdrAudioManager.pause(true);

    // If user is currently inside the 3D game and had muted it, restore full soundtrack cleanly
    if (this.gameSessionActive && this.mode === 'muted') {
      this.mode = 'full';
      try {
        localStorage.setItem(SOUND_PREF_KEY, 'full');
      } catch {
        // ignore
      }
    }

    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().then(() => {
        this.awaitingGesture = false;
        this.syncPlayback();
      }).catch(() => undefined);
    } else {
      this.awaitingGesture = false;
      this.syncPlayback();
    }
  }

  public toggleGlobal(): boolean {
    const next = !this.globalEnabled;
    this.setGlobalEnabled(next);
    return next;
  }

  // ─── 3D Game Session & Mode Controls (Single-Stream Handover — Zero Overlap) ─

  /**
   * Hands audio ownership cleanly between Global App Ambient and 3D Game Session:
   * - Entering 3D Game (active = true): Global Ambient yields to Game Audio on the SAME single
   *   synthesizer stream (zero double-layering!). If game mode is 'sfx' or 'muted', music pauses
   *   cleanly while playing so background audio never bleeds over the game.
   * - Leaving 3D Game (active = false): Game yields back to Global Ambient smoothly (if globalEnabled),
   *   or stops cleanly if the user turned global sound OFF in the navbar.
   */
  public setGameSessionActive(active: boolean): void {
    this.gameSessionActive = active;
    if (active) {
      this.pausedByFdr = false;
      fdrAudioManager.pause(true);
    }
    this.syncPlayback();
  }

  public getMode(): GameSoundMode {
    return this.mode;
  }

  public isEnabled(): boolean {
    if (!this.globalEnabled && !this.gameSessionActive) return false;
    return this.mode !== 'muted';
  }

  public setMode(next: GameSoundMode): void {
    this.mode = next;
    try {
      localStorage.setItem(SOUND_PREF_KEY, next);
    } catch {
      // ignore
    }
    if (next === 'full') {
      this.pausedByFdr = false;
      fdrAudioManager.pause(true);
    }
    this.syncPlayback();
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

  // ─── Core Arbitration: Decide whether the ONE soundtrack should play ──────

  private shouldPlayMusic(): boolean {
    if (this.pausedByVisibility || this.pausedByFdr) return false;
    if (typeof document !== 'undefined' && document.hidden) return false;

    if (this.gameSessionActive) {
      // Inside 3D game: ONLY game sound channel owns music (Global yields completely — zero overlap!)
      return this.globalEnabled && this.mode === 'full';
    }
    // Outside 3D game: yield cleanly while the 2-play 1933 FDR broadcast is active or pending
    if (fdrAudioManager.isAutoplayPendingOrPlaying()) return false;
    // Otherwise Global Ambient plays continuously at soft 0.12 level across all tabs
    return this.globalEnabled;
  }

  private targetGain(): number {
    return this.gameSessionActive ? GAME_GAIN : AMBIENT_GAIN;
  }

  /**
   * Synchronizes the single Afro-Kalimba audio stream without ever spawning a second loop.
   * If already playing, smoothly glides volume between ambient (0.22) and gameplay (0.32).
   */
  private syncPlayback(): void {
    const want = this.shouldPlayMusic();

    if (!want) {
      if (this.musicActive) {
        this.teardownMusicNodes(0.35);
      } else {
        this.emit();
      }
      return;
    }

    // Already playing! NEVER start a second overlapping loop — just glide volume smoothly.
    if (this.musicActive && this.musicMaster && this.ctx) {
      const now = this.ctx.currentTime;
      this.musicMaster.gain.cancelScheduledValues(now);
      this.musicMaster.gain.setValueAtTime(this.musicMaster.gain.value, now);
      this.musicMaster.gain.linearRampToValueAtTime(this.targetGain(), now + 0.45);
      this.emit();
      return;
    }

    this.beginSingleMusicStream();
  }

  // ─── Web Audio Context & Warmth Bus ────────────────────────────────────────

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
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
      return this.ctx;
    } catch {
      return null;
    }
  }

  private getSfxCtx(): AudioContext | null {
    if (!this.globalEnabled || this.mode === 'muted') return null;
    const ctx = this.ensureContext();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => undefined);
    }
    return ctx;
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
    const ctx = this.getSfxCtx();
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
      this.emit();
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

    setTimeout(() => {
      oldSources.forEach(({ node }) => {
        try {
          node.stop();
          node.disconnect();
        } catch {
          // ignore
        }
      });
      try {
        oldFilter?.disconnect();
        oldMaster.disconnect();
      } catch {
        // ignore
      }
    }, Math.ceil((fadeSec + 0.12) * 1000));

    this.emit();
  }

  /** Schedules ONE lush 10-second 4-bar Afro-Kalimba & Rhodes loop. */
  private scheduleLoop(startAt: number, dest: AudioNode): void {
    const ctx = this.ctx;
    if (!ctx) return;
    this.pruneFinished(ctx.currentTime);

    const scheduleSine = (
      type: 'sine' | 'triangle',
      freq: number,
      t: number,
      dur: number,
      peak: number,
      attack = 0.015,
      endFreq?: number
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(peak, t + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + dur + 0.03);
      this.trackSource(osc, t + dur + 0.04);
    };

    const scheduleShaker = (t: number, peak: number) => {
      if (!this.noiseBuffer) return;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(4200, t);
      bp.Q.setValueAtTime(2.6, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
      src.connect(bp);
      bp.connect(gain);
      gain.connect(dest);
      src.start(t);
      src.stop(t + 0.08);
      this.trackSource(src, t + 0.09);
    };

    // 1. Warm Rhodes Electric Piano Pad Chords (4 bars)
    for (let bar = 0; bar < 4; bar++) {
      const barStart = startAt + bar * BAR;
      const chord = CHORDS[bar];
      chord.forEach((freq, idx) => {
        scheduleSine('sine', freq, barStart + idx * 0.028, BAR * 0.96, 0.044, 0.14);
        scheduleSine('triangle', freq * 0.5, barStart + idx * 0.028, BAR * 0.92, 0.016, 0.18);
      });

      // 2. Velvet Sub-Bass Pulse (Afro-bounce)
      const root = BASS_ROOTS[bar];
      scheduleSine('sine', root, barStart, BEAT * 1.45, 0.16, 0.035);
      scheduleSine('sine', root, barStart + BEAT * 2.5, BEAT * 0.9, 0.11, 0.025);
      scheduleSine('sine', root * 1.5, barStart + BEAT * 3.5, BEAT * 0.45, 0.075, 0.02);

      // 3. Soft Acoustic Kick & Gentle Hand-Conga / Shekere Groove
      scheduleSine('sine', 112, barStart, 0.19, 0.17, 0.006, 46);
      scheduleSine('sine', 105, barStart + BEAT * 2.5, 0.17, 0.13, 0.006, 48);
      scheduleSine('sine', 210, barStart + BEAT * 1.0, 0.12, 0.065, 0.006, 155);
      scheduleSine('sine', 245, barStart + BEAT * 3.0, 0.11, 0.06, 0.006, 175);

      for (let half = 0; half < 8; half++) {
        const isAccent = half % 2 === 1;
        scheduleShaker(barStart + half * (BEAT / 2), isAccent ? 0.028 : 0.013);
      }
    }

    // 4. Sparkling Plucked Kalimba / Kora Melody (alternating Phrase A & Phrase B)
    const melody = this.loopCount % 2 === 0 ? KALIMBA_A : KALIMBA_B;
    this.loopCount += 1;

    melody.forEach((noteIdx, step) => {
      if (noteIdx < 0) return;
      const t = startAt + step * (BEAT / 2);
      const freq = PENTA[noteIdx % PENTA.length];
      scheduleSine('sine', freq, t, BEAT * 0.85, 0.085, 0.008);
      scheduleSine('triangle', freq * 2, t, BEAT * 0.22, 0.016, 0.005);
    });
  }

  private beginSingleMusicStream(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.compressor) return;

    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (ctx.state === 'running' && this.shouldPlayMusic() && !this.musicActive) {
            this.awaitingGesture = false;
            this.beginSingleMusicStream();
          }
        })
        .catch(() => undefined);
      this.awaitingGesture = true;
      this.attachGestureUnlock();
      this.emit();
      return;
    }

    // Never clash with the 1933 FDR broadcast audio
    fdrAudioManager.pause(true);

    this.teardownMusicNodes(0.12);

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
    master.gain.linearRampToValueAtTime(this.targetGain(), ctx.currentTime + 1.0);

    this.musicMaster = master;
    this.musicWarmFilter = warmFilter;
    this.musicActive = true;
    this.awaitingGesture = false;
    this.loopCount = 0;
    this.musicScheduledUntil = ctx.currentTime;
    this._advanceSchedule(sessionId);

    this.musicSchedulerId = setInterval(() => this._advanceSchedule(sessionId), 4500);
    this.emit();
  }

  private _advanceSchedule(sessionId: number): void {
    if (!this.musicActive || sessionId !== this.musicSessionId) return;
    const ctx = this.ctx;
    const dest = this.musicWarmFilter;
    if (!ctx || !dest) return;

    const horizon = ctx.currentTime + LOOP * 1.4;
    while (this.musicScheduledUntil < horizon) {
      this.scheduleLoop(this.musicScheduledUntil, dest);
      this.musicScheduledUntil += LOOP;
    }
  }

  /** Public startMusic — delegates cleanly to single-stream syncPlayback (never stacks!). */
  public startMusic(): void {
    this.pausedByVisibility = false;
    this.pausedByFdr = false;
    this.syncPlayback();
  }

  public stopMusic(): void {
    this.pausedByVisibility = false;
    this.teardownMusicNodes(0.45);
  }

  public pauseMusic(): void {
    this.teardownMusicNodes(0.35);
  }

  public resumeMusic(): void {
    this.syncPlayback();
  }

  public duckMusic(duckDuration = 2.4): void {
    const ctx = this.ctx;
    const master = this.musicMaster;
    if (!ctx || !master || !this.musicActive) return;
    const now = ctx.currentTime;
    const base = this.targetGain();
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(base, now);
    master.gain.linearRampToValueAtTime(0.06, now + 0.15);
    master.gain.linearRampToValueAtTime(0.06, now + duckDuration - 0.35);
    master.gain.linearRampToValueAtTime(base, now + duckDuration);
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

  /** Silky warm welcome engine purr + inviting kalimba chord */
  public playEngineStart(): void {
    fdrAudioManager.pause(true);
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
    const ctx = this.getSfxCtx();
    if (ctx && this.sfxFilter && this.noiseBuffer) {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(550, now);
      bp.frequency.exponentialRampToValueAtTime(2200, now + 0.35);
      bp.Q.setValueAtTime(1.6, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      src.connect(bp);
      bp.connect(gain);
      gain.connect(this.sfxFilter);
      src.start(now);
      src.stop(now + 0.45);
    }
    this.playWarmNote(293.66, 0.0, 0.28, 'sine', 0.12, 440.0);
    this.playWarmNote(440.0, 0.05, 0.32, 'sine', 0.11, 587.33);
  }

  /** Playful, friendly Katsina explorer truck double-beep horn */
  public playHorn(): void {
    this.playWarmNote(440.0, 0.0, 0.11, 'triangle', 0.11);
    this.playWarmNote(554.37, 0.0, 0.11, 'sine', 0.09);
    this.playWarmNote(440.0, 0.15, 0.16, 'triangle', 0.11);
    this.playWarmNote(554.37, 0.15, 0.16, 'sine', 0.09);
  }

  /** Gentle marimba step when selecting a landmark or gate */
  public playDriveStep(): void {
    this.playWarmNote(369.99, 0.0, 0.09, 'sine', 0.085);
    this.playWarmNote(493.88, 0.045, 0.14, 'sine', 0.09);
  }

  /** Soft wooden knock (friendly, never grating) on wrong quiz tap */
  public playWrongTap(): void {
    this.playWarmNote(260, 0.0, 0.12, 'sine', 0.1, 210);
    this.playWarmNote(195, 0.09, 0.18, 'sine', 0.09, 165);
  }

  /** Crisp ascending kalimba sparkle on answer streaks */
  public playStreakSpark(): void {
    this.playWarmNote(587.33, 0.0, 0.12, 'sine', 0.1);
    this.playWarmNote(739.99, 0.05, 0.14, 'sine', 0.11);
    this.playWarmNote(880.0, 0.1, 0.18, 'sine', 0.12);
    this.playWarmNote(1174.66, 0.15, 0.24, 'sine', 0.11);
  }

  /** Celebratory warm kora arpeggio on Citizen Rank Up */
  public playRankUp(): void {
    this.duckMusic(1.8);
    [440.0, 554.37, 587.33, 739.99, 880.0].forEach((f, i) => {
      this.playWarmNote(f, i * 0.075, 0.26, 'sine', 0.13);
    });
  }

  /** Joyful warm Sarkin Gaskiya (8/8) victory fanfare */
  public playVictoryFanfare(): void {
    this.duckMusic(2.8);
    const notes: Array<[number, number, number]> = [
      [587.33, 0.0, 0.18],
      [739.99, 0.11, 0.18],
      [880.0, 0.22, 0.22],
      [1174.66, 0.35, 0.55],
      [880.0, 0.35, 0.5],
      [739.99, 0.35, 0.5],
    ];
    notes.forEach(([f, offset, dur]) => {
      this.playWarmNote(f, offset, dur, 'sine', 0.13);
    });
  }
}

export const gameAudio = new GameAudioEngine();

export function useGameAudioState(): GameAudioSnapshot {
  const [snap, setSnap] = useState<GameAudioSnapshot>(() => gameAudio.getSnapshot());
  useEffect(() => gameAudio.subscribe(setSnap), []);
  return snap;
}
