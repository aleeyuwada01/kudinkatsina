import { type CivicShareCard, SITE_DISPLAY_URL } from '../data/shareCardsData';

export type PosterTheme = 'obsidian' | 'naija' | 'light';

interface ThemePalette {
  bgTop: string;
  bgBottom: string;
  puzzleStroke: string;
  cardSurface: string;
  cardBorder: string;
  titleColor: string;
  bodyColor: string;
  mutedColor: string;
  statBg: string;
  statText: string;
  goodBg: string;
  goodBorder: string;
  goodLabel: string;
  goodText: string;
  badBg: string;
  badBorder: string;
  badLabel: string;
  badText: string;
  footerBg: string;
  footerText: string;
  urlColor: string;
}

const PALETTES: Record<PosterTheme, ThemePalette> = {
  obsidian: {
    bgTop: '#041710',
    bgBottom: '#020b07',
    puzzleStroke: 'rgba(52, 211, 153, 0.11)',
    cardSurface: 'rgba(9, 31, 23, 0.92)',
    cardBorder: 'rgba(52, 211, 153, 0.30)',
    titleColor: '#ffffff',
    bodyColor: '#e6f7ef',
    mutedColor: '#8ec4ab',
    statBg: 'rgba(16, 185, 129, 0.18)',
    statText: '#34d399',
    goodBg: 'rgba(0, 135, 81, 0.19)',
    goodBorder: 'rgba(52, 211, 153, 0.45)',
    goodLabel: '#34d399',
    goodText: '#ecfdf5',
    badBg: 'rgba(245, 158, 11, 0.13)',
    badBorder: 'rgba(251, 191, 36, 0.42)',
    badLabel: '#fbbf24',
    badText: '#fef3c7',
    footerBg: '#03120c',
    footerText: '#9fd1b9',
    urlColor: '#34d399',
  },
  naija: {
    bgTop: '#00683d',
    bgBottom: '#003d24',
    puzzleStroke: 'rgba(255, 255, 255, 0.12)',
    cardSurface: 'rgba(0, 48, 28, 0.72)',
    cardBorder: 'rgba(255, 255, 255, 0.28)',
    titleColor: '#ffffff',
    bodyColor: '#f3fff9',
    mutedColor: '#bfe8d5',
    statBg: 'rgba(255, 255, 255, 0.16)',
    statText: '#fef08a',
    goodBg: 'rgba(16, 185, 129, 0.22)',
    goodBorder: 'rgba(167, 243, 208, 0.48)',
    goodLabel: '#a7f3d0',
    goodText: '#ffffff',
    badBg: 'rgba(251, 146, 60, 0.2)',
    badBorder: 'rgba(253, 186, 116, 0.52)',
    badLabel: '#fde68a',
    badText: '#fffbeb',
    footerBg: '#002c1a',
    footerText: '#cdeee0',
    urlColor: '#ffffff',
  },
  light: {
    bgTop: '#f2faf5',
    bgBottom: '#e4f2ea',
    puzzleStroke: 'rgba(0, 135, 81, 0.09)',
    cardSurface: '#ffffff',
    cardBorder: '#b7dac7',
    titleColor: '#052114',
    bodyColor: '#0f2d1f',
    mutedColor: '#416957',
    statBg: '#e4f6ec',
    statText: '#006b3f',
    goodBg: '#ecfdf5',
    goodBorder: '#6ee7b7',
    goodLabel: '#006b3f',
    goodText: '#064e3b',
    badBg: '#fffbeb',
    badBorder: '#fcd34d',
    badLabel: '#b45309',
    badText: '#78350f',
    footerBg: '#005c37',
    footerText: '#d1fae5',
    urlColor: '#ffffff',
  },
};

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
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

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 8
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Draws a decorative interlocking civic puzzle-piece silhouette in the background
 * ("know-how card puzzle" motif symbolizing piecing together hidden public data).
 */
