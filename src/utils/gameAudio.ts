/**
 * Zero-download procedural Web Audio API sound effects + background music
 * for the 3D Katsina Money Road Game.
 *
 * Background music: Afrobeats-inspired synthesized loop — no files, no network,
 * works offline on low-end Android & iOS. Inspired by Subway Surfers energy:
 * upbeat, looping, rhythmic, immersive. 120 BPM Katsina groove.
 */

const SOUND_PREF_KEY = 'kudinkatsina-game-sound-v1';

// ─── Musical constants ──────────────────────────────────────────────────────
const BPM = 120;
const BEAT = 60 / BPM;           // 0.5 s per beat
const BAR  = BEAT * 4;           // 2 s per bar
const LOOP = BAR * 8;            // 16 s full loop

// Katsina Afrobeats scale: D major pentatonic in Hz (D3-D5)
// D3  E3  F#3  A3  B3  D4  E4  F#4  A4  B4  D5
const SCALE = [146.83, 164.81, 185.00, 220.00, 246.94, 293.66, 329.63, 369.99, 440.00, 493.88, 587.33];
// Bass notes: D2  A2  B2  F#2
const BASS  = [73.42, 110.00, 123.47, 92.50];

// Melody patterns (index into SCALE) — 2-bar phrase
const MELODY_PAT = [7, 9, 10, 9, 7, 5, 4, 5, 7, 9, 7, 5, 4, 2, 0, 2];
// Bass pattern (index into BASS, one per beat)
const BASS_PAT   = [0, 0, 1, 1, 2, 2, 3, 1, 0, 0, 1, 2, 2, 1, 0, 0];
// Chord stab pattern (beats inside a bar: 0=no, 1=hit)
const STAB_PAT   = [1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1];
// D major chord frequencies
const CHORD = [293.66, 369.99, 440.00, 554.37];

class GameAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private startPlayed = false;

  // Music state
  private musicMaster: GainNode | null = null;
  private musicSources: AudioBufferSourceNode[] = [];
  private musicScheduledUntil = 0;
  private musicSchedulerId: ReturnType<typeof setInterval> | null = null;
  private musicPlaying = false;
  private loopCount = 0;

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

  public isEnabled(): boolean { return this.enabled; }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    try { localStorage.setItem(SOUND_PREF_KEY, next ? '1' : '0'); } catch { /* ignore */ }
    if (!next) this.stopMusic();
    else if (this.musicPlaying) this.startMusic();
  }

  private getCtx(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => undefined);
      return this.ctx;
    } catch { return null; }
  }

  private playTone(
    freq: number, startOffset: number, duration: number,
    type: OscillatorType = 'triangle', peakGain = 0.16, endFreq?: number
  ): void {
    const ctx = this.getCtx();
    if (!ctx) return;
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
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // ─── Background Music Engine ─────────────────────────────────────────────

  /** Schedule one full 16-second loop starting at `startAt` (ctx time). */
  private scheduleLoop(startAt: number): void {
    const ctx = this.getCtx();
    if (!ctx || !this.musicMaster) return;
    const master = this.musicMaster;
    const loopNum = this.loopCount++;

    // ── 1. KICK DRUM (4-on-the-floor Afrobeats kick) ──────────────────────
    for (let beat = 0; beat < 16; beat++) {
      const t = startAt + beat * BEAT;
      const kick = ctx.createOscillator();
      const kgain = ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(160, t);
      kick.frequency.exponentialRampToValueAtTime(50, t + 0.08);
      kgain.gain.setValueAtTime(0.0001, t);
      kgain.gain.exponentialRampToValueAtTime(0.55, t + 0.004);
      kgain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      kick.connect(kgain); kgain.connect(master);
      kick.start(t); kick.stop(t + 0.2);
    }

    // ── 2. SNARE (beats 2 & 4 of each bar) ────────────────────────────────
    for (let bar = 0; bar < 4; bar++) {
      [1, 3].forEach(snBeat => {
        const t = startAt + (bar * 4 + snBeat) * BEAT;
        // Noise burst via multiple detuned saws
        [0.5, 0.52, 0.48, 0.55].forEach((detune, i) => {
          const sn = ctx.createOscillator();
          const sg = ctx.createGain();
          sn.type = 'sawtooth';
          sn.frequency.setValueAtTime(220 * detune + i * 11, t);
          sg.gain.setValueAtTime(0.0001, t);
          sg.gain.exponentialRampToValueAtTime(0.07, t + 0.003);
          sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
          sn.connect(sg); sg.connect(master);
          sn.start(t); sn.stop(t + 0.09);
        });
        // High snap
        const snap = ctx.createOscillator();
        const snapg = ctx.createGain();
        snap.type = 'triangle';
        snap.frequency.setValueAtTime(800, t);
        snap.frequency.exponentialRampToValueAtTime(180, t + 0.04);
        snapg.gain.setValueAtTime(0.0001, t);
        snapg.gain.exponentialRampToValueAtTime(0.18, t + 0.003);
        snapg.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
        snap.connect(snapg); snapg.connect(master);
        snap.start(t); snap.stop(t + 0.09);
      });
    }

    // ── 3. HI-HAT (16th-note Afrobeats swing pattern) ─────────────────────
    for (let sixteenth = 0; sixteenth < 32; sixteenth++) {
      const isOpen = (sixteenth % 8 === 6);
      const isAcc  = (sixteenth % 2 === 1);     // off-beat accent
      const t = startAt + sixteenth * (BEAT / 2);
      const vol = isOpen ? 0.09 : isAcc ? 0.055 : 0.038;
      const dur = isOpen ? 0.14 : 0.04;
      [3800, 7200, 11000].forEach((freq, i) => {
        const hh = ctx.createOscillator();
        const hg = ctx.createGain();
        hh.type = 'square';
        hh.frequency.setValueAtTime(freq + i * 300, t);
        hg.gain.setValueAtTime(0.0001, t);
        hg.gain.exponentialRampToValueAtTime(vol / (i + 1), t + 0.002);
        hg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        hh.connect(hg); hg.connect(master);
        hh.start(t); hh.stop(t + dur + 0.01);
      });
    }

    // ── 4. BASS LINE (sliding Afrobeats bass) ─────────────────────────────
    BASS_PAT.forEach((bIdx, beat) => {
      const t = startAt + beat * BEAT;
      const nextT = startAt + (beat + 1) * BEAT;
      const freq = BASS[bIdx];
      const nextFreq = BASS[BASS_PAT[(beat + 1) % BASS_PAT.length]];
      const bass = ctx.createOscillator();
      const bg = ctx.createGain();
      bass.type = 'sawtooth';
      bass.frequency.setValueAtTime(freq, t);
      bass.frequency.exponentialRampToValueAtTime(nextFreq, nextT - 0.04);
      bg.gain.setValueAtTime(0.0001, t);
      bg.gain.exponentialRampToValueAtTime(0.28, t + 0.01);
      bg.gain.setValueAtTime(0.28, nextT - 0.06);
      bg.gain.exponentialRampToValueAtTime(0.0001, nextT - 0.01);
      // Simple low-pass warmth via two-stage gain shaping
      bass.connect(bg); bg.connect(master);
      bass.start(t); bass.stop(nextT + 0.02);

      // Sub bass octave below for body
      const sub = ctx.createOscillator();
      const subg = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(freq / 2, t);
      subg.gain.setValueAtTime(0.0001, t);
      subg.gain.exponentialRampToValueAtTime(0.18, t + 0.01);
      subg.gain.exponentialRampToValueAtTime(0.0001, nextT - 0.01);
      sub.connect(subg); subg.connect(master);
      sub.start(t); sub.stop(nextT + 0.02);
    });

    // ── 5. CHORD STABS (Afrobeats piano/synth stabs) ──────────────────────
    STAB_PAT.forEach((hit, beat) => {
      if (!hit) return;
      const t = startAt + beat * BEAT;
      CHORD.forEach((freq, i) => {
        const stab = ctx.createOscillator();
        const sg = ctx.createGain();
        stab.type = i < 2 ? 'triangle' : 'sine';
        stab.frequency.setValueAtTime(freq, t);
        sg.gain.setValueAtTime(0.0001, t);
        sg.gain.exponentialRampToValueAtTime(0.055 / (i * 0.4 + 1), t + 0.008);
        sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        stab.connect(sg); sg.connect(master);
        stab.start(t); stab.stop(t + 0.22);
      });
    });

    // ── 6. MELODIC LEAD (call & response — alternates every 2 bars) ───────
    const melOffset = (loopNum % 2) * 8;   // vary melody between loops
    MELODY_PAT.forEach((sIdx, step) => {
      const offset = (melOffset + step) % MELODY_PAT.length;
      const t = startAt + step * (BEAT / 2);         // 8th-note melody
      const freq = SCALE[(sIdx + (loopNum % 3)) % SCALE.length];
      const nextFreq = SCALE[(MELODY_PAT[(step + 1) % MELODY_PAT.length]) % SCALE.length];
      const isLong = step % 4 === 3;
      const dur = isLong ? BEAT * 0.75 : BEAT * 0.42;
      void offset;

      const lead = ctx.createOscillator();
      const lg = ctx.createGain();
      lead.type = 'triangle';
      lead.frequency.setValueAtTime(freq, t);
      if (isLong) lead.frequency.exponentialRampToValueAtTime(nextFreq * 0.998, t + dur);
      lg.gain.setValueAtTime(0.0001, t);
      lg.gain.exponentialRampToValueAtTime(0.095, t + 0.012);
      lg.gain.exponentialRampToValueAtTime(0.07, t + dur * 0.6);
      lg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      lead.connect(lg); lg.connect(master);
      lead.start(t); lead.stop(t + dur + 0.02);

      // Harmonised 3rd above (Afrobeats layering)
      if (step % 2 === 0) {
        const harm = ctx.createOscillator();
        const hg2 = ctx.createGain();
        harm.type = 'sine';
        harm.frequency.setValueAtTime(freq * 1.26, t);
        hg2.gain.setValueAtTime(0.0001, t);
        hg2.gain.exponentialRampToValueAtTime(0.028, t + 0.015);
        hg2.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.7);
        harm.connect(hg2); hg2.connect(master);
        harm.start(t); harm.stop(t + dur + 0.02);
      }
    });

    // ── 7. CONGAS / TOMS (Afrobeats rhythmic talking-drum flavour) ─────────
    const congaPat = [0,0,1,0, 0,1,0,0, 1,0,0,1, 0,0,1,0];
    congaPat.forEach((hit, beat) => {
      if (!hit) return;
      const t = startAt + beat * BEAT;
      [260, 320, 440].forEach((f, i) => {
        const cg = ctx.createOscillator();
        const cgn = ctx.createGain();
        cg.type = 'triangle';
        cg.frequency.setValueAtTime(f, t);
        cg.frequency.exponentialRampToValueAtTime(f * 0.72, t + 0.1);
        cgn.gain.setValueAtTime(0.0001, t);
        cgn.gain.exponentialRampToValueAtTime(0.12 / (i + 1), t + 0.005);
        cgn.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
        cg.connect(cgn); cgn.connect(master);
        cg.start(t); cg.stop(t + 0.16);
      });
    });
  }

  /** Start the looping Afrobeats background track. */
  public startMusic(): void {
    this.musicPlaying = true;
    if (!this.enabled) return;
    const ctx = this.getCtx();
    if (!ctx) return;

    // Create / re-use master gain for music (separate from SFX)
    if (!this.musicMaster) {
      this.musicMaster = ctx.createGain();
      this.musicMaster.gain.setValueAtTime(0.0, ctx.currentTime);
      this.musicMaster.connect(ctx.destination);
    }

    // Fade in
    const master = this.musicMaster;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value || 0.0001, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.42, ctx.currentTime + 1.5);

    // Schedule first loop immediately, then schedule ahead continuously
    this.loopCount = 0;
    this.musicScheduledUntil = ctx.currentTime;
    this._advanceSchedule();

    // Keep scheduling 2 loops ahead every 8 seconds
    if (this.musicSchedulerId) clearInterval(this.musicSchedulerId);
    this.musicSchedulerId = setInterval(() => this._advanceSchedule(), 8000);
  }

  private _advanceSchedule(): void {
    const ctx = this.getCtx();
    if (!ctx || !this.musicMaster) return;
    // Schedule 2 loops ahead of current playhead
    const horizon = ctx.currentTime + LOOP * 2;
    while (this.musicScheduledUntil < horizon) {
      this.scheduleLoop(this.musicScheduledUntil);
      this.musicScheduledUntil += LOOP;
    }
  }

  /** Stop the background music with a fade-out. */
  public stopMusic(): void {
    this.musicPlaying = false;
    const ctx = this.ctx;
    if (!ctx || !this.musicMaster) return;
    const master = this.musicMaster;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value || 0.42, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.0, ctx.currentTime + 0.8);
    if (this.musicSchedulerId) {
      clearInterval(this.musicSchedulerId);
      this.musicSchedulerId = null;
    }
  }

  /** Pause music (fade out but remember it was playing). */
  public pauseMusic(): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicMaster) return;
    const master = this.musicMaster;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value || 0.42, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.0, ctx.currentTime + 0.6);
    if (this.musicSchedulerId) {
      clearInterval(this.musicSchedulerId);
      this.musicSchedulerId = null;
    }
  }

  /** Resume music after pause (fade in). */
  public resumeMusic(): void {
    if (!this.musicPlaying || !this.enabled) return;
    this.startMusic();
  }

  /** Duck music volume (e.g. during victory fanfare), then restore. */
  public duckMusic(duckDuration = 2.5): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicMaster) return;
    const master = this.musicMaster;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(0.42, now);
    master.gain.linearRampToValueAtTime(0.08, now + 0.15);
    master.gain.linearRampToValueAtTime(0.08, now + duckDuration - 0.4);
    master.gain.linearRampToValueAtTime(0.42, now + duckDuration);
  }

  // ─── SFX Methods (unchanged) ─────────────────────────────────────────────

  /** Joyful warm pentatonic welcome fanfare when starting the 3D Katsina journey */
  public playGameStart(force = false): void {
    if (this.startPlayed && !force) return;
    this.startPlayed = true;
    this.playTone(587.33, 0.0, 0.18, 'triangle', 0.15);
    this.playTone(739.99, 0.09, 0.18, 'triangle', 0.15);
    this.playTone(880.0,  0.18, 0.2,  'triangle', 0.16);
    this.playTone(1174.66,0.28, 0.36, 'sine',     0.18);
    this.playTone(1760.0, 0.3,  0.28, 'sine',     0.06);
  }

  /** Iconic crisp 2-tone arcade golden Naira Coin Collect sound */
  public playCoinCollect(): void {
    this.playTone(987.77,  0.0,   0.09, 'sine',     0.18);
    this.playTone(1318.51, 0.075, 0.28, 'sine',     0.2);
    this.playTone(1975.53, 0.075, 0.22, 'triangle', 0.07);
  }

  /** Subtle warm Kalangu-inspired tap when driving to a station */
  public playDriveStep(): void {
    this.playTone(320, 0.0,  0.08, 'triangle', 0.11, 460);
    this.playTone(520, 0.04, 0.07, 'sine',     0.07);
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
    this.playTone(90,     0.0,  0.45, 'sawtooth', 0.07, 210);
    this.playTone(140,    0.12, 0.4,  'triangle', 0.06, 320);
    this.playTone(1046.5, 0.42, 0.14, 'sine',     0.14);
    this.playTone(1568.0, 0.5,  0.3,  'sine',     0.16);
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
