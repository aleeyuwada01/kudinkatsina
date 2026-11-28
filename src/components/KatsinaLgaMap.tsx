import React, { useMemo, useState } from 'react';
import { LEDGER_DATA } from '../data/ledgerData';

type LgaItem = (typeof LEDGER_DATA.lgas)[number];
type MapColorMode = 'faac' | 'security' | 'zone' | 'projects';

interface KatsinaLgaMapProps {
  selectedLga: LgaItem | null;
  onSelectLga: (lga: LgaItem) => void;
  colorMode: MapColorMode;
}

const MIN_LNG = 6.88;
const MAX_LNG = 8.92;
const MIN_LAT = 11.02;
const MAX_LAT = 13.34;
const WIDTH = 760;
const HEIGHT = 700;

function project(lat: number, lng: number): [number, number] {
  const x = ((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * (WIDTH - 90) + 45;
  const y = ((MAX_LAT - lat) / (MAX_LAT - MIN_LAT)) * (HEIGHT - 80) + 40;
  return [x, y];
}

const KATSINA_OUTLINE_COORDS: [number, number][] = [
  [13.18, 7.12],
  [13.26, 7.62],
  [13.28, 8.22],
  [13.15, 8.58],
  [12.88, 8.86],
  [12.66, 8.66],
  [12.56, 8.15],
  [12.39, 8.05],
  [12.22, 7.82],
  [11.78, 7.78],
  [11.32, 7.66],
  [11.10, 7.22],
  [11.15, 7.01],
  [11.50, 6.97],
  [11.82, 6.96],
  [12.22, 7.20],
  [12.50, 7.18],
  [12.82, 7.10],
];

const RUGU_BELT_COORDS: [number, number][] = [
  [13.14, 7.14],
  [12.80, 7.12],
  [12.40, 7.22],
  [12.18, 7.23],
  [11.75, 6.98],
  [11.13, 7.04],
  [11.15, 7.26],
  [11.52, 7.25],
  [11.98, 7.50],
  [12.46, 7.53],
  [12.82, 7.39],
  [13.12, 7.36],
];

export const KatsinaLgaMap: React.FC<KatsinaLgaMapProps> = ({
  selectedLga,
  onSelectLga,
  colorMode,
}) => {
  const [hovered, setHovered] = useState<LgaItem | null>(null);

  const outlinePath = useMemo(() => {
    const pts = KATSINA_OUTLINE_COORDS.map(([lat, lng]) => project(lat, lng));
    return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ') + ' Z';
  }, []);

  const ruguPath = useMemo(() => {
    const pts = RUGU_BELT_COORDS.map(([lat, lng]) => project(lat, lng));
    return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ') + ' Z';
  }, []);

  const getNodeColor = (lga: LgaItem) => {
    if (colorMode === 'faac') {
      if (lga.cum_38m_net_bn >= 18.0) return '#10b981';
      if (lga.cum_38m_net_bn >= 16.0) return '#06b6d4';
      if (lga.cum_38m_net_bn >= 15.0) return '#38bdf8';
      return '#818cf8';
    }
    if (colorMode === 'security') {
      if (lga.security_tier === 'Frontline') return '#f43f5e';
      if (lga.security_tier === 'Adjacent / Vulnerable') return '#f59e0b';
      return '#10b981';
    }
    if (colorMode === 'zone') {
      if (lga.zone.includes('Daura')) return '#38bdf8';
      if (lga.zone.includes('Central')) return '#a78bfa';
      return '#34d399';
    }
    const n = lga.key_projects.length;
    if (n >= 4) return '#10b981';
    if (n === 3) return '#38bdf8';
    return '#94a3b8';
  };

  const getRadius = (lga: LgaItem) => {
    if (colorMode === 'faac') {
      return Math.max(6.5, Math.min(13.5, (lga.cum_38m_net_bn - 13) * 1.1 + 6.5));
    }
    return lga.name === 'Katsina' || lga.name === 'Daura' || lga.name === 'Funtua' ? 10 : 7.5;
  };

  const active = hovered ?? selectedLga;

  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-slate-800/90 bg-slate-950/90">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-auto w-full max-h-[520px] select-none"
        role="img"
        aria-label="Interactive geospatial map of all 34 Local Government Areas in Katsina State"
      >
        <defs>
          <radialGradient id="stateGlow" cx="50%" cy="45%" r="60%">
            <stop offset="0%" stopColor="#1e293b" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#0b1222" stopOpacity="0.6" />
          </radialGradient>
          <pattern id="frontlineHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="8" stroke="#f43f5e" strokeOpacity="0.22" strokeWidth="2" />
          </pattern>
        </defs>

        {[7.2, 7.6, 8.0, 8.4, 8.8].map((lng) => {
          const [x] = project(12, lng);
          return (
            <g key={`lng-${lng}`}>
              <line x1={x} y1={25} x2={x} y2={HEIGHT - 25} stroke="#1e293b" strokeDasharray="3 5" strokeWidth="1" />
              <text x={x + 4} y={HEIGHT - 10} fill="#475569" fontSize="10" className="font-mono-num">
                {lng.toFixed(1)}°E
              </text>
            </g>
          );
        })}
        {[11.5, 12.0, 12.5, 13.0].map((lat) => {
          const [, y] = project(lat, 7.5);
          return (
            <g key={`lat-${lat}`}>
              <line x1={25} y1={y} x2={WIDTH - 25} y2={y} stroke="#1e293b" strokeDasharray="3 5" strokeWidth="1" />
              <text x={8} y={y - 4} fill="#475569" fontSize="10" className="font-mono-num">
                {lat.toFixed(1)}°N
              </text>
            </g>
          );
        })}

        <text x={370} y={24} fill="#64748b" fontSize="11" fontWeight="600" letterSpacing="2" textAnchor="middle">
          NIGER REPUBLIC (NORTHERN BORDER)
        </text>
        <text x={42} y={370} fill="#64748b" fontSize="10" fontWeight="600" letterSpacing="1.6" transform="rotate(-90 42 370)" textAnchor="middle">
          ZAMFARA STATE / RUGU FOREST
        </text>
        <text x={695} y={365} fill="#64748b" fontSize="10" fontWeight="600" letterSpacing="1.6" transform="rotate(90 695 365)" textAnchor="middle">
          KANO & JIGAWA STATES
        </text>
        <text x={245} y={685} fill="#64748b" fontSize="10" fontWeight="600" letterSpacing="1.6" textAnchor="middle">
          KADUNA STATE
        </text>

        <path d={outlinePath} fill="url(#stateGlow)" stroke="#475569" strokeWidth="2" strokeLinejoin="round" />
        <path
          d={ruguPath}
          fill="url(#frontlineHatch)"
          stroke="#f43f5e"
          strokeOpacity="0.48"
          strokeDasharray="6 4"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />

        <text x={555} y={142} fill="#38bdf8" fillOpacity="0.32" fontSize="13" fontWeight="700" letterSpacing="1.5" textAnchor="middle">
          DAURA ZONE (12 LGAs)
        </text>
        <text x={320} y={210} fill="#a78bfa" fillOpacity="0.32" fontSize="13" fontWeight="700" letterSpacing="1.5" textAnchor="middle">
          KATSINA CENTRAL (11 LGAs)
        </text>
        <text x={275} y={565} fill="#34d399" fillOpacity="0.32" fontSize="13" fontWeight="700" letterSpacing="1.5" textAnchor="middle">
          FUNTUA ZONE (11 LGAs)
        </text>

        {LEDGER_DATA.lgas.map((lga) => {
          const [cx, cy] = project(lga.lat, lga.lng);
          const isSelected = selectedLga?.name === lga.name;
          const isHovered = hovered?.name === lga.name;
          const color = getNodeColor(lga);
          const radius = getRadius(lga);

          return (
            <g
              key={lga.name}
              className="cursor-pointer"
              onMouseEnter={() => setHovered(lga)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => onSelectLga(lga)}
            >
              {lga.security_tier === 'Frontline' && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={radius + 6}
                  fill="none"
                  stroke="#f43f5e"
                  strokeWidth="1.4"
                  className="animate-pulse-ring"
                />
              )}
              {(isSelected || isHovered) && (
                <circle cx={cx} cy={cy} r={radius + 9} fill={color} fillOpacity={0.28} />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={isSelected ? radius + 2 : radius}
                fill={color}
                stroke={isSelected || isHovered ? '#ffffff' : '#0f172a'}
                strokeWidth={isSelected || isHovered ? 2.4 : 1.5}
              />
              <text
                x={cx}
                y={cy - radius - 5}
                fill={isSelected || isHovered ? '#ffffff' : '#cbd5e1'}
                fontSize={isSelected || isHovered ? '11.5' : '9.5'}
                fontWeight={isSelected || isHovered || lga.name === 'Katsina' ? '700' : '500'}
                textAnchor="middle"
                style={{ textShadow: '0 1px 4px rgba(2,6,23,0.98)' }}
              >
                {lga.name}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Live Hover / Selected Floating Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 bg-slate-900/80 px-4 py-2.5 text-xs text-slate-300">
        {colorMode === 'faac' && (
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> ≥₦18B (38m)</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-cyan-500" /> ₦16–18B</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-sky-400" /> ₦15–16B</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-indigo-400" /> &lt;₦15B</span>
          </div>
        )}
        {colorMode === 'security' && (
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Primary Frontline (8 — pulsing)</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Adjacent / Vulnerable (9)</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Non-Frontline (17)</span>
          </div>
        )}
        {colorMode === 'zone' && (
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-sky-400" /> Daura (12)</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-violet-400" /> Katsina Central (11)</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Funtua (11)</span>
          </div>
        )}
        {colorMode === 'projects' && (
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> 4+ Named Programs</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-sky-400" /> 3 Programs</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-slate-400" /> 2 Baseline Programs</span>
          </div>
        )}
        <span className="font-mono-num text-[11px] text-sky-300">
          {active ? `${active.name}: ₦${active.cum_38m_net_bn.toFixed(2)}B (38m) · ~₦${active.avg_monthly_25_26_m}M/mo` : 'Click any LGA'}
        </span>
      </div>
    </div>
  );
};
