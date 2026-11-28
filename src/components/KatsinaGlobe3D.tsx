import React, { useEffect, useRef, useState } from 'react';
import createGlobe from 'cobe';
import { LocateFixed, Pause, Play } from 'lucide-react';
import { useTheme } from './ThemeContext';
import { haptics } from '../utils/haptics';

interface KatsinaGlobe3DProps {
  onOpenFullMap?: () => void;
}

// Convert [lat, lng] to cobe phi/theta so Nigeria/Katsina faces the viewer cleanly
// Katsina center: 12.24° N, 7.82° E
const KATSINA_PHI = 4.55;
const KATSINA_THETA = 0.22;

export const KatsinaGlobe3D: React.FC<KatsinaGlobe3DProps> = ({ onOpenFullMap }) => {
  const { isDark } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerInteracting = useRef<number | null>(null);
  const pointerStartPhi = useRef<number>(KATSINA_PHI);
  const phiRef = useRef<number>(KATSINA_PHI);
  const targetPhiRef = useRef<number | null>(null);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let width = canvas.offsetWidth || 360;
    const onResize = () => {
      if (canvasRef.current) {
        width = canvasRef.current.offsetWidth || 360;
      }
    };
    window.addEventListener('resize', onResize);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const globe = createGlobe(canvas, {
      devicePixelRatio: dpr,
      width: width * dpr,
      height: width * dpr,
      phi: phiRef.current,
      theta: KATSINA_THETA,
      dark: isDark ? 0.92 : 0.05,
      diffuse: isDark ? 1.4 : 1.15,
      mapSamples: 18000,
      mapBrightness: isDark ? 6.2 : 5.0,
      mapBaseBrightness: isDark ? 0.08 : 0.12,
      baseColor: isDark ? [0.18, 0.17, 0.48] : [0.56, 0.63, 0.98],
      markerColor: isDark ? [0.06, 0.96, 0.66] : [0.0, 0.53, 0.32],
      glowColor: isDark ? [0.42, 0.32, 0.96] : [0.76, 0.82, 1.0],
      scale: 1.04,
      opacity: 0.98,
      markers: [
        // Katsina Capital (Primary pulsing hub)
        { location: [12.9908, 7.6018], size: 0.11, color: [0.06, 0.96, 0.66] },
        // Daura
        { location: [13.0358, 8.3235], size: 0.075, color: [0.0, 0.88, 1.0] },
        // Funtua
        { location: [11.5235, 7.3117], size: 0.075, color: [0.06, 0.96, 0.66] },
        // Batsari / Rugu Frontline
        { location: [12.7555, 7.2481], size: 0.07, color: [1.0, 0.28, 0.49] },
        // Kankara
        { location: [11.9311, 7.4112], size: 0.06, color: [1.0, 0.62, 0.26] },
        // Abuja FAAC Treasury Source
        { location: [9.0765, 7.3986], size: 0.08, color: [0.53, 0.46, 1.0] },
      ],
      arcs: [
        // Federal FAAC inflow corridor: Abuja -> Katsina, Daura & Funtua
        { from: [9.0765, 7.3986], to: [12.9908, 7.6018], color: [0.06, 0.96, 0.66] },
        { from: [9.0765, 7.3986], to: [13.0358, 8.3235], color: [0.0, 0.88, 1.0] },
        { from: [9.0765, 7.3986], to: [11.5235, 7.3117], color: [0.53, 0.46, 1.0] },
        { from: [12.9908, 7.6018], to: [12.7555, 7.2481], color: [1.0, 0.28, 0.49] },
      ],
      arcColor: [0.06, 0.96, 0.66],
      arcWidth: 0.65,
      arcHeight: 0.24,
    });

    let rafId = 0;
    const tick = () => {
      if (targetPhiRef.current !== null) {
        const diff = targetPhiRef.current - phiRef.current;
        phiRef.current += diff * 0.08;
        if (Math.abs(diff) < 0.004) {
          phiRef.current = targetPhiRef.current;
          targetPhiRef.current = null;
        }
      } else if (pointerInteracting.current === null && !pausedRef.current) {
        // Gentle orbital sway around Africa/Nigeria so Katsina stays prominent
        phiRef.current += 0.0022;
      }

      globe.update({
        phi: phiRef.current,
        theta: KATSINA_THETA,
        width: width * dpr,
        height: width * dpr,
      });
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      globe.destroy();
    };
  }, [isDark]);

  const handleFocusKatsina = () => {
    haptics.select();
    // Normalize current phi near KATSINA_PHI so it eases cleanly back to Nigeria/Katsina
    const twoPi = Math.PI * 2;
    const mod = ((phiRef.current % twoPi) + twoPi) % twoPi;
    phiRef.current = mod;
    targetPhiRef.current = KATSINA_PHI;
  };

  return (
    <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-slate-200/80 bg-[#f0f3fb] p-4 sm:p-6 dark:border-white/[0.08] dark:bg-[#090a14]">
      {/* Subtle Orion Wireframe Orbital Rings (Matches Images #2 & #3) */}
      <svg
        viewBox="0 0 500 500"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-45 dark:opacity-35"
      >
        <circle cx="250" cy="250" r="195" fill="none" stroke="currentColor" strokeWidth="0.8" className="text-indigo-400/50 dark:text-indigo-400/40" />
        <circle cx="250" cy="250" r="228" fill="none" stroke="currentColor" strokeDasharray="3 6" strokeWidth="0.8" className="text-indigo-400/35 dark:text-indigo-300/30" />
        <ellipse cx="250" cy="250" rx="228" ry="86" fill="none" stroke="currentColor" strokeWidth="0.7" transform="rotate(-18 250 250)" className="text-indigo-400/35 dark:text-cyan-400/25" />
        <ellipse cx="250" cy="250" rx="228" ry="86" fill="none" stroke="currentColor" strokeWidth="0.7" transform="rotate(24 250 250)" className="text-indigo-400/25 dark:text-violet-400/25" />
      </svg>

      {/* Top Controls Row */}
      <div className="relative z-10 mb-2 flex w-full items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-3 py-1 text-[11px] font-semibold text-slate-700 backdrop-blur-sm dark:border-white/10 dark:bg-black/50 dark:text-slate-200">
          <span className="h-2 w-2 rounded-full bg-[#008751] dark:bg-emerald-400" />
          <span>12.24°N, 7.82°E · Katsina / Abuja FAAC Arc</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleFocusKatsina}
            className="touch-press inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:border-slate-300 dark:border-white/12 dark:bg-white/6 dark:text-white dark:hover:bg-white/10"
          >
            <LocateFixed className="h-3 w-3 text-[#008751] dark:text-emerald-400" />
            <span>Katsina</span>
          </button>
          <button
            type="button"
            onClick={() => {
              haptics.tap();
              setPaused((p) => !p);
            }}
            aria-label={paused ? 'Resume globe rotation' : 'Pause globe rotation'}
            className="touch-press inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-slate-300 dark:border-white/12 dark:bg-white/6 dark:text-slate-200"
          >
            {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
          </button>
        </div>
      </div>

      {/* Interactive 3D WebGL Globe Canvas */}
      <div className="relative z-10 aspect-square w-full max-w-[360px] sm:max-w-[400px]">
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            pointerInteracting.current = e.clientX;
            pointerStartPhi.current = phiRef.current;
            targetPhiRef.current = null;
          }}
          onPointerMove={(e) => {
            if (pointerInteracting.current !== null) {
              const delta = e.clientX - pointerInteracting.current;
              phiRef.current = pointerStartPhi.current + delta * 0.0065;
            }
          }}
          onPointerUp={() => {
            pointerInteracting.current = null;
          }}
          onPointerLeave={() => {
            pointerInteracting.current = null;
          }}
          className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
        />
      </div>

      {/* Bottom Compact Coordinates & Map Switcher */}
      <div className="relative z-10 mt-2 flex w-full flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3 text-[11px] text-slate-600 dark:border-white/[0.08] dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Katsina · Daura · Funtua
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-500" /> Frontline LGAs
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-indigo-500" /> Abuja FAAC
          </span>
        </div>
        {onOpenFullMap && (
          <button
            type="button"
            onClick={() => {
              haptics.select();
              onOpenFullMap();
            }}
            className="font-semibold text-[#008751] hover:underline dark:text-emerald-400"
          >
            Open 34-LGA Borders Map →
          </button>
        )}
      </div>
    </div>
  );
};
