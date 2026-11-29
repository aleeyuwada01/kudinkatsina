import { LEDGER_DATA } from '../data/ledgerData';
import {
  UNITY_CROWD_ALPHA,
  UNITY_PATTERN_COLOR,
  drawAnkaraPattern,
  drawKatsinaEmblem,
  drawKenteStrip,
  drawNigerianFlag,
  drawUnityCrowd,
  roundRect,
  wrapText,
} from './decidePosterCanvas';
import { SITE_HOST, fmtNgn, lgaSlug, type LgaInsight } from './lgaInsights';

export type LgaPosterTheme = 'carbon' | 'paper';

interface Palette {
  bg: string;
  card: string;
  border: string;
  ink: string;
  muted: string;
  tile: string;
  accent: string;
  banner: string;
  bannerBorder: string;
  footer: string;
  askBg: string;
  askBorder: string;
}

const PALETTES: Record<LgaPosterTheme, Palette> = {
  carbon: {
    bg: '#090a0d',
    card: '#12151c',
    border: 'rgba(255,255,255,0.12)',
    ink: '#f8fafc',
    muted: '#94a3b8',
    tile: '#0c0e13',
    accent: '#34d399',
    banner: '#008751',
    bannerBorder: '#34d399',
    footer: '#06070a',
    askBg: '#0c0e13',
    askBorder: 'rgba(251,191,36,0.5)',
  },
  paper: {
    bg: '#f4f6f8',
    card: '#ffffff',
    border: '#dce2ea',
    ink: '#0f172a',
    muted: '#475569',
    tile: '#f1f5f9',
    accent: '#006b3f',
    banner: '#0f172a',
    bannerBorder: '#0f172a',
    footer: '#005c37',
    askBg: '#fffbeb',
    askBorder: '#f59e0b',
  },
};

function fitText(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxW) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

/**
 * Renders a shareable 1080×1350 "Know Your Council's Money" card for any of the 34 LGAs,
 * stamped with the live date and the LGA's own shareable link.
 */
