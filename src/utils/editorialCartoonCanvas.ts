import type { CartoonScenario } from '../data/cartoonScenarios';

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width <= maxW) {
      cur = test;
    } else {
      if (cur) lines.push(cur);
      cur = w;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}

/** Hand-drawn slightly organic white rectangular speech bubble with squiggly pointer tail */
function drawSpeechBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  tailTargetX: number,
  tailTargetY: number,
  text: string
) {
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3.2;

  ctx.beginPath();
  ctx.moveTo(x + 14, y + 2);
  ctx.quadraticCurveTo(x + w * 0.5, y - 3, x + w - 14, y + 2);
  ctx.quadraticCurveTo(x + w + 2, y + 4, x + w - 2, y + 18);
  ctx.quadraticCurveTo(x + w + 3, y + h * 0.5, x + w - 3, y + h - 16);
  ctx.quadraticCurveTo(x + w - 4, y + h + 2, x + w - 18, y + h - 1);
  ctx.quadraticCurveTo(x + w * 0.5, y + h + 4, x + 16, y + h - 1);
  ctx.quadraticCurveTo(x - 2, y + h - 2, x + 2, y + h - 16);
  ctx.quadraticCurveTo(x - 3, y + h * 0.5, x + 2, y + 16);
  ctx.quadraticCurveTo(x + 2, y + 2, x + 14, y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Squiggly hand-inked pointer line (Bulama signature style)
  const startX = x + w * 0.52;
  const startY = y + h;
  const midX = (startX + tailTargetX) * 0.5 + 14;
  const midY = (startY + tailTargetY) * 0.5;
  ctx.beginPath();
  ctx.moveTo(startX, startY + 2);
  ctx.bezierCurveTo(startX - 10, startY + 26, midX + 12, midY - 12, tailTargetX, tailTargetY);
  ctx.stroke();

  // Crisp hand-lettered uppercase text
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 20px "Plus Jakarta Sans", "Comic Sans MS", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lines = wrapLines(ctx, text.toUpperCase(), w - 36, 4);
  const lineH = 26;
  const totalH = lines.length * lineH;
  const startTextY = y + (h - totalH) / 2 + lineH / 2;
  lines.forEach((ln, i) => {
    ctx.fillText(ln, x + w / 2, startTextY + i * lineH);
  });
  ctx.restore();
}

/** Expressive Northern Nigerian caricature citizen in Hausa kaftan & embroidered hula cap */
function drawHausaCharacter(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  opts: {
    kaftanColor: string;
    capColor: string;
    facing: 1 | -1;
    expression: 'shocked' | 'curious' | 'proud';
    isFemale?: boolean;
  }
) {
  ctx.save();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
  ctx.beginPath();
  ctx.ellipse(cx, groundY + 4, 46, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs / trousers
  ctx.fillStyle = '#334155';
  ctx.fillRect(cx - 22, groundY - 58, 16, 54);
  ctx.strokeRect(cx - 22, groundY - 58, 16, 54);
  ctx.fillRect(cx + 6, groundY - 58, 16, 54);
  ctx.strokeRect(cx + 6, groundY - 58, 16, 54);

  // Flowing Hausa Kaftan / Gown
  ctx.fillStyle = opts.kaftanColor;
  ctx.beginPath();
  ctx.moveTo(cx - 38, groundY - 168);
  ctx.lineTo(cx + 38, groundY - 168);
  ctx.lineTo(cx + 46, groundY - 46);
  ctx.lineTo(cx - 46, groundY - 46);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Embroidery neckline
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx, groundY - 166);
  ctx.lineTo(cx, groundY - 124);
  ctx.stroke();

  // Expressive pointing / gesturing arm
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  ctx.fillStyle = opts.kaftanColor;
  ctx.beginPath();
  ctx.moveTo(cx + opts.facing * 32, groundY - 152);
  ctx.lineTo(cx + opts.facing * 74, groundY - 126);
  ctx.lineTo(cx + opts.facing * 64, groundY - 106);
  ctx.lineTo(cx + opts.facing * 26, groundY - 124);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hand
  ctx.fillStyle = '#7c4a2d';
  ctx.beginPath();
  ctx.arc(cx + opts.facing * 75, groundY - 116, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head
  const headY = groundY - 208;
  ctx.fillStyle = '#7c4a2d';
  ctx.beginPath();
  ctx.ellipse(cx, headY, 31, 35, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cap (Hausa Hula) or Hijab
  if (opts.isFemale) {
    ctx.fillStyle = opts.capColor;
    ctx.beginPath();
    ctx.arc(cx, headY - 4, 34, Math.PI * 0.9, Math.PI * 2.1);
    ctx.lineTo(cx + 38, groundY - 140);
    ctx.lineTo(cx - 38, groundY - 140);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Re-draw face oval inside hijab
    ctx.fillStyle = '#7c4a2d';
    ctx.beginPath();
    ctx.ellipse(cx + opts.facing * 4, headY + 2, 23, 27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = opts.capColor;
    ctx.beginPath();
    ctx.moveTo(cx - 30, headY - 16);
    ctx.lineTo(cx - 25, headY - 46);
    ctx.quadraticCurveTo(cx, headY - 52, cx + 25, headY - 46);
    ctx.lineTo(cx + 30, headY - 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Traditional cap geometric stitches
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 20, headY - 28);
    ctx.lineTo(cx + 20, headY - 28);
    ctx.stroke();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
  }

  // Expressive caricature eyes
  const eyeX1 = cx + opts.facing * 4;
  const eyeX2 = cx + opts.facing * 18;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(eyeX1, headY - 3, 7, 8, 0, 0, Math.PI * 2);
  ctx.ellipse(eyeX2, headY - 3, 6.5, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(eyeX1 + opts.facing * 2, headY - 2, 2.8, 0, Math.PI * 2);
  ctx.arc(eyeX2 + opts.facing * 2, headY - 2, 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Eyebrows & mouth
  ctx.beginPath();
  if (opts.expression === 'shocked') {
    ctx.arc(cx + opts.facing * 10, headY + 15, 7, 0, Math.PI * 2);
  } else if (opts.expression === 'proud') {
    ctx.arc(cx + opts.facing * 10, headY + 10, 10, 0.15 * Math.PI, 0.85 * Math.PI);
  } else {
    ctx.moveTo(cx + opts.facing * 2, headY + 16);
    ctx.quadraticCurveTo(cx + opts.facing * 12, headY + 11, cx + opts.facing * 20, headY + 17);
  }
  ctx.stroke();
  ctx.restore();
}

/** Draws the central satirical prop matching each Katsina scenario topic */
function drawCenterProp(
  ctx: CanvasRenderingContext2D,
  topic: CartoonScenario['topic'],
  statBadge: string,
  groundY: number
) {
  ctx.save();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  const cx = 480;

  if (topic === 'water') {
    // Left dry borehole + Right overflowing banquet pot
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(cx - 108, groundY - 120, 26, 118);
    ctx.strokeRect(cx - 108, groundY - 120, 26, 118);
    ctx.fillRect(cx - 82, groundY - 100, 32, 12);
    ctx.strokeRect(cx - 82, groundY - 100, 32, 12);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cx - 135, groundY - 76, 86, 30);
    ctx.strokeRect(cx - 135, groundY - 76, 86, 30);
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 13px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('₦390M', cx - 92, groundY - 56);

    // Giant catering pot
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.ellipse(cx + 68, groundY - 62, 68, 58, 0, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(cx + 8, groundY - 88, 120, 28);
    ctx.strokeRect(cx + 8, groundY - 88, 120, 28);
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 14px "IBM Plex Mono", monospace';
    ctx.fillText('₦1.80B POT', cx + 68, groundY - 69);
  } else if (topic === 'ballot') {
    // Polling box on wooden table
    ctx.fillStyle = '#d97706';
    ctx.fillRect(cx - 95, groundY - 68, 190, 18);
    ctx.strokeRect(cx - 95, groundY - 68, 190, 18);
    ctx.fillRect(cx - 80, groundY - 50, 14, 50);
    ctx.strokeRect(cx - 80, groundY - 50, 14, 50);
    ctx.fillRect(cx + 66, groundY - 50, 14, 50);
    ctx.strokeRect(cx + 66, groundY - 50, 14, 50);

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cx - 66, groundY - 154, 132, 86);
    ctx.strokeRect(cx - 66, groundY - 154, 132, 86);
    ctx.fillStyle = '#008751';
    ctx.fillRect(cx - 72, groundY - 170, 144, 20);
    ctx.strokeRect(cx - 72, groundY - 170, 144, 20);
    ctx.fillStyle = '#006b3f';
    ctx.font = '900 16px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('FEB 6, 2027', cx, groundY - 110);
    ctx.font = '800 13px "IBM Plex Mono", monospace';
    ctx.fillText('KATSINA VOTE', cx, groundY - 88);
  } else {
    // Giant wooden Katsina civic noticeboard / receipt scroll
    ctx.fillStyle = '#92400e';
    ctx.fillRect(cx - 10, groundY - 70, 20, 70);
    ctx.strokeRect(cx - 10, groundY - 70, 20, 70);

    ctx.fillStyle = '#fefce8';
    ctx.fillRect(cx - 125, groundY - 210, 250, 148);
    ctx.strokeRect(cx - 125, groundY - 210, 250, 148);

    ctx.fillStyle = '#008751';
    ctx.fillRect(cx - 125, groundY - 210, 250, 34);
    ctx.strokeRect(cx - 125, groundY - 210, 250, 34);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 14px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('KATSINA PUBLIC LEDGER', cx, groundY - 188);

    ctx.fillStyle = '#0f172a';
    ctx.font = '900 22px "Plus Jakarta Sans", system-ui, sans-serif';
    const badgeLines = wrapLines(ctx, statBadge, 224, 2);
    badgeLines.forEach((l, i) => ctx.fillText(l, cx, groundY - 140 + i * 28));

    ctx.fillStyle = '#b45309';
    ctx.font = '900 28px "IBM Plex Mono", monospace';
    ctx.fillText('?', cx, groundY - 78);
  }
  ctx.restore();
}

/**
 * Renders a complete, publication-grade Northern Nigerian editorial caricature cartoon
 * inspired by Bulama's hand-inked newspaper style, stamped with www.kudinkatsina.vercel.app
 * in the bottom-right vertical badge + Prophet Muhammad (ﷺ) Hadith footer strip.
 */
export function renderEditorialCartoonDataUrl(
  scenario: CartoonScenario,
  lang: 'en' | 'ha'
): string {
  const W = 960;
  const panelH = 680;
  const footerH = 112;
  const H = panelH + footerH;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // 1. Warm Northern Nigerian Newspaper Sky Wash
  const sky = ctx.createLinearGradient(0, 0, 0, panelH * 0.78);
  sky.addColorStop(0, '#bae6fd');
  sky.addColorStop(0.58, '#e0f2fe');
  sky.addColorStop(1, '#fef3c7');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, panelH);

  // Subtle distant Gobarau Minaret silhouette on the Katsina horizon
  const groundY = panelH - 86;
  ctx.save();
  ctx.fillStyle = 'rgba(180, 120, 70, 0.28)';
  ctx.beginPath();
  ctx.moveTo(742, groundY);
  ctx.lineTo(754, groundY - 135);
  ctx.lineTo(778, groundY - 135);
  ctx.lineTo(790, groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(758, groundY - 165, 16, 30);
  // Distant savannah bush line
  ctx.fillStyle = '#86efac';
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  for (let x = 0; x <= W; x += 64) {
    ctx.quadraticCurveTo(x + 32, groundY - 46 - ((x * 7) % 24), x + 64, groundY);
  }
  ctx.lineTo(W, groundY + 12);
  ctx.lineTo(0, groundY + 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Warm sandy Sahel ground
  ctx.fillStyle = '#e7d3b3';
  ctx.fillRect(0, groundY, W, panelH - groundY);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(W, groundY);
  ctx.stroke();

  // Left Katsina Shade Tree trunk + canopy
  ctx.save();
  ctx.fillStyle = '#a17351';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  ctx.fillRect(16, groundY - 220, 44, 224);
  ctx.strokeRect(16, groundY - 220, 44, 224);
  ctx.fillStyle = '#4ade80';
  ctx.beginPath();
  ctx.arc(46, groundY - 245, 76, 0, Math.PI * 2);
  ctx.arc(102, groundY - 228, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 2. Central Satirical Prop + Two Expressive Katsina Citizens
  drawCenterProp(ctx, scenario.topic, scenario.statBadge, groundY);

  drawHausaCharacter(ctx, 210, groundY + 18, {
    kaftanColor: '#d9c68d',
    capColor: '#eab308',
    facing: 1,
    expression: 'curious',
  });
  drawHausaCharacter(ctx, 740, groundY + 18, {
    kaftanColor: '#38bdf8',
    capColor: '#008751',
    facing: -1,
    expression: scenario.topic === 'ballot' ? 'proud' : 'shocked',
    isFemale: scenario.topic === 'water' || scenario.topic === 'ballot',
  });

  // 3. Hand-Drawn Rectangular Speech Bubbles (Bulama editorial style)
  const b1 = lang === 'ha' ? scenario.bubble1Ha : scenario.bubble1En;
  const b2 = lang === 'ha' ? scenario.bubble2Ha : scenario.bubble2En;
  drawSpeechBubble(ctx, 44, 28, 405, 132, 225, groundY - 225, b1);
  drawSpeechBubble(ctx, 505, 28, 410, 132, 725, groundY - 225, b2);

  // Newspaper ink frame
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, W - 4, panelH - 4);

  // 4. Bottom-Right Vertical KudinKatsina Brand Badge (Bulama signature layout!)
  const stripW = 34;
  const stripH = 182;
  const stripX = W - stripW - 14;
  const stripY = panelH - stripH - 14;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(stripX, stripY, stripW, stripH);
  ctx.strokeStyle = '#008751';
  ctx.lineWidth = 2;
  ctx.strokeRect(stripX, stripY, stripW, stripH);

  ctx.save();
  ctx.translate(stripX + stripW / 2, stripY + stripH / 2);
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = '#006b3f';
  ctx.font = '800 16px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('KudinKatsina', 0, 0);
  ctx.restore();

  const now = new Date();
  const dateStr = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
  ctx.save();
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(stripX - 182, panelH - 52, 174, 38);
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 13px "IBM Plex Mono", monospace';
  ctx.fillText('kudinkatsina.vercel.app', stripX - 14, panelH - 35);
  ctx.fillStyle = '#006b3f';
  ctx.font = '700 12px "IBM Plex Mono", monospace';
  ctx.fillText(dateStr, stripX - 14, panelH - 19);
  ctx.restore();

  // 5. Official KudinKatsina Emerald Footer + Prophet Muhammad (ﷺ) Hadith Strip
  ctx.fillStyle = '#041b14';
  ctx.fillRect(0, panelH, W, footerH);
  ctx.fillStyle = '#008751';
  ctx.fillRect(0, panelH, W, 4);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('www.kudinkatsina.vercel.app', 24, panelH + 34);

  ctx.fillStyle = '#6ee7b7';
  ctx.font = '700 14px "IBM Plex Mono", monospace';
  ctx.fillText(`${scenario.statBadge}  ·  SOURCES: ${scenario.sourceIds.join(' · ')}`, 24, panelH + 56);

  ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
  ctx.fillRect(24, panelH + 68, W - 48, 1);

  const hadith =
    lang === 'ha'
      ? '“Duk wanda ya ga abin ƙi a cikinku, to ya canza shi da hannunsa; idan bai iya ba, da harshensa; idan bai iya ba, da zuciyarsa — mafi raunin imani.” — Annabi Muhammad (ﷺ)'
      : '“Whoever among you sees an evil, let him change it with his hand; if not, with his tongue; if not, with his heart — weakest of faith.” — Prophet Muhammad (ﷺ), Sahih Muslim 49';
  ctx.fillStyle = '#fde68a';
  ctx.font = 'italic 500 13.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(hadith, 24, panelH + 92, W - 48);

  return canvas.toDataURL('image/png');
}