function drawPuzzleMotif(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, stroke: string) {
  ctx.save();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 3;
  const s = size;
  const tab = s * 0.16;

  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + s * 0.36, y);
  ctx.arc(x + s * 0.5, y - tab * 0.45, tab, Math.PI * 0.82, Math.PI * 0.18, false);
  ctx.lineTo(x + s, y);
  ctx.lineTo(x + s, y + s * 0.36);
  ctx.arc(x + s + tab * 0.45, y + s * 0.5, tab, Math.PI * 1.32, Math.PI * 0.68, false);
  ctx.lineTo(x + s, y + s);
  ctx.lineTo(x + s * 0.64, y + s);
  ctx.arc(x + s * 0.5, y + s - tab * 0.45, tab, Math.PI * 0.18, Math.PI * 0.82, true);
  ctx.lineTo(x, y + s);
  ctx.lineTo(x, y + s * 0.64);
  ctx.arc(x + tab * 0.45, y + s * 0.5, tab, Math.PI * 0.68, Math.PI * 1.32, true);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

/**
 * Renders a crisp, high-resolution 1080×1350 PNG social media poster for any CivicShareCard.
 */
export async function renderShareCardToBlob(
  card: CivicShareCard,
  totalCards: number,
  options: { theme: PosterTheme; lang: 'en' | 'ha' }
): Promise<Blob> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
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
  const fontMain = '"Instrument Sans", "Plus Jakarta Sans", system-ui, sans-serif';
  const fontMono = '"IBM Plex Mono", ui-monospace, monospace';

  // 1. Rich Gradient Backdrop
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, p.bgTop);
  bg.addColorStop(1, p.bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient emerald glow top-right
  const glow = ctx.createRadialGradient(W * 0.86, H * 0.12, 20, W * 0.86, H * 0.12, 480);
  glow.addColorStop(0, options.theme === 'light' ? 'rgba(0, 135, 81, 0.14)' : 'rgba(16, 185, 129, 0.24)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Decorative Civic Puzzle Pieces (Subtle geometric watermark pattern)
  drawPuzzleMotif(ctx, 760, 74, 240, p.puzzleStroke);
  drawPuzzleMotif(ctx, 840, 320, 180, p.puzzleStroke);
  drawPuzzleMotif(ctx, -40, 960, 220, p.puzzleStroke);

  // 2. Top Nigerian Flag Ribbon (Green · White · Green)
  ctx.fillStyle = '#008751';
  ctx.fillRect(0, 0, W * 0.34, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(W * 0.34, 0, W * 0.32, 16);
  ctx.fillStyle = '#008751';
  ctx.fillRect(W * 0.66, 0, W * 0.34, 16);

  // 3. Header Brand Bar
  const padX = 72;
  // Brand K₦ Crest
  const crestGrad = ctx.createLinearGradient(padX, 58, padX + 68, 126);
  crestGrad.addColorStop(0, '#00a862');
  crestGrad.addColorStop(1, '#005c37');
  roundRect(ctx, padX, 58, 68, 68, 18);
  ctx.fillStyle = crestGrad;
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = `700 32px ${fontMain}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('K₦', padX + 14, 93);

  ctx.fillStyle = p.titleColor;
  ctx.font = `700 30px ${fontMain}`;
  ctx.fillText('KudinKatsina', padX + 88, 80);

  ctx.fillStyle = p.mutedColor;
  ctx.font = `600 18px ${fontMain}`;
  ctx.fillText('KATSINA OPEN-SOURCE ACCOUNTABILITY PUZZLE', padX + 88, 111);

  // Card Counter Pill (Top-Right)
  const counterText = `#${String(card.number).padStart(3, '0')} / ${totalCards}`;
  ctx.font = `700 20px ${fontMono}`;
  const counterW = ctx.measureText(counterText).width + 36;
  roundRect(ctx, W - padX - counterW, 66, counterW, 46, 23);
  ctx.fillStyle = p.statBg;
  ctx.fill();
  ctx.fillStyle = p.statText;
  ctx.fillText(counterText, W - padX - counterW + 18, 90);

  // 4. Main Poster Card Frame
  const frameY = 160;
  const frameH = 1018;
  roundRect(ctx, padX, frameY, W - padX * 2, frameH, 34);
  ctx.fillStyle = p.cardSurface;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = p.cardBorder;
  ctx.stroke();

  const innerX = padX + 52;
  const innerW = W - padX * 2 - 104;
  let cursorY = frameY + 54;

  // Eyebrow Pill ("DID YOU KNOW? · SECTOR")
  const eyebrowTxt = (isHa ? card.eyebrowHa : card.eyebrow).slice(0, 48);
  ctx.font = `700 19px ${fontMain}`;
  const ebW = Math.min(innerW, ctx.measureText(eyebrowTxt).width + 36);
  roundRect(ctx, innerX, cursorY, ebW, 40, 20);
  ctx.fillStyle = p.statBg;
  ctx.fill();
  ctx.fillStyle = p.statText;
  ctx.fillText(eyebrowTxt, innerX + 18, cursorY + 21);
  cursorY += 68;

  // Big Headline Stat Callout
  ctx.fillStyle = p.statText;
  ctx.font = `700 38px ${fontMain}`;
  const statLines = wrapText(ctx, card.statHighlight, innerW, 2);
  for (const line of statLines) {
    ctx.fillText(line, innerX, cursorY + 18);
    cursorY += 46;
  }
  cursorY += 16;

  // Big Decorative Quotation Mark + Viral Quote Body
  ctx.fillStyle = p.statText;
  ctx.font = `700 72px ${fontMain}`;
  ctx.fillText('“', innerX - 6, cursorY + 26);

  ctx.fillStyle = p.titleColor;
  ctx.font = `700 33px ${fontMain}`;
  const quoteText = isHa ? card.quoteHa : card.quote;
  const quoteLines = wrapText(ctx, quoteText, innerW - 22, 6);
  cursorY += 42;
  for (const line of quoteLines) {
    ctx.fillText(line, innerX + 10, cursorY);
    cursorY += 45;
  }
  cursorY += 26;

  // 5. Dual Transformation Comparison Panels
  const boxGap = 22;
  const box1Text = isHa ? card.ifSpentTrulyHa : card.ifSpentTruly;
  const box2Text = isHa ? card.insteadWeGotHa : card.insteadWeGot;

  ctx.font = `600 24px ${fontMain}`;
  const goodLines = wrapText(ctx, box1Text, innerW - 48, 4);
  const badLines = wrapText(ctx, box2Text, innerW - 48, 4);

  const box1H = 58 + goodLines.length * 33 + 22;
  const box2H = 58 + badLines.length * 33 + 22;

  // Panel A: IF SPENT TRULY & TRANSPARENTLY (Emerald)
  roundRect(ctx, innerX, cursorY, innerW, box1H, 22);
  ctx.fillStyle = p.goodBg;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = p.goodBorder;
  ctx.stroke();

  ctx.fillStyle = p.goodLabel;
  ctx.font = `700 18px ${fontMain}`;
  ctx.fillText(
    isHa ? '✦ DA AN KASHE DA GASKIYA (AINIHIN CANJI):' : '✦ IF SPENT TRULY & TRANSPARENTLY:',
    innerX + 24,
    cursorY + 32
  );
  ctx.fillStyle = p.goodText;
  ctx.font = `600 24px ${fontMain}`;
  goodLines.forEach((l, i) => {
    ctx.fillText(l, innerX + 24, cursorY + 70 + i * 33);
  });
  cursorY += box1H + boxGap;

  // Panel B: INSTEAD TODAY (Amber / Alert)
  roundRect(ctx, innerX, cursorY, innerW, box2H, 22);
  ctx.fillStyle = p.badBg;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = p.badBorder;
  ctx.stroke();

  ctx.fillStyle = p.badLabel;
  ctx.font = `700 18px ${fontMain}`;
  ctx.fillText(
    isHa ? '⚠ AMMA ABIN DA MUKE GANI A YAU:' : '⚠ INSTEAD WHAT CITIZENS SEE TODAY:',
    innerX + 24,
    cursorY + 32
  );
  ctx.fillStyle = p.badText;
  ctx.font = `600 24px ${fontMain}`;
  badLines.forEach((l, i) => {
    ctx.fillText(l, innerX + 24, cursorY + 70 + i * 33);
  });

  // Reflection Question & Source Stamp inside bottom of frame
  const bottomY = frameY + frameH - 72;
  ctx.fillStyle = p.mutedColor;
  ctx.font = `600 21px ${fontMain}`;
  const promptLines = wrapText(ctx, card.reflectionPrompt, innerW, 2);
  promptLines.forEach((l, i) => {
    ctx.fillText(l, innerX, bottomY - 28 + i * 28);
  });

  ctx.fillStyle = p.statText;
  ctx.font = `700 18px ${fontMono}`;
  ctx.fillText(
    `VERIFIED OSINT SOURCES: ${card.sourceIds.slice(0, 4).join(' · ')}`,
    innerX,
    frameY + frameH - 28
  );

  // 6. Bold Footer Bar with www.kudinkatsina.vercel.app + Prophetic Hadith Strip
  const footerY = H - 148;
  ctx.fillStyle = p.footerBg;
  ctx.fillRect(0, footerY, W, 148);

  ctx.fillStyle = p.urlColor;
  ctx.font = `700 30px ${fontMain}`;
  ctx.fillText(SITE_DISPLAY_URL, padX, footerY + 34);

  ctx.fillStyle = p.footerText;
  ctx.font = `600 16px ${fontMain}`;
  ctx.fillText(
    isHa ? 'Bibiya kowace Naira · Raba wannan kati don wayar da kai' : 'Follow Every Naira · Download & Share to Demand Sensible Spending',
    padX,
    footerY + 62
  );

  // Right callout tag in footer
  const tag = 'VERIFY & SHARE ↗';
  ctx.font = `700 19px ${fontMono}`;
  const tagW = ctx.measureText(tag).width + 32;
  roundRect(ctx, W - padX - tagW, footerY + 20, tagW, 44, 12);
  ctx.fillStyle = '#008751';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(tag, W - padX - tagW + 16, footerY + 42);

  // Subtle gold hairline + Prophet Muhammad (ﷺ) Hadith in smaller refined text at the bottom
  ctx.fillStyle = 'rgba(251, 191, 36, 0.32)';
  ctx.fillRect(padX, footerY + 80, W - padX * 2, 1);

  const hadithText = isHa
    ? '“Duk wanda ya ga abin ƙi a cikinku, to ya canza shi da hannunsa; idan bai iya ba, da harshensa; idan bai iya ba, da zuciyarsa — kuma wannan shi ne mafi raunin imani.” — Annabi Muhammad (ﷺ), Sahih Muslim 49'
    : '“Whoever among you sees an evil, let him change it with his hand; and if he is not able to do so, then with his tongue; and if he is not able to do so, then with his heart — and that is the weakest of faith.” — Prophet Muhammad (ﷺ), Sahih Muslim 49';
  ctx.fillStyle = '#fde68a';
  ctx.font = `italic 500 14.5px ${fontMain}`;
  const hadithLines = wrapText(ctx, hadithText, W - padX * 2, 2);
  hadithLines.forEach((line, idx) => {
    ctx.fillText(line, padX, footerY + 102 + idx * 22);
  });

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to render PNG poster'));
    }, 'image/png');
  });
}

export async function downloadShareCardPng(
  card: CivicShareCard,
  totalCards: number,
  options: { theme: PosterTheme; lang: 'en' | 'ha' }
): Promise<void> {
  const blob = await renderShareCardToBlob(card, totalCards, options);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kudinkatsina_${card.id.toLowerCase()}_${options.lang}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