export async function renderLgaPosterToBlob(
  insight: LgaInsight,
  options: { theme: LgaPosterTheme; lang: 'en' | 'ha' }
): Promise<Blob> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore
    }
  }

  const { lga } = insight;
  const isHa = options.lang === 'ha';
  const p = PALETTES[options.theme];
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const fontMain = '"Instrument Sans", "Plus Jakarta Sans", system-ui, sans-serif';
  const fontMono = '"IBM Plex Mono", ui-monospace, monospace';
  const pad = 68;
  const NAME = lga.name.toUpperCase();

  // Background + flag bar + kente strip
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#008751';
  ctx.fillRect(0, 0, W / 3, 14);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(W / 3, 0, W / 3, 14);
  ctx.fillStyle = '#008751';
  ctx.fillRect((2 * W) / 3, 0, W / 3, 14);
  drawKenteStrip(ctx, 0, 14, W, 14);

  // Header
  drawKatsinaEmblem(ctx, pad + 38, 92, 38);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = p.ink;
  ctx.font = `700 28px ${fontMain}`;
  ctx.fillText(fitText(ctx, `KATSINA STATE · ${NAME} LGA`, W - pad * 2 - 230), pad + 92, 78);
  const asOf = new Date()
    .toLocaleDateString('en-NG', { timeZone: 'Africa/Lagos', day: 'numeric', month: 'short', year: 'numeric' })
    .toUpperCase();
  ctx.fillStyle = p.muted;
  ctx.font = `600 18px ${fontMono}`;
  ctx.fillText(isHa ? `KA SAN KUƊIN ƘARAMAR HUKUMARKA · ${asOf}` : `KNOW YOUR COUNCIL'S MONEY · ${asOf}`, pad + 92, 110);
  drawNigerianFlag(ctx, W - pad - 102, 62, 102, 62);

  // Hero banner: total received
  const banY = 146;
  const banH = 252;
  roundRect(ctx, pad, banY, W - pad * 2, banH, 26);
  ctx.fillStyle = p.banner;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = p.bannerBorder;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 20px ${fontMono}`;
  ctx.fillText(isHa ? 'ABIN DA ABUJA TA AIKA TUN TSAKIYAR 2023 (FAAC)' : 'SENT FROM ABUJA (FAAC) SINCE MID-2023', pad + 40, banY + 42);
  ctx.font = `700 124px ${fontMono}`;
  ctx.fillText(`₦${lga.cum_38m_net_bn.toFixed(2)}B`, pad + 36, banY + 140);
  ctx.font = `600 26px ${fontMain}`;
  ctx.globalAlpha = 0.95;
  ctx.fillText(
    isHa
      ? `≈ ${fmtNgn(insight.perResidentNgn)} ga kowane mutum · Na #${insight.rank} cikin ${insight.total}`
      : `≈ ${fmtNgn(insight.perResidentNgn)} per resident · #${insight.rank} of ${insight.total} LGAs`,
    pad + 40,
    banY + 208
  );
  ctx.globalAlpha = 1;

  // Main card
  const cardY = 418;
  const cardH = 758;
  roundRect(ctx, pad, cardY, W - pad * 2, cardH, 30);
  ctx.fillStyle = p.card;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = p.border;
  ctx.stroke();

  // African unity backdrop (behind all text)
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

  // Stat tiles
  const tileGap = 16;
  const tileW = (iw - tileGap * 2) / 3;
  const tiles = [
    { v: `₦${Math.round(insight.perWardM).toLocaleString('en-NG')}M`, l: isHa ? 'GA KOWACE MAZABA' : 'PER WARD' },
    { v: `₦${lga.avg_monthly_25_26_m}M`, l: isHa ? 'MATSAKACIN WATA (25–26)' : 'MONTHLY AVG (2025–26)' },
    { v: `${lga.wards}`, l: isHa ? 'MAZABU' : 'WARDS' },
  ];
  tiles.forEach((t, i) => {
    const x = ix + i * (tileW + tileGap);
    roundRect(ctx, x, cardY + 28, tileW, 112, 20);
    ctx.fillStyle = p.tile;
    ctx.globalAlpha = 0.94;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = p.border;
    ctx.stroke();
    ctx.fillStyle = p.accent;
    ctx.font = `700 33px ${fontMono}`;
    ctx.fillText(fitText(ctx, t.v, tileW - 32), x + 18, cardY + 72);
    ctx.fillStyle = p.muted;
    ctx.font = `700 14px ${fontMono}`;
    ctx.fillText(t.l, x + 18, cardY + 112);
  });

  // Monthly inflow bars
  ctx.fillStyle = p.muted;
  ctx.font = `700 16px ${fontMono}`;
  ctx.fillText(
    isHa ? 'KUƊIN DA KE SHIGOWA KOWANE WATA (JAN 2024 – JUL 2026)' : 'MONTHLY ABUJA INFLOW (JAN 2024 – JUL 2026)',
    ix,
    cardY + 172
  );
  const maxM = Math.max(...insight.monthly.map((m) => m.valueM), 1);
  const barsTop = cardY + 196;
  const barsH = 100;
  const n = insight.monthly.length;
  const bw = iw / n;
  const yearColor: Record<number, string> = { 2024: '#38bdf8', 2025: '#34d399', 2026: '#fbbf24' };
  insight.monthly.forEach((m, i) => {
    const h = Math.max(6, (m.valueM / maxM) * barsH);
    ctx.fillStyle = yearColor[m.year] ?? '#a78bfa';
    roundRect(ctx, ix + i * bw + 1.5, barsTop + barsH - h, Math.max(4, bw - 3), h, 3);
    ctx.fill();
  });
  ctx.fillStyle = p.muted;
  ctx.font = `600 15px ${fontMono}`;
  const peakTxt = `${isHa ? 'MAFI GIRMA' : 'PEAK'} ₦${insight.peak.valueM.toLocaleString('en-NG', { maximumFractionDigits: 0 })}M · ${insight.peak.label}`;
  ctx.fillText(peakTxt, ix + iw - ctx.measureText(peakTxt).width, cardY + 172);

  // Tracked projects
  const projTop = cardY + 330;
  ctx.fillStyle = p.accent;
  ctx.font = `700 17px ${fontMono}`;
  ctx.fillText(isHa ? `ABIN DA AKA BIBIYA A ${NAME}` : `TRACKED IN ${NAME} LGA`, ix, projTop);
  ctx.fillStyle = p.ink;
  ctx.font = `600 24px ${fontMain}`;
  const projLines: string[] = insight.projects.length
    ? insight.projects.slice(0, 3).map((pr) => `• ${pr.name} — ₦${(pr.disclosed_cost_bn ?? 0).toFixed(2)}B`)
    : lga.key_projects.length
      ? lga.key_projects.slice(0, 3).map((k) => `• ${k}`)
      : [isHa ? '• Babu aikin da aka bayyana a tarihin jama’a (?)' : '• No itemized project found in the public ledger (?)'];
  projLines.forEach((line, i) => ctx.fillText(fitText(ctx, line, iw), ix, projTop + 40 + i * 40));

  // Ask-your-council box
  const askY = cardY + 472;
  roundRect(ctx, ix, askY, iw, 92, 20);
  ctx.fillStyle = p.askBg;
  ctx.globalAlpha = 0.96;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = p.askBorder;
  ctx.stroke();
  ctx.fillStyle = options.theme === 'paper' ? '#b45309' : '#fbbf24';
  ctx.font = `700 16px ${fontMono}`;
  ctx.fillText(isHa ? 'TAMBAYI ƘARAMAR HUKUMARKA · DOKAR FOI 2011' : 'ASK YOUR COUNCIL · FOI ACT 2011', ix + 22, askY + 26);
  ctx.fillStyle = p.ink;
  ctx.font = `600 21px ${fontMain}`;
  const askLines = wrapText(
    ctx,
    isHa
      ? 'Nemi takardun karɓa, kasafi da kwangiloli daga ƙaramar hukumarka — kyauta.'
      : 'Request your council’s receipts, budgets & contracts — free, using the link below.',
    iw - 44,
    2
  );
  askLines.forEach((l, i) => ctx.fillText(l, ix + 22, askY + 54 + i * 28));

  // Sources pill
  const srcText = `SOURCES: ${lga.source_ids.slice(0, 4).join(' · ')}  |  RMFAC SHARE ${lga.rmfac_share_pct}%`;
  ctx.font = `600 17px ${fontMono}`;
  const srcW = ctx.measureText(srcText).width;
  roundRect(ctx, ix - 14, cardY + cardH - 56, srcW + 28, 34, 17);
  ctx.fillStyle = p.card;
  ctx.globalAlpha = 0.92;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = p.muted;
  ctx.fillText(srcText, ix, cardY + cardH - 38);

  // Footer with the LGA's own shareable link + Prophetic Hadith Strip
  const fY = H - 148;
  ctx.fillStyle = p.footer;
  ctx.fillRect(0, fY, W, 148);
  drawKenteStrip(ctx, 0, fY - 14, W, 14);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 28px ${fontMain}`;
  ctx.fillText(`${SITE_HOST}/lga/${lgaSlug(lga.name)}`, pad, fY + 32);
  ctx.font = `500 16px ${fontMain}`;
  ctx.globalAlpha = 0.85;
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
  ctx.fillText(isHa ? 'KA BINCIKA ↗' : 'CHECK YOURS ↗', W - pad - 190, fY + 42);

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

export async function downloadLgaPosterPng(
  insight: LgaInsight,
  options: { theme: LgaPosterTheme; lang: 'en' | 'ha' }
): Promise<void> {
  const blob = await renderLgaPosterToBlob(insight, options);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kudinkatsina_${lgaSlug(insight.lga.name)}_lga_${options.lang}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** Guard so tree-shaking keeps the ledger import (used for typed totals elsewhere). */
export const LGA_POSTER_TOTAL_LGAS = LEDGER_DATA.lgas.length;
