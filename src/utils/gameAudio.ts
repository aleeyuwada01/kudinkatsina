/**
 * Zero-download procedural Web Audio API sound effects + background music
 * for the 3D Katsina Money Road Game.
 *
 * Background music: Afrobeats-inspired synthesized loop — no files, no network,
 * works offline on low-end Android & iOS. 120 BPM Katsina groove.
 */

const SOUND_PREF_KEY = 'kudinkatsina-game-sound-v1';

// ─── Musical constants ──────────────────────────────────────────────────────
const BPM = 120;
const BEAT = 60 / BPM; // 0.5 s per beat
const BAR = BEAT * 4;  // 2 s per bar
const LOOP = BAR * 8;  // 16 s full loop

// Katsina Afrobeats scale: D major pentatonic in Hz (D3-D5)
const SCALE = [146.83, 164.81, 185.0, 220.0, 246.94, 293.66, 329.63, 369.99, 440.0, 493.88, 587.33];
// Bass notes: D2 A2 B2 F#2
const BASS = [73.42, 110.0, 123.47, 92.5];

const MELODY_PAT = [7, 9, 10, 9, 7, 5, 4, 5, 7, 9, 7, 5, 4, 2, 0, 2];
const BASS_PAT = [0, 0, 1, 1, 2, 2, 3, 1, 0, 0, 1, 2, 2, 1, 0, 0];
const STAB_PAT = [1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1];
const CHORD = [293.66, 369.99, 440.0, 554.37];

interface TrackedNode {
  osc: OscillatorNode;
  stopAt: number;
}

class GameAudioEngine {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private enabled = true;
  private startPlayed = false;

