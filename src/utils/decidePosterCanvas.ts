import { type DailyDecideCard, INEC_2027_ELECTIONS, resolveLiveDecideStamp } from '../data/dailyDecideCards';
import { SITE_DISPLAY_URL } from '../data/shareCardsData';

export type DecidePosterTheme = 'carbon' | 'naija' | 'paper';

interface DecidePalette {
  bg: string;
  cardBg: string;
  cardBorder: string;
  ink: string;
  muted: string;
  countdownBg: string;
  countdownBorder: string;
  countdownAccent: string;
  goodBg: string;
  goodBorder: string;
  goodLabel: string;
  goodText: string;
  badBg: string;
  badBorder: string;
  badLabel: string;
  badText: string;
  footerBg: string;
  footerInk: string;
}

const PALETTES: Record<DecidePosterTheme, DecidePalette> = {
  carbon: {
    bg: '#090a0d',
    cardBg: '#12151c',
    cardBorder: 'rgba(255, 255, 255, 0.12)',
    ink: '#f8fafc',
    muted: '#94a3b8',
    countdownBg: '#008751',
    countdownBorder: '#34d399',
    countdownAccent: '#ffffff',
    goodBg: 'rgba(0, 135, 81, 0.16)',
    goodBorder: 'rgba(52, 211, 153, 0.42)',
    goodLabel: '#34d399',
    goodText: '#ecfdf5',
    badBg: 'rgba(245, 158, 11, 0.12)',
    badBorder: 'rgba(251, 191, 36, 0.40)',
    badLabel: '#fbbf24',
    badText: '#fef3c7',
    footerBg: '#06070a',
    footerInk: '#f8fafc',
  },
  naija: {
    bg: '#004d2e',
    cardBg: '#003a22',
    cardBorder: 'rgba(255, 255, 255, 0.22)',
    ink: '#ffffff',
    muted: '#bae6d4',
    countdownBg: '#ffffff',
    countdownBorder: '#ffffff',
    countdownAccent: '#005c37',
    goodBg: 'rgba(16, 185, 129, 0.20)',
    goodBorder: 'rgba(167, 243, 208, 0.45)',
    goodLabel: '#a7f3d0',
    goodText: '#ffffff',
    badBg: 'rgba(245, 158, 11, 0.18)',
    badBorder: 'rgba(253, 224, 71, 0.45)',
    badLabel: '#fde68a',
    badText: '#fffbeb',
    footerBg: '#002817',
    footerInk: '#ffffff',
  },
  paper: {
    bg: '#f4f6f8',
    cardBg: '#ffffff',
    cardBorder: '#dce2ea',
    ink: '#0f172a',
    muted: '#475569',
    countdownBg: '#0f172a',
    countdownBorder: '#0f172a',
    countdownAccent: '#ffffff',
    goodBg: '#ecfdf5',
    goodBorder: '#6ee7b7',
    goodLabel: '#006b3f',
    goodText: '#064e3b',
    badBg: '#fffbeb',
    badBorder: '#fcd34d',
    badLabel: '#b45309',
    badText: '#78350f',
    footerBg: '#005c37',
    footerInk: '#ffffff',
  },
};

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function wrapText(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines = 6): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
      if (lines.length >= maxLines - 1) break;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

/**
 * Draws a crisp custom Katsina State Heritage Emblem (heraldic green shield +
 * historic Gobarau Minaret tower silhouette + rising sun + gold border).
 */
