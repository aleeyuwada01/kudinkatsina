import React, { useEffect, useRef } from 'react';
import { ArrowRight, Share2, Trophy, Volume2, VolumeX } from 'lucide-react';

const CONFETTI_COLORS = ['#008751', '#10b981', '#fbbf24', '#f59e0b', '#ffffff', '#b45309', '#38bdf8'];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vr: number;
  color: string;
  life: number;
  shape: 0 | 1;
}

/**
 * Lightweight full-screen confetti (single canvas, capped DPR, fewer particles on low-end phones).
 * Re-fires whenever `tick` changes. `big` = longer, denser victory burst.
 */
export const ConfettiBurst: React.FC<{ tick: number; big?: boolean }> = ({ tick, big = false }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef(0);

  useEffect(() => {
    if (tick <= 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const lowEnd = (navigator.hardwareConcurrency || 4) <= 4 || w <= 540;
    const count = big ? (lowEnd ? 130 : 220) : lowEnd ? 70 : 120;
    const originY = big ? h * 0.35 : h * 0.55;

    const particles: Particle[] = Array.from({ length: count }, (_, i) => {
      const fromLeft = i % 2 === 0;
      const angle = (fromLeft ? -0.55 : -(Math.PI - 0.55)) + (Math.random() - 0.5) * 0.9;
      const speed = (big ? 11 : 8.5) + Math.random() * (big ? 9 : 6);
      return {
        x: big ? w * 0.5 + (Math.random() - 0.5) * w * 0.3 : fromLeft ? w * 0.15 : w * 0.85,
        y: originY,
        vx: Math.cos(big ? Math.random() * Math.PI * 2 : angle) * speed * (big ? 0.7 : 1),
        vy: Math.sin(big ? Math.random() * Math.PI * 2 : angle) * speed * (big ? 0.7 : 1) - (big ? 4 : 0),
        size: 5 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.35,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        life: 0,
        shape: Math.random() > 0.5 ? 1 : 0,
      };
    });

    const maxFrames = big ? 190 : 120;
    let frame = 0;
    cancelAnimationFrame(rafRef.current);

    const step = () => {
      frame += 1;
      ctx.clearRect(0, 0, w, h);
      for (const p of particles) {
        p.vy += 0.26;
        p.vx *= 0.992;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        p.life += 1;
        const fade = Math.max(0, 1 - Math.max(0, frame - maxFrames * 0.65) / (maxFrames * 0.35));
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === 0) {
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      if (frame < maxFrames) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
    };
    rafRef.current = requestAnimationFrame(step);

    return () => cancelAnimationFrame(rafRef.current);
  }, [tick, big]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[95]"
    />
  );
};

export interface GameToastData {
  id: number;
  emoji: string;
  title: string;
  subtitle: string;
}

/** Slide-down celebration toast (rank-ups, streak milestones). */
export const GameToast: React.FC<{ toast: GameToastData | null; onDone: () => void }> = ({ toast, onDone }) => {
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(onDone, 3400);
    return () => window.clearTimeout(t);
  }, [toast, onDone]);

  if (!toast) return null;
  return (
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      className="animate-sheet-up pointer-events-none fixed top-16 left-1/2 z-[96] w-[min(92vw,380px)] -translate-x-1/2"
    >
      <div className="flex items-center gap-3 rounded-2xl border border-amber-400/50 bg-gradient-to-r from-[#06241b] via-[#0a3a2a] to-[#06241b] px-4 py-3 text-white shadow-2xl shadow-black/40">
        <span className="text-3xl leading-none">{toast.emoji}</span>
        <div className="min-w-0">
          <div className="font-editorial truncate text-sm font-extrabold text-amber-300">{toast.title}</div>
          <div className="truncate text-[11.5px] font-medium text-emerald-100">{toast.subtitle}</div>
        </div>
      </div>
    </div>
  );
};