  // Music session state (strictly isolated per startMusic session to prevent overlapping loops)
  private musicMaster: GainNode | null = null;
  private musicSessionId = 0;
  private scheduledNodes: TrackedNode[] = [];
  private musicScheduledUntil = 0;
  private musicSchedulerId: ReturnType<typeof setInterval> | null = null;
  private musicWanted = false;
  private musicActive = false;
  private loopCount = 0;
  private pausedByVisibility = false;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(SOUND_PREF_KEY);
        if (saved === '0') this.enabled = false;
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
    if (!next) {
      this.teardownMusicNodes(0.35);
    } else if (this.musicWanted && !document.hidden) {
      this.startMusic();
    }
  }

  private getCtx(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
        this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
        this.compressor.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => undefined);
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private getOutputNode(): AudioNode | null {
    const ctx = this.getCtx();
    if (!ctx) return null;
    return this.compressor || ctx.destination;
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
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // ─── Background Music Engine ─────────────────────────────────────────────

  private trackOsc(osc: OscillatorNode, stopAt: number): void {
    this.scheduledNodes.push({ osc, stopAt });
  }

  private pruneFinishedOscs(now: number): void {
    if (this.scheduledNodes.length > 400) {
      this.scheduledNodes = this.scheduledNodes.filter((n) => n.stopAt > now);
    }
  }

  /** Stops & disconnects all currently scheduled music nodes and timer cleanly. */
  private teardownMusicNodes(fadeSec = 0.45): void {
    if (this.musicSchedulerId) {
      clearInterval(this.musicSchedulerId);
      this.musicSchedulerId = null;
    }
    this.musicActive = false;
    this.musicSessionId += 1;

    const ctx = this.ctx;
    const oldMaster = this.musicMaster;
    const oldNodes = this.scheduledNodes;
    this.musicMaster = null;
    this.scheduledNodes = [];

    if (!ctx || !oldMaster) {
      oldNodes.forEach(({ osc }) => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // ignore already stopped nodes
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
    for (const { osc, stopAt } of oldNodes) {
      try {
        if (stopAt > now) {
          osc.stop(Math.min(stopAt, killAt));
        }
      } catch {
        // ignore
      }
    }

    window.setTimeout(() => {
      try {
        oldMaster.disconnect();
      } catch {
        // ignore
      }
    }, Math.ceil((fadeSec + 0.15) * 1000));
  }

  /** Schedule one full 16-second loop starting at `startAt` (ctx time). */
  private scheduleLoop(startAt: number, master: GainNode): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const loopNum = this.loopCount++;
    this.pruneFinishedOscs(ctx.currentTime);

    const scheduleNote = (
      type: OscillatorType,
      freq: number,
      t: number,
      stopAt: number,
      peak: number,
      endFreq?: number
    ) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (endFreq && stopAt > t) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, Math.max(t + 0.02, stopAt - 0.01));
      }
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, stopAt);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      const end = stopAt + 0.02;
      osc.stop(end);
      this.trackOsc(osc, end);
    };

    // 1. KICK DRUM (4-on-the-floor Afrobeats kick)
    for (let beat = 0; beat < 16; beat++) {
      const t = startAt + beat * BEAT;
      scheduleNote('sine', 160, t, t + 0.18, 0.48, 50);
    }

    // 2. SNARE (beats 2 & 4 of each bar)
    for (let bar = 0; bar < 4; bar++) {
      for (const snBeat of [1, 3]) {
        const t = startAt + (bar * 4 + snBeat) * BEAT;
        [0.5, 0.52, 0.48, 0.55].forEach((detune, i) => {
          scheduleNote('sawtooth', 220 * detune + i * 11, t, t + 0.07, 0.06);
        });
        scheduleNote('triangle', 800, t, t + 0.07, 0.15, 180);
      }
    }

    // 3. HI-HAT (16th-note Afrobeats swing pattern)
    for (let sixteenth = 0; sixteenth < 32; sixteenth++) {
      const isOpen = sixteenth % 8 === 6;
      const isAcc = sixteenth % 2 === 1;
      const t = startAt + sixteenth * (BEAT / 2);
      const vol = isOpen ? 0.08 : isAcc ? 0.05 : 0.032;
      const dur = isOpen ? 0.14 : 0.04;
      [3800, 7200, 11000].forEach((freq, i) => {
        scheduleNote('square', freq + i * 300, t, t + dur, vol / (i + 1));
      });
    }

    // 4. BASS LINE (Afrobeats bass + sub octave)
    BASS_PAT.forEach((bIdx, beat) => {
      const t = startAt + beat * BEAT;
      const nextT = startAt + (beat + 1) * BEAT;
      const freq = BASS[bIdx];
      scheduleNote('sawtooth', freq, t, nextT - 0.02, 0.22);
      scheduleNote('sine', freq / 2, t, nextT - 0.02, 0.16);
    });

    // 5. CHORD STABS (Afrobeats off-beat stabs)
    STAB_PAT.forEach((hit, beat) => {
      if (!hit) return;
      const t = startAt + beat * BEAT;
      CHORD.forEach((freq, i) => {
        scheduleNote(i < 2 ? 'triangle' : 'sine', freq, t, t + 0.18, 0.05 / (i * 0.4 + 1));
      });
    });

    // 6. MELODIC LEAD (call & response — varies across loops)
    MELODY_PAT.forEach((sIdx, step) => {
      const t = startAt + step * (BEAT / 2);
      const freq = SCALE[(sIdx + (loopNum % 3)) % SCALE.length];
      const nextFreq = SCALE[MELODY_PAT[(step + 1) % MELODY_PAT.length] % SCALE.length];
      const isLong = step % 4 === 3;
      const dur = isLong ? BEAT * 0.75 : BEAT * 0.42;
      scheduleNote('triangle', freq, t, t + dur, 0.09, isLong ? nextFreq * 0.998 : undefined);

      if (step % 2 === 0) {
        scheduleNote('sine', freq * 1.26, t, t + dur * 0.7, 0.025);
      }
    });

    // 7. CONGAS (talking-drum percussion accent)
    const congaPat = [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0];
    congaPat.forEach((hit, beat) => {
      if (!hit) return;
      const t = startAt + beat * BEAT;
      [260, 320, 440].forEach((f, i) => {
        scheduleNote('triangle', f, t, t + 0.14, 0.11 / (i + 1), f * 0.72);
      });
    });
  }

  /** Start the looping Afrobeats background track (idempotent — tears down any prior session). */
  public startMusic(): void {
    this.musicWanted = true;
    this.pausedByVisibility = false;
    if (!this.enabled) return;

    const ctx = this.getCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;

    // Tear down any previous music session immediately so loops can NEVER stack/overlap
    this.teardownMusicNodes(0.15);

    const sessionId = ++this.musicSessionId;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.connect(out);
    master.gain.linearRampToValueAtTime(0.38, ctx.currentTime + 1.2);

    this.musicMaster = master;
    this.musicActive = true;
    this.loopCount = 0;
    this.musicScheduledUntil = ctx.currentTime;
    this._advanceSchedule(sessionId);

    this.musicSchedulerId = setInterval(() => this._advanceSchedule(sessionId), 8000);
  }

  private _advanceSchedule(sessionId: number): void {
    if (!this.musicActive || sessionId !== this.musicSessionId) return;
    const ctx = this.getCtx();
    const master = this.musicMaster;
    if (!ctx || !master) return;

    const horizon = ctx.currentTime + LOOP * 1.5;
    while (this.musicScheduledUntil < horizon) {
      this.scheduleLoop(this.musicScheduledUntil, master);
      this.musicScheduledUntil += LOOP;
    }
  }

  /** Stop the background music with a smooth fade-out. */
  public stopMusic(): void {
    this.musicWanted = false;
    this.pausedByVisibility = false;
    this.teardownMusicNodes(0.6);
  }

  /** Pause music (tears down scheduled nodes while preserving intent to resume). */
  public pauseMusic(): void {
    this.teardownMusicNodes(0.4);
  }

  /** Resume music if it was wanted before pause/hide/mute. */
  public resumeMusic(): void {
    if (!this.musicWanted || !this.enabled || this.musicActive) return;
    this.startMusic();
  }

  /** Duck music volume smoothly during victory fanfare, then restore. */
  public duckMusic(duckDuration = 2.5): void {
    const ctx = this.ctx;
    const master = this.musicMaster;
    if (!ctx || !master || !this.musicActive) return;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(0.38, now);
    master.gain.linearRampToValueAtTime(0.08, now + 0.15);
    master.gain.linearRampToValueAtTime(0.08, now + duckDuration - 0.4);
    master.gain.linearRampToValueAtTime(0.38, now + duckDuration);
  }

  // ─── SFX Methods ─────────────────────────────────────────────────────────

  /** Joyful warm pentatonic welcome fanfare when starting the 3D Katsina journey */
  public playGameStart(force = false): void {
    if (this.startPlayed && !force) return;
    this.startPlayed = true;
    this.playTone(587.33, 0.0, 0.18, 'triangle', 0.15);
    this.playTone(739.99, 0.09, 0.18, 'triangle', 0.15);
    this.playTone(880.0, 0.18, 0.2, 'triangle', 0.16);
    this.playTone(1174.66, 0.28, 0.36, 'sine', 0.18);
    this.playTone(1760.0, 0.3, 0.28, 'sine', 0.06);
  }

  /** Iconic crisp 2-tone arcade golden Naira Coin Collect sound */
  public playCoinCollect(): void {
    this.playTone(987.77, 0.0, 0.09, 'sine', 0.18);
    this.playTone(1318.51, 0.075, 0.28, 'sine', 0.2);
    this.playTone(1975.53, 0.075, 0.22, 'triangle', 0.07);
  }

  /** Subtle warm Kalangu-inspired tap when driving to a station */
  public playDriveStep(): void {
    this.playTone(320, 0.0, 0.08, 'triangle', 0.11, 460);
    this.playTone(520, 0.04, 0.07, 'sine', 0.07);
  }

  /** Gentle muted low note on wrong quiz guess */
  public playWrongTap(): void {
    this.playTone(230, 0.0, 0.14, 'triangle', 0.12, 175);
  }

  /** Triumphant Sarkin Gaskiya royal victory fanfare — ducks music */
  public playVictoryFanfare(): void {
    this.duckMusic(3.0);
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((n, i) => {
      this.playTone(n, i * 0.085, i === notes.length - 1 ? 0.5 : 0.2, 'triangle', 0.17);
    });
  }

  /** Engine-rev style rising sweep when the player presses Start Driving */
  public playEngineStart(): void {
    this.playTone(90, 0.0, 0.45, 'sawtooth', 0.07, 210);
    this.playTone(140, 0.12, 0.4, 'triangle', 0.06, 320);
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
