import React from 'react';
import { Sparkles } from 'lucide-react';

interface FlowLane {
  id: string;
  label: string;
  amount: string;
  color: string;
  path: string;
  dur: string;
  delay: string;
}

const INFLOW_LANES: FlowLane[] = [
  {
    id: 'in-state-faac',
    label: 'State FAAC',
    amount: '₦960.0B',
    color: '#008751',
    path: 'M 175 44 C 285 44, 305 148, 395 148',
    dur: '2.8s',
    delay: '0s',
  },
  {
    id: 'in-lga-faac',
    label: '34-LGA Net FAAC',
    amount: '₦555.7B',
    color: '#8b5cf6',
    path: 'M 175 114 C 280 114, 305 154, 395 154',
    dur: '3.1s',
    delay: '0.4s',
  },
  {
    id: 'in-grants',
    label: 'Grants & CDF',
    amount: '₦435.9B',
    color: '#0ea5e9',
    path: 'M 175 184 C 280 184, 305 160, 395 160',
    dur: '3.4s',
    delay: '0.8s',
  },
  {
    id: 'in-igr',
    label: 'State IGR (BPR)',
    amount: '₦138.2B',
    color: '#14b8a6',
    path: 'M 175 254 C 285 254, 305 166, 395 166',
    dur: '3.7s',
    delay: '1.1s',
  },
];

const OUTFLOW_LANES: FlowLane[] = [
  {
    id: 'out-projects',
    label: 'State Capital Cash',
    amount: '₦913.3B',
    color: '#10b981',
    path: 'M 505 148 C 595 148, 615 44, 725 44',
    dur: '2.9s',
    delay: '0.2s',
  },
  {
    id: 'out-recurrent',
    label: 'Recurrent & Debt',
    amount: '₦410.5B',
    color: '#64748b',
    path: 'M 505 154 C 595 154, 615 114, 725 114',
    dur: '3.2s',
    delay: '0.6s',
  },
  {
    id: 'out-lgas',
    label: '34 LGAs (0/34 BPR)',
    amount: '₦555.7B',
    color: '#a855f7',
    path: 'M 505 160 C 595 160, 615 184, 725 184',
    dur: '3.0s',
    delay: '0.9s',
  },
  {
    id: 'out-balances',
    label: 'Cash Bal / Var (?)',
    amount: '₦210.3B',
    color: '#f59e0b',
    path: 'M 505 166 C 595 166, 615 254, 725 254',
    dur: '3.5s',
    delay: '1.3s',
  },
];

/**
 * Smooth GPU-composited Animated Money Flow River (SVG animateMotion + flowing dashes).
 * Shows Katsina's de-duplicated ₦2.09T post-inauguration public INFLOWS (H2 2023–Q3 2026) flowing into verified State Cash Expenditure (₦1.32T post-inaug; ₦1.25T FY24–Q3 26), unverified 34-LGA FAAC (₦555.7B), and cash balances/carryover variances (₦210.3B).
 */