export function drawKatsinaEmblem(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
  ctx.save();
  // Outer golden seal circle
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#005c37';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#fbbf24';
  ctx.stroke();

  // Inner heraldic shield
  const sw = radius * 1.1;
  const sh = radius * 1.25;
  ctx.beginPath();
  ctx.moveTo(cx - sw / 2, cy - sh * 0.44);
  ctx.lineTo(cx + sw / 2, cy - sh * 0.44);
  ctx.lineTo(cx + sw / 2, cy + sh * 0.05);
  ctx.quadraticCurveTo(cx + sw / 2, cy + sh * 0.48, cx, cy + sh * 0.56);
  ctx.quadraticCurveTo(cx - sw / 2, cy + sh * 0.48, cx - sw / 2, cy + sh * 0.05);
  ctx.closePath();
  ctx.fillStyle = '#008751';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  // Iconic Gobarau Minaret tapered silhouette in warm gold/white
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.moveTo(cx - 10, cy + 16);
  ctx.lineTo(cx - 6, cy - 16);
  ctx.lineTo(cx + 6, cy - 16);
  ctx.lineTo(cx + 10, cy + 16);
  ctx.closePath();
  ctx.fill();

  // Stepped turret crown
  ctx.fillRect(cx - 7, cy - 21, 14, 5);
  ctx.fillRect(cx - 3, cy - 25, 6, 4);

  // Minaret horizontal timber bands
  ctx.fillStyle = '#005c37';
  ctx.fillRect(cx - 8, cy - 7, 16, 2.5);
  ctx.fillRect(cx - 9, cy + 2, 18, 2.5);
  ctx.restore();
}

/**
 * Draws a crisp official Nigerian Flag (Green · White · Green) framed badge.
 */
export function drawNigerianFlag(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.save();
  roundRect(ctx, x, y, w, h, 10);
  ctx.clip();
  ctx.fillStyle = '#008751';
  ctx.fillRect(x, y, w / 3 + 1, h);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + w / 3, y, w / 3 + 1, h);
  ctx.fillStyle = '#008751';
  ctx.fillRect(x + (2 * w) / 3, y, w / 3 + 1, h);
  ctx.restore();

  ctx.save();
  roundRect(ctx, x, y, w, h, 10);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// AFRICAN UNITY ARTWORK — diverse people standing arm-in-arm in Ankara / Kente colours
// ---------------------------------------------------------------------------
const UNITY_SKIN_TONES = ['#4a2c1d', '#6b4129', '#8a5a35', '#a8703f', '#c58d57', '#e0b080'];
const UNITY_OUTFITS = ['#008751', '#fbbf24', '#e11d48', '#2563eb', '#f97316', '#14b8a6', '#c026d3', '#16a34a', '#eab308'];
const UNITY_ACCENTS = ['#fef3c7', '#111827', '#fde68a', '#fbbf24', '#ffffff', '#fecdd3', '#bfdbfe', '#fff7ed', '#064e3b'];

type UnityHeadgear = 'gele' | 'cap' | 'kufi' | 'afro' | 'turban' | 'bare';

const UNITY_CROWD: Array<{ h: number; skin: number; outfit: number; accent: number; gear: UnityHeadgear }> = [
  { h: 172, skin: 1, outfit: 2, accent: 0, gear: 'gele' },
  { h: 188, skin: 4, outfit: 0, accent: 4, gear: 'cap' },
  { h: 166, skin: 0, outfit: 1, accent: 1, gear: 'afro' },
  { h: 182, skin: 3, outfit: 3, accent: 2, gear: 'kufi' },
  { h: 196, skin: 2, outfit: 5, accent: 3, gear: 'gele' },
  { h: 180, skin: 5, outfit: 6, accent: 4, gear: 'turban' },
  { h: 168, skin: 1, outfit: 7, accent: 0, gear: 'cap' },
  { h: 186, skin: 4, outfit: 4, accent: 2, gear: 'bare' },
  { h: 170, skin: 0, outfit: 8, accent: 5, gear: 'gele' },
];

export const UNITY_PATTERN_COLOR: Record<DecidePosterTheme, string> = {
  carbon: 'rgba(251, 191, 36, 0.075)',
  naija: 'rgba(255, 255, 255, 0.08)',
  paper: 'rgba(0, 135, 81, 0.08)',
};

export const UNITY_CROWD_ALPHA: Record<DecidePosterTheme, number> = {
  carbon: 0.58,
  naija: 0.62,
  paper: 0.66,
};

function unityGeometry(h: number, baseY: number) {
  const headR = h * 0.115;
  const headCy = baseY - h + headR + 6;
  const shoulderY = headCy + headR + h * 0.075;
  return { headR, headCy, shoulderY, torsoW: h * 0.34 };
}