/** "Tap to Start Driving" gate — doubles as the user gesture that unlocks game audio. */
export const GameStartScreen: React.FC<{
  open: boolean;
  isHa: boolean;
  hasProgress: boolean;
  solved: number;
  total: number;
  soundOn: boolean;
  onToggleSound: () => void;
  onStart: () => void;
}> = ({ open, isHa, hasProgress, solved, total, soundOn, onToggleSound, onStart }) => {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Start the Katsina Money Road game"
      className="fixed inset-0 z-[92] flex items-center justify-center bg-[#03120d]/88 p-4 backdrop-blur-md"
    >
      <div className="animate-tab-in relative w-full max-w-sm overflow-hidden rounded-3xl border border-amber-400/40 bg-gradient-to-b from-[#06241b] to-[#03130e] p-6 text-center text-white shadow-2xl">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#b45309] via-amber-300 to-[#008751]" />

        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundOn ? 'Mute sound' : 'Unmute sound'}
          className="touch-press absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-emerald-100"
        >
          {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-400/15 text-3xl">
          🚚
        </div>
        <h2 className="font-editorial mt-4 text-xl font-extrabold">
          {isHa ? 'Tuƙa Motar Katsina' : 'Drive the Katsina Money Road'}
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-emerald-100/85">
          {isHa
            ? 'Tuƙa motar Katsina da GAS da TURBO, tattara tsabar Naira 20 a hanya, sauya rana/dare, ka amsa tambayoyin tashoshi 8 don zama Sarkin Gaskiya!'
            : 'Drive manually with GAS, 🔥 TURBO & 📯 Horn, grab 20 spinning Naira road coins, switch Day/Sunset/Night sky & conquer all 8 landmarks to become Sarkin Gaskiya!'}
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-bold text-amber-200/95">
          <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5">▲ Gas &amp; 🔥 Turbo</span>
          <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5">🪙 20 Road Coins</span>
          <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5">☀️🌅🌙 Sky Switch</span>
        </div>

        {hasProgress && (
          <div className="font-mono-num mt-3 inline-flex rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-200">
            {isHa ? `Ci gabanka: ${solved}/${total}` : `Welcome back · ${solved}/${total} landmarks`}
          </div>
        )}

        <button
          type="button"
          onClick={onStart}
          className="touch-press mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#008751] via-emerald-600 to-amber-600 px-5 py-3.5 text-sm font-extrabold text-white shadow-lg"
        >
          <span>{hasProgress ? (isHa ? 'Ci Gaba Da Tuƙi' : 'Continue Driving') : isHa ? 'Fara Tuƙi' : 'Start Driving'}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
        <p className="mt-2.5 text-[10.5px] text-emerald-200/65">
          {isHa ? 'Kiɗan Afro-Kalimba mai daɗi yana kunne — za ka iya canzawa ko kashewa a sama' : 'Soothing Afro-Kalimba soundtrack ready — tap speaker to switch Music / SFX / Mute'}
        </p>
      </div>
    </div>
  );
};

/** Full-screen Sarkin Gaskiya (8/8) victory card. */
export const VictoryModal: React.FC<{
  open: boolean;
  isHa: boolean;
  bestStreak: number;
  totalCoins?: number;
  onClose: () => void;
  onShare: () => void;
  onCheckLga?: () => void;
}> = ({ open, isHa, bestStreak, totalCoins = 800, onClose, onShare, onCheckLga }) => {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sarkin Gaskiya victory"
      className="fixed inset-0 z-[93] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-tab-in w-full max-w-sm overflow-hidden rounded-3xl border border-amber-400/50 bg-gradient-to-b from-[#06241b] via-[#0a3a2a] to-[#3b1d06] p-6 text-center text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <Trophy className="mx-auto h-14 w-14 text-amber-300 drop-shadow" />
        <div className="font-mono-num mt-2 text-xs font-bold tracking-widest text-amber-300">{totalCoins} / 1000 COINS</div>
        <h2 className="font-editorial mt-1 text-2xl font-extrabold">Sarkin Gaskiya 🏆</h2>
        <p className="mt-2 text-xs leading-relaxed text-emerald-100/90">
          {isHa
            ? 'Ka kammala dukkan tashoshin Katsina — daga Kofar Soro zuwa Hasumiyar Gobarau!'
            : 'You conquered every Katsina landmark — from Kofar Soro to the Gobarau Minaret!'}
        </p>
        {bestStreak > 0 && (
          <div className="font-mono-num mt-3 inline-flex rounded-full border border-orange-400/40 bg-orange-500/15 px-3 py-1 text-[11px] font-bold text-orange-200">
            🔥 {isHa ? `Mafi kyawun jere: x${bestStreak}` : `Best streak: x${bestStreak}`}
          </div>
        )}
        <div className="mt-5 grid gap-2">
          <button
            type="button"
            onClick={onShare}
            className="touch-press inline-flex items-center justify-center gap-2 rounded-2xl bg-[#008751] px-4 py-3 text-sm font-extrabold text-white"
          >
            <Share2 className="h-4 w-4" />
            <span>{isHa ? 'Raba Nasararka' : 'Share My Victory'}</span>
          </button>
          {onCheckLga && (
            <button
              type="button"
              onClick={onCheckLga}
              className="touch-press rounded-2xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-bold text-white"
            >
              {isHa ? 'Duba Ƙaramar Hukumata' : 'Check My LGA →'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="touch-press px-4 py-2 text-xs font-semibold text-emerald-200/80"
          >
            {isHa ? 'Rufe' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
