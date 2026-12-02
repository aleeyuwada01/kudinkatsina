const DEVICE_ID_KEY = 'kudinkatsina-cartoon-device-id-v1';
const LOCAL_USAGE_KEY = 'kudinkatsina-cartoon-daily-usage-v1';

/**
 * Generates and persists a stable per-device ID combining a UUID + lightweight hardware fingerprint.
 */
export function getCartoonDeviceId(): string {
  if (typeof window === 'undefined') return 'ssr-device';
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing && existing.length >= 12) return existing;
    const hw = `${screen.width}x${screen.height}:${navigator.hardwareConcurrency || 4}:${Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'}`;
    let hash = 2166136261;
    for (let i = 0; i < hw.length; i++) {
      hash ^= hw.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const rand =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().slice(0, 12)
        : Math.random().toString(36).slice(2, 12);
    const id = `ktd-${(hash >>> 0).toString(36)}-${rand}`;
    localStorage.setItem(DEVICE_ID_KEY, id);
    return id;
  } catch {
    return `ktd-anon-${Date.now().toString(36)}`;
  }
}

export function getUtcDayString(): string {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

export function readLocalCartoonUsage(): { day: string; count: number } {
  const today = getUtcDayString();
  try {
    const raw = localStorage.getItem(LOCAL_USAGE_KEY);
    if (!raw) return { day: today, count: 0 };
    const parsed = JSON.parse(raw) as { day?: string; count?: number };
    if (parsed.day !== today) return { day: today, count: 0 };
    return { day: today, count: Math.max(0, Number(parsed.count || 0)) };
  } catch {
    return { day: today, count: 0 };
  }
}

export function writeLocalCartoonUsage(count: number): void {
  try {
    localStorage.setItem(LOCAL_USAGE_KEY, JSON.stringify({ day: getUtcDayString(), count }));
  } catch {
    // ignore
  }
}

/**
 * Stamps KudinKatsina's signature bottom-right vertical newspaper badge (inspired by Bulama's layout),
 * date, verified sources, and the Prophet Muhammad (ﷺ) Hadith strip onto the generated caricature.
 */
export async function stampCartoonWithBranding(
  rawDataUrl: string,
  meta: {
    statBadge: string;
    sourceIds: string[];
    lang: 'en' | 'ha';
    includeFooter?: boolean;
  }
): Promise<string> {
  const includeFooter = meta.includeFooter !== false;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const W = Math.max(960, img.naturalWidth || 1024);
      const imgH = Math.round((img.naturalHeight || 768) * (W / (img.naturalWidth || 1024)));
      const footerH = includeFooter ? 112 : 0;
      const H = imgH + footerH;

      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }

      // Draw generated editorial cartoon
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);
      ctx.drawImage(img, 0, 0, W, imgH);

      // Subtle newspaper ink border around the cartoon panel
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, W - 4, imgH - 4);

      // Bottom-right vertical brand strip (mirroring Bulama's signature newspaper badge — ALWAYS kept!)
      const stripW = 34;
      const stripH = 186;
      const stripX = W - stripW - 14;
      const stripY = imgH - stripH - 14;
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

      // Hand-styled date & website signature just left of the vertical pill
      const now = new Date();
      const dateStr = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
      ctx.save();
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.fillRect(stripX - 184, imgH - 54, 176, 40);
      ctx.fillStyle = '#0f172a';
      ctx.font = '800 13px "IBM Plex Mono", monospace';
      ctx.fillText('kudinkatsina.vercel.app', stripX - 14, imgH - 36);
      ctx.font = '700 12px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#006b3f';
      ctx.fillText(dateStr, stripX - 14, imgH - 20);
      ctx.restore();

      // If No-Footer mode is selected, stop here (keep KudinKatsina corner logo, omit bottom footer strip)
      if (!includeFooter) {
        resolve(canvas.toDataURL('image/png'));
        return;
      }

      // Official KudinKatsina Emerald Footer Bar + Prophetic Hadith
      ctx.fillStyle = '#041b14';
      ctx.fillRect(0, imgH, W, footerH);
      ctx.fillStyle = '#008751';
      ctx.fillRect(0, imgH, W, 4);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('kudinkatsina.vercel.app', 24, imgH + 34);

      ctx.fillStyle = '#6ee7b7';
      ctx.font = '700 14px "IBM Plex Mono", monospace';
      ctx.fillText(`${meta.statBadge}  ·  SOURCES: ${meta.sourceIds.join(' · ')}`, 24, imgH + 56);

      ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
      ctx.fillRect(24, imgH + 68, W - 48, 1);

      const hadith =
        meta.lang === 'ha'
          ? '“Duk wanda ya ga abin ƙi a cikinku, to ya canza shi da hannunsa; idan bai iya ba, da harshensa; idan bai iya ba, da zuciyarsa — mafi raunin imani.” — Annabi Muhammad (ﷺ)'
          : '“Whoever among you sees an evil, let him change it with his hand; if not, with his tongue; if not, with his heart — weakest of faith.” — Prophet Muhammad (ﷺ), Sahih Muslim 49';
      ctx.fillStyle = '#fde68a';
      ctx.font = 'italic 500 13.5px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(hadith, 24, imgH + 92, W - 48);

      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}