function drawUnityPerson(ctx: CanvasRenderingContext2D, cx: number, baseY: number, spec: (typeof UNITY_CROWD)[number]) {
  const h = spec.h;
  const skin = UNITY_SKIN_TONES[spec.skin];
  const outfit = UNITY_OUTFITS[spec.outfit];
  const accent = UNITY_ACCENTS[spec.accent];
  const { headR, headCy, shoulderY, torsoW } = unityGeometry(h, baseY);

  ctx.save();

  if (spec.gear === 'afro') {
    ctx.fillStyle = '#1c1210';
    ctx.beginPath();
    ctx.arc(cx, headCy - headR * 0.12, headR * 1.38, 0, Math.PI * 2);
    ctx.fill();
  }

  // Neck
  ctx.fillStyle = skin;
  ctx.fillRect(cx - headR * 0.34, headCy + headR * 0.7, headR * 0.68, shoulderY - headCy - headR * 0.5);

  // Flowing garment
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(cx - torsoW * 0.5, shoulderY + 4);
    ctx.quadraticCurveTo(cx - torsoW * 0.5, shoulderY - 4, cx - torsoW * 0.2, shoulderY - 5);
    ctx.lineTo(cx + torsoW * 0.2, shoulderY - 5);
    ctx.quadraticCurveTo(cx + torsoW * 0.5, shoulderY - 4, cx + torsoW * 0.5, shoulderY + 4);
    ctx.lineTo(cx + torsoW * 0.66, baseY);
    ctx.lineTo(cx - torsoW * 0.66, baseY);
    ctx.closePath();
  };
  ctx.fillStyle = outfit;
  bodyPath();
  ctx.fill();

  // Ankara print: accent stripes + dots, clipped to the garment
  ctx.save();
  bodyPath();
  ctx.clip();
  ctx.fillStyle = accent;
  for (let k = 0; k < 4; k++) {
    ctx.fillRect(cx - torsoW, shoulderY + h * 0.17 + k * h * 0.14, torsoW * 2, h * 0.032);
  }
  for (let k = 0; k < 3; k++) {
    for (let d = -1; d <= 1; d++) {
      ctx.beginPath();
      ctx.arc(cx + d * torsoW * 0.26, shoulderY + h * 0.245 + k * h * 0.14, h * 0.012, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Head
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(cx, headCy, headR, 0, Math.PI * 2);
  ctx.fill();

  // Headgear
  switch (spec.gear) {
    case 'gele': {
      ctx.fillStyle = UNITY_OUTFITS[(spec.outfit + 3) % UNITY_OUTFITS.length];
      ctx.beginPath();
      ctx.ellipse(cx + headR * 0.1, headCy - headR * 0.82, headR * 1.45, headR * 0.82, -0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + headR * 1.0, headCy - headR * 1.15, headR * 0.6, headR * 0.48, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.ellipse(cx - headR * 0.1, headCy - headR * 0.82, headR * 0.3, headR * 0.76, -0.12, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'cap': {
      // Hausa fula cap
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(cx - headR * 1.02, headCy - headR * 0.28);
      ctx.lineTo(cx - headR * 0.7, headCy - headR * 1.45);
      ctx.lineTo(cx + headR * 0.7, headCy - headR * 1.45);
      ctx.lineTo(cx + headR * 1.02, headCy - headR * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#008751';
      ctx.fillRect(cx - headR * 1.0, headCy - headR * 0.54, headR * 2.0, headR * 0.24);
      break;
    }
    case 'kufi': {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.ellipse(cx, headCy - headR * 0.3, headR * 1.02, headR * 0.82, 0, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = outfit;
      ctx.fillRect(cx - headR * 1.0, headCy - headR * 0.5, headR * 2.0, headR * 0.16);
      break;
    }
    case 'turban': {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.ellipse(cx, headCy - headR * 0.62, headR * 1.22, headR * 0.78, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = UNITY_OUTFITS[(spec.outfit + 5) % UNITY_OUTFITS.length];
      ctx.beginPath();
      ctx.ellipse(cx + headR * 0.1, headCy - headR * 0.78, headR * 0.95, headR * 0.52, -0.25, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'bare': {
      ctx.fillStyle = '#1c1210';
      ctx.beginPath();
      ctx.arc(cx, headCy - headR * 0.06, headR * 1.04, Math.PI * 1.04, Math.PI * 1.96);
      ctx.closePath();
      ctx.fill();
      break;
    }
    default:
      break;
  }

  ctx.restore();
}

/**
 * Nine Africans of every shade, headwrap and cap standing shoulder-to-shoulder with linked
 * arms and the two outer people waving — a universal symbol of unity.
 */
export function drawUnityCrowd(ctx: CanvasRenderingContext2D, x: number, baseY: number, width: number) {
  const n = UNITY_CROWD.length;
  const step = width / (n - 1);
  const pts = UNITY_CROWD.map((spec, i) => {
    const g = unityGeometry(spec.h, baseY);
    return { cx: x + i * step, shoulderY: g.shoulderY, torsoW: g.torsoW, h: spec.h, skin: UNITY_SKIN_TONES[spec.skin] };
  });

  UNITY_CROWD.forEach((spec, i) => drawUnityPerson(ctx, pts[i].cx, baseY, spec));

  ctx.save();
  ctx.lineCap = 'round';

  // Linked arms between every neighbour
  for (let i = 0; i < n - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const ax = a.cx + a.torsoW * 0.46;
    const ay = a.shoulderY + a.h * 0.07;
    const bx = b.cx - b.torsoW * 0.46;
    const by = b.shoulderY + b.h * 0.07;
    const ctrlY = Math.max(ay, by) + 28;
    const grad = ctx.createLinearGradient(ax, 0, bx, 0);
    grad.addColorStop(0, a.skin);
    grad.addColorStop(1, b.skin);
    ctx.strokeStyle = grad;
    ctx.lineWidth = Math.max(9, ((a.h + b.h) / 2) * 0.06);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo((ax + bx) / 2, ctrlY, bx, by);
    ctx.stroke();

    // Clasped hands at the curve midpoint
    const mx = (ax + bx) / 2;
    const my = 0.25 * ay + 0.5 * ctrlY + 0.25 * by;
    ctx.fillStyle = a.skin;
    ctx.beginPath();
    ctx.arc(mx - 4, my, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = b.skin;
    ctx.beginPath();
    ctx.arc(mx + 4, my, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer people wave, arms raised
  const waving: Array<{ idx: number; dir: -1 | 1 }> = [
    { idx: 0, dir: -1 },
    { idx: n - 1, dir: 1 },
  ];
  for (const { idx, dir } of waving) {
    const o = pts[idx];
    const sx = o.cx + dir * o.torsoW * 0.46;
    const sy = o.shoulderY + o.h * 0.07;
    const ex = sx + dir * 24;
    const ey = o.shoulderY - o.h * 0.26;
    ctx.strokeStyle = o.skin;
    ctx.lineWidth = Math.max(9, o.h * 0.06);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + dir * 32, sy - o.h * 0.05, ex, ey);
    ctx.stroke();
    ctx.fillStyle = o.skin;
    ctx.beginPath();
    ctx.arc(ex, ey, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Repeating Ankara-style concentric-circle print, drawn at low opacity as a card texture. */
export function drawAnkaraPattern(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  for (let row = 0, gy = y + 30; gy < y + h + 60; gy += 84, row++) {
    for (let gx = x + (row % 2) * 66 + 20; gx < x + w + 60; gx += 132) {
      ctx.beginPath();
      ctx.arc(gx, gy, 30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(gx, gy, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(gx, gy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Woven Kente-inspired strip (gold · red · green · black · orange · blue diamonds). */
export function drawKenteStrip(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const cols = ['#fbbf24', '#e11d48', '#008751', '#111827', '#f97316', '#2563eb'];
  ctx.save();
  for (let i = 0; i * h < w; i++) {
    const cx0 = x + i * h;
    ctx.fillStyle = cols[i % cols.length];
    ctx.fillRect(cx0, y, h, h);
    ctx.fillStyle = cols[(i + 2) % cols.length];
    ctx.beginPath();
    ctx.moveTo(cx0 + h / 2, y + 2);
    ctx.lineTo(cx0 + h - 2, y + h / 2);
    ctx.lineTo(cx0 + h / 2, y + h - 2);
    ctx.lineTo(cx0 + 2, y + h / 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Renders a 1080×1350 HD PNG Poster for any Daily Election Decide Card
 * featuring the Katsina State Heritage Emblem, Nigerian Flag, Official INEC Countdown,
 * DECIDE callout, verified OSINT comparison, and www.kudinkatsina.vercel.app.
 */
export async function renderDecidePosterToBlob(
  card: DailyDecideCard,
  options: { theme: DecidePosterTheme; lang: 'en' | 'ha'; nowMs?: number }
): Promise<Blob> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore
    }
  }

  const nowMs = options.nowMs ?? Date.now();
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const p = PALETTES[options.theme];
  const isHa = options.lang === 'ha';
  const schedule = INEC_2027_ELECTIONS[card.electionTrack];
  // Re-computed from the live election timer at the exact moment of preview/download/share
  const live = resolveLiveDecideStamp(card, nowMs);
  const fontMain = '"Instrument Sans", "Plus Jakarta Sans", system-ui, sans-serif';
  const fontMono = '"IBM Plex Mono", ui-monospace, monospace';

  // Background
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, W, H);

  // Top Nigerian Flag Accent Bar
  ctx.fillStyle = '#008751';
  ctx.fillRect(0, 0, W / 3, 14);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(W / 3, 0, W / 3, 14);
  ctx.fillStyle = '#008751';
  ctx.fillRect((2 * W) / 3, 0, W / 3, 14);
  drawKenteStrip(ctx, 0, 14, W, 14);

  const pad = 68;

  // Header: Katsina State Heritage Emblem (Left) + Official Nigerian Flag (Right)
  drawKatsinaEmblem(ctx, pad + 38, 92, 38);
  ctx.fillStyle = p.ink;
  ctx.font = `700 28px ${fontMain}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('KATSINA STATE · DECIDE 2027', pad + 92, 78);
  ctx.fillStyle = p.muted;
  ctx.font = `600 18px ${fontMono}`;
  const headerSub = `${schedule.sourceLabel.toUpperCase()} · ${live.cardPositionLabel} · ${(isHa ? live.postDateLabelHa : live.postDateLabelEn).toUpperCase()}`;
  ctx.fillText(headerSub, pad + 92, 110);

  // Official Nigerian Flag top-right
  drawNigerianFlag(ctx, W - pad - 102, 62, 102, 62);

  // Giant Countdown DECIDE Banner
  const banY = 146;
  const banH = 172;
  roundRect(ctx, pad, banY, W - pad * 2, banH, 26);
  ctx.fillStyle = p.countdownBg;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = p.countdownBorder;
  ctx.stroke();

  // Giant Days Left Numeral on left of banner (matches live election timer)
  ctx.fillStyle = p.countdownAccent;
  ctx.font = `700 84px ${fontMono}`;
  const dayStr = live.isElectionDay ? '0' : String(live.dayNumber);
  ctx.fillText(dayStr, pad + 38, banY + 82);
  const numW = ctx.measureText(dayStr).width;

  const txtX = pad + 62 + numW;
  const maxTxtW = W - pad - 28 - txtX;
  ctx.font = `700 32px ${fontMain}`;
  const bannerHeadline = live.isElectionDay
    ? isHa
      ? 'RANAR ZAƁE YAU — YI SHAWARA'
      : 'ELECTION DAY TODAY — DECIDE'
    : isHa
      ? `KWANA ${live.dayNumber} ZUWA ZAƁE — YI SHAWARA`
      : `${live.dayNumber === 1 ? 'DAY' : 'DAYS'} TO ELECTION — DECIDE`;
  ctx.fillText(bannerHeadline, txtX, banY + 50, maxTxtW);

  ctx.font = `600 20px ${fontMain}`;
  ctx.globalAlpha = 0.92;
  ctx.fillText(
    isHa ? `${schedule.labelHa} · ${schedule.displayDateHa}` : `${schedule.labelEn} · ${schedule.displayDateEn}`,
    txtX,
    banY + 94,
    maxTxtW
  );

  // Live election timer readout + exact download timestamp on EVERY Daily Decide poster
  ctx.font = `700 17px ${fontMono}`;
  const timerLine = isHa
    ? `AGOGON ZAƁE: ${live.timerReadout} · ${live.generatedAtLabel.toUpperCase()}`
    : `LIVE TIMER: ${live.timerReadout} · ${live.generatedAtLabel.toUpperCase()}`;
  ctx.fillText(timerLine, txtX, banY + 136, maxTxtW);
  ctx.globalAlpha = 1;

  // Main Content Card
  const cardY = 334;
  const cardH = 842;
  roundRect(ctx, pad, cardY, W - pad * 2, cardH, 30);
  ctx.fillStyle = p.cardBg;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = p.cardBorder;
  ctx.stroke();

  // AFRICAN UNITY BACKDROP: Ankara print + warm glow + people standing arm-in-arm (behind all text)
  ctx.save();
  roundRect(ctx, pad, cardY, W - pad * 2, cardH, 30);
  ctx.clip();
  drawAnkaraPattern(ctx, pad, cardY, W - pad * 2, cardH, UNITY_PATTERN_COLOR[options.theme]);
  const glow = ctx.createRadialGradient(W / 2, cardY + cardH, 40, W / 2, cardY + cardH, 520);
  glow.addColorStop(0, 'rgba(251, 191, 36, 0.20)');
  glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(pad, cardY, W - pad * 2, cardH);
  ctx.globalAlpha = UNITY_CROWD_ALPHA[options.theme];
  drawUnityCrowd(ctx, pad + 80, cardY + cardH - 14, W - pad * 2 - 160);
  ctx.globalAlpha = 1;
  ctx.restore();

  const ix = pad + 48;
  const iw = W - pad * 2 - 96;
  let cy = cardY + 52;

  // Sector & Stat Row
  ctx.fillStyle = '#008751';
  ctx.font = `700 20px ${fontMono}`;
  ctx.fillText(`SECTOR: ${card.baseCard.sector.toUpperCase()}`, ix, cy);
  cy += 42;

  ctx.fillStyle = options.theme === 'paper' ? '#006b3f' : '#34d399';
  ctx.font = `700 36px ${fontMain}`;
  const statLines = wrapText(ctx, card.baseCard.statHighlight, iw, 2);
  for (const l of statLines) {
    ctx.fillText(l, ix, cy);
    cy += 44;
  }
  cy += 18;

  // Quote Body
  ctx.fillStyle = p.ink;
  ctx.font = `700 31px ${fontMain}`;
  const quoteLines = wrapText(ctx, `“${isHa ? card.baseCard.quoteHa : card.baseCard.quote}”`, iw, 5);
  for (const l of quoteLines) {
    ctx.fillText(l, ix, cy);
    cy += 42;
  }
  cy += 24;

  // Dual Transformation Boxes
  ctx.font = `600 23px ${fontMain}`;
  const goodLines = wrapText(ctx, isHa ? card.baseCard.ifSpentTrulyHa : card.baseCard.ifSpentTruly, iw - 44, 4);
  const badLines = wrapText(ctx, isHa ? card.baseCard.insteadWeGotHa : card.baseCard.insteadWeGot, iw - 44, 4);

  const gH = 54 + goodLines.length * 31 + 18;
  roundRect(ctx, ix, cy, iw, gH, 20);
  ctx.fillStyle = p.goodBg;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = p.goodBorder;
  ctx.stroke();
  ctx.fillStyle = p.goodLabel;
  ctx.font = `700 17px ${fontMono}`;
  ctx.fillText(isHa ? 'DA AN KASHE DA GASKIYA:' : 'IF SPENT RESPONSIBLY & TRANSPARENTLY:', ix + 22, cy + 28);
  ctx.fillStyle = p.goodText;
  ctx.font = `600 23px ${fontMain}`;
  goodLines.forEach((l, i) => ctx.fillText(l, ix + 22, cy + 62 + i * 31));
  cy += gH + 18;

  const bH = 54 + badLines.length * 31 + 18;
  roundRect(ctx, ix, cy, iw, bH, 20);
  ctx.fillStyle = p.badBg;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = p.badBorder;
  ctx.stroke();
  ctx.fillStyle = p.badLabel;
  ctx.font = `700 17px ${fontMono}`;
  ctx.fillText(isHa ? 'ABIN DA MUKE GANI A YAU:' : 'WHAT CITIZENS SEE TODAY:', ix + 22, cy + 28);
  ctx.fillStyle = p.badText;
  ctx.font = `600 23px ${fontMain}`;
  badLines.forEach((l, i) => ctx.fillText(l, ix + 22, cy + 62 + i * 31));

  // Sources line at bottom of inner card (on a solid pill so it stays crisp over the unity artwork)
  const srcText = `SOURCES: ${card.baseCard.sourceIds.slice(0, 4).join(' · ')}  |  INEC 2027 TIMETABLE`;
  ctx.font = `600 18px ${fontMono}`;
  const srcW = ctx.measureText(srcText).width;
  roundRect(ctx, ix - 14, cardY + cardH - 56, srcW + 28, 34, 17);
  ctx.fillStyle = p.cardBg;
  ctx.globalAlpha = 0.92;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = p.muted;
  ctx.fillText(srcText, ix, cardY + cardH - 38);

  // Footer Bar with www.kudinkatsina.vercel.app, DECIDE stamp & Prophetic Hadith Strip
  const fY = H - 148;
  ctx.fillStyle = p.footerBg;
  ctx.fillRect(0, fY, W, 148);
  drawKenteStrip(ctx, 0, fY - 14, W, 14);

  ctx.fillStyle = p.footerInk;
  ctx.font = `700 30px ${fontMain}`;
  ctx.fillText(SITE_DISPLAY_URL, pad, fY + 32);
  ctx.font = `500 16px ${fontMain}`;
  ctx.globalAlpha = 0.82;
  ctx.fillText(
    isHa ? 'Haɗin kai ƙarfinmu ne · Katsina ɗaya · Najeriya ɗaya · Afirka ɗaya' : 'United we decide · One Katsina · One Nigeria · One Africa',
    pad,
    fY + 60
  );
  ctx.globalAlpha = 1;

  roundRect(ctx, W - pad - 210, fY + 18, 210, 46, 14);
  ctx.fillStyle = '#008751';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 20px ${fontMono}`;
  ctx.fillText(isHa ? 'YI SHAWARA ↗' : 'DECIDE 2027 ↗', W - pad - 186, fY + 42);

  // Subtle gold hairline + Prophet Muhammad (ﷺ) Hadith in smaller refined text at the bottom
  ctx.fillStyle = 'rgba(251, 191, 36, 0.32)';
  ctx.fillRect(pad, fY + 78, W - pad * 2, 1);

  const hadithText = isHa
    ? '“Duk wanda ya ga abin ƙi a cikinku, to ya canza shi da hannunsa; idan bai iya ba, da harshensa; idan bai iya ba, da zuciyarsa — kuma wannan shi ne mafi raunin imani.” — Annabi Muhammad (ﷺ), Sahih Muslim 49'
    : '“Whoever among you sees an evil, let him change it with his hand; and if he is not able to do so, then with his tongue; and if he is not able to do so, then with his heart — and that is the weakest of faith.” — Prophet Muhammad (ﷺ), Sahih Muslim 49';
  ctx.fillStyle = '#fde68a';
  ctx.font = `italic 500 14.5px ${fontMain}`;
  const hadithLines = wrapText(ctx, hadithText, W - pad * 2, 2);
  hadithLines.forEach((line, idx) => {
    ctx.fillText(line, pad, fY + 100 + idx * 22);
  });

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG export failed'))), 'image/png');
  });
}

export async function downloadDecidePosterPng(
  card: DailyDecideCard,
  options: { theme: DecidePosterTheme; lang: 'en' | 'ha' }
): Promise<void> {
  const nowMs = Date.now();
  const live = resolveLiveDecideStamp(card, nowMs);
  const blob = await renderDecidePosterToBlob(card, { ...options, nowMs });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kudinkatsina_decide_${card.electionTrack.slice(0, 3)}_d${String(live.dayNumber).padStart(3, '0')}_c${String(card.cardNumber).padStart(2, '0')}_${options.lang}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

