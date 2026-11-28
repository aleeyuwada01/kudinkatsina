import { type DailyDecideCard, INEC_2027_ELECTIONS } from '../data/dailyDecideCards';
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

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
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

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines = 6): string[] {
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
function drawKatsinaEmblem(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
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
function drawNigerianFlag(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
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

/**
 * Renders a 1080×1350 HD PNG Poster for any Daily Election Decide Card
 * featuring the Katsina State Heritage Emblem, Nigerian Flag, Official INEC Countdown,
 * DECIDE callout, verified OSINT comparison, and www.kudinkasina.com.ng.
 */
export async function renderDecidePosterToBlob(
  card: DailyDecideCard,
  options: { theme: DecidePosterTheme; lang: 'en' | 'ha' }
): Promise<Blob> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore
    }
  }

  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const p = PALETTES[options.theme];
  const isHa = options.lang === 'ha';
  const schedule = INEC_2027_ELECTIONS[card.electionTrack];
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

  const pad = 68;

  // Header: Katsina State Heritage Emblem (Left) + Official Nigerian Flag (Right)
  drawKatsinaEmblem(ctx, pad + 38, 92, 38);
  ctx.fillStyle = p.ink;
  ctx.font = `700 28px ${fontMain}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('KATSINA STATE · DECIDE 2027', pad + 92, 78);
  ctx.fillStyle = p.muted;
  ctx.font = `600 18px ${fontMono}`;
  ctx.fillText(`${schedule.sourceLabel.toUpperCase()} · ${card.postDateLabelEn.toUpperCase()}`, pad + 92, 110);

  // Official Nigerian Flag top-right
  drawNigerianFlag(ctx, W - pad - 102, 62, 102, 62);

  // Giant Countdown DECIDE Banner
  const banY = 160;
  const banH = 148;
  roundRect(ctx, pad, banY, W - pad * 2, banH, 26);
  ctx.fillStyle = p.countdownBg;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = p.countdownBorder;
  ctx.stroke();

  // Giant Days Left Numeral on left of banner
  ctx.fillStyle = p.countdownAccent;
  ctx.font = `700 84px ${fontMono}`;
  const dayStr = String(card.dayNumber);
  ctx.fillText(dayStr, pad + 38, banY + 78);
  const numW = ctx.measureText(dayStr).width;

  const txtX = pad + 62 + numW;
  ctx.font = `700 32px ${fontMain}`;
  ctx.fillText(
    isHa
      ? `KWANA ${card.dayNumber} ZUWA ZAƁE — YI SHAWARA`
      : `${card.dayNumber === 1 ? 'DAY' : 'DAYS'} TO ELECTION — DECIDE`,
    txtX,
    banY + 54
  );
  ctx.font = `600 20px ${fontMain}`;
  ctx.globalAlpha = 0.88;
  ctx.fillText(
    isHa
      ? `${schedule.labelHa} · ${schedule.displayDateHa}`
      : `${schedule.labelEn} · ${schedule.displayDateEn}`,
    txtX,
    banY + 102
  );
  ctx.globalAlpha = 1;

  // Main Content Card
  const cardY = 334;
  const cardH = 874;
  roundRect(ctx, pad, cardY, W - pad * 2, cardH, 30);
  ctx.fillStyle = p.cardBg;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = p.cardBorder;
  ctx.stroke();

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

  // Sources line at bottom of inner card
  ctx.fillStyle = p.muted;
  ctx.font = `600 18px ${fontMono}`;
  ctx.fillText(
    `SOURCES: ${card.baseCard.sourceIds.slice(0, 4).join(' · ')}  |  INEC 2027 TIMETABLE`,
    ix,
    cardY + cardH - 32
  );

  // Footer Bar with www.kudinkasina.com.ng & DECIDE stamp
  const fY = H - 108;
  ctx.fillStyle = p.footerBg;
  ctx.fillRect(0, fY, W, 108);

  ctx.fillStyle = p.footerInk;
  ctx.font = `700 32px ${fontMain}`;
  ctx.fillText(SITE_DISPLAY_URL, pad, fY + 42);
  ctx.font = `500 18px ${fontMain}`;
  ctx.globalAlpha = 0.82;
  ctx.fillText(
    isHa ? 'Tattara hujjoji · Yi amfani da PVC · Yi shawara mai kyau' : 'Verify the facts · Carry your PVC · Decide responsibly for Katsina',
    pad,
    fY + 78
  );
  ctx.globalAlpha = 1;

  roundRect(ctx, W - pad - 210, fY + 28, 210, 52, 14);
  ctx.fillStyle = '#008751';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 22px ${fontMono}`;
  ctx.fillText(isHa ? 'YI SHAWARA ↗' : 'DECIDE 2027 ↗', W - pad - 186, fY + 55);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG export failed'))), 'image/png');
  });
}

export async function downloadDecidePosterPng(
  card: DailyDecideCard,
  options: { theme: DecidePosterTheme; lang: 'en' | 'ha' }
): Promise<void> {
  const blob = await renderDecidePosterToBlob(card, options);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kudinkatsina_${card.id.toLowerCase()}_${options.lang}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