export const AnimatedMoneyFlow: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  return (
    <div className="civic-card overflow-hidden rounded-2xl p-4 sm:p-5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[#008751] dark:text-emerald-400">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Live Audited Money Flow (Excl. Opening Balances)</span>
          </div>
          <h3 className="font-editorial text-base font-extrabold text-slate-950 sm:text-lg dark:text-white">
            How Katsina’s ₦2.09T De-Duplicated Inflows Map to ₦1.32T State Cash Spending (H2 2023–Q3 2026)
          </h3>
        </div>
        <span className="font-mono-num rounded-full bg-emerald-500/12 px-2.5 py-1 text-[10.5px] font-bold text-[#006b3f] dark:text-emerald-300">
          ₦1.79T Verified + ₦303.4B Partial Inflows → ₦1.25T FY24–Q3 26 Cash Exp
        </span>
      </div>

      <div className="w-full overflow-x-auto pb-1">
        <svg
          viewBox="0 0 900 300"
          className={`w-full min-w-[600px] ${compact ? 'max-h-[230px]' : 'max-h-[290px]'}`}
          role="img"
          aria-label="Animated diagram showing ₦2.09 Trillion in de-duplicated post-inauguration public inflows (State FAAC, 34-LGA Net FAAC, Grants & CDF, State IGR) mapping to State Capital Cash (₦913.3B), Recurrent & Debt (₦410.5B), unverified 34-LGA allocations (₦555.7B), and cash balances/carryover variances (₦210.3B)"
        >
          <defs>
            <filter id="nairaGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <linearGradient id="centerPoolGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#008751" />
              <stop offset="100%" stopColor="#065f46" />
            </linearGradient>
          </defs>

          {/* Animated Curved River Channels (Inflows + Outflows) */}
          {[...INFLOW_LANES, ...OUTFLOW_LANES].map((lane) => (
            <g key={lane.id}>
              {/* Soft base ribbon */}
              <path
                d={lane.path}
                fill="none"
                stroke={lane.color}
                strokeWidth="12"
                strokeOpacity="0.16"
                strokeLinecap="round"
              />
              {/* Animated flowing dashed current */}
              <path
                id={`path-${lane.id}`}
                d={lane.path}
                fill="none"
                stroke={lane.color}
                strokeWidth="3"
                strokeOpacity="0.72"
                strokeDasharray="10 14"
                strokeLinecap="round"
                className="animate-flow-dash"
              />
              {/* Glowing Naira pulse #1 */}
              <circle r="5.5" fill={lane.color} filter="url(#nairaGlow)">
                <animateMotion
                  dur={lane.dur}
                  begin={lane.delay}
                  repeatCount="indefinite"
                  path={lane.path}
                />
              </circle>
              {/* Glowing Naira pulse #2 (staggered halfway) */}
              <circle r="3.8" fill="#fde68a" opacity="0.95">
                <animateMotion
                  dur={lane.dur}
                  begin={`${parseFloat(lane.delay) + parseFloat(lane.dur) / 2}s`}
                  repeatCount="indefinite"
                  path={lane.path}
                />
              </circle>
            </g>
          ))}

          {/* Left Inflow Nodes */}
          {INFLOW_LANES.map((lane, i) => {
            const y = 22 + i * 70;
            return (
              <g key={`node-${lane.id}`}>
                <rect
                  x="10"
                  y={y}
                  width="165"
                  height="44"
                  rx="12"
                  fill="currentColor"
                  className="text-white dark:text-[#161922]"
                  stroke={lane.color}
                  strokeWidth="1.8"
                />
                <circle cx="26" cy={y + 22} r="5" fill={lane.color} />
                <text x="38" y={y + 18} fontSize="11.5" fontWeight="700" fill="currentColor" className="text-slate-800 dark:text-slate-100">
                  {lane.label}
                </text>
                <text x="38" y={y + 34} fontSize="12" fontWeight="800" fontFamily="IBM Plex Mono, monospace" fill={lane.color}>
                  {lane.amount}
                </text>
              </g>
            );
          })}

          {/* Center Katsina ₦2.09T De-Duplicated Inflows Hub */}
          <g>
            <circle cx="450" cy="156" r="58" fill="#10b981" opacity="0.14">
              <animate attributeName="r" values="56;64;56" dur="3.2s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.16;0.06;0.16" dur="3.2s" repeatCount="indefinite" />
            </circle>
            <rect
              x="394"
              y="104"
              width="112"
              height="104"
              rx="24"
              fill="url(#centerPoolGrad)"
              stroke="#fbbf24"
              strokeWidth="2.5"
            />
            <text x="450" y="138" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fde68a" letterSpacing="0.6">
              DE-DUP INFLOWS
            </text>
            <text x="450" y="166" textAnchor="middle" fontSize="22" fontWeight="900" fontFamily="IBM Plex Mono, monospace" fill="#ffffff">
              ₦2.09T
            </text>
            <text x="450" y="186" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#d1fae5">
              Not Total Spend!
            </text>
          </g>

          {/* Right Outflow Nodes */}
          {OUTFLOW_LANES.map((lane, i) => {
            const y = 22 + i * 70;
            return (
              <g key={`node-${lane.id}`}>
                <rect
                  x="725"
                  y={y}
                  width="165"
                  height="44"
                  rx="12"
                  fill="currentColor"
                  className="text-white dark:text-[#161922]"
                  stroke={lane.color}
                  strokeWidth="1.8"
                />
                <circle cx="741" cy={y + 22} r="5" fill={lane.color} />
                <text x="753" y={y + 18} fontSize="11.5" fontWeight="700" fill="currentColor" className="text-slate-800 dark:text-slate-100">
                  {lane.label}
                </text>
                <text x="753" y={y + 34} fontSize="12" fontWeight="800" fontFamily="IBM Plex Mono, monospace" fill={lane.color}>
                  {lane.amount}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
