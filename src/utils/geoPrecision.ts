import { LEDGER_DATA } from '../data/ledgerData';

export interface PreciseGeo {
  city: string;
  region: string;
  country: string;
  lat: number;
  lng: number;
  accuracyMeters: number;
  lgaName?: string;
  source: 'gps';
  capturedAt: number;
}

const GEO_CACHE_KEY = 'kudinkatsina-precise-geo-v1';

/** Spherical distance in km between two WGS84 coordinates */
export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Offline spatial matcher against all 34 Katsina State LGAs (0ms, works offline).
 * Fixes Nigerian mobile ISP routing (MTN/Airtel/Glo showing Lagos or Abuja).
 */
export function matchKatsinaLgaFromCoords(
  lat: number,
  lng: number
): { lgaName: string; zone: string; distanceKm: number } | null {
  // Katsina State bounding box with small border margin
  if (lat < 11.0 || lat > 13.45 || lng < 6.75 || lng > 9.15) {
    return null;
  }

  let best: { lgaName: string; zone: string; distanceKm: number } | null = null;
  for (const lga of LEDGER_DATA.lgas) {
    const d = haversineKm(lat, lng, lga.lat, lga.lng);
    if (!best || d < best.distanceKm) {
      best = { lgaName: lga.name, zone: lga.zone, distanceKm: d };
    }
  }

  return best && best.distanceKm <= 48 ? best : null;
}

export function getCachedPreciseGeo(): PreciseGeo | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(GEO_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PreciseGeo;
    if (
      typeof parsed?.lat === 'number' &&
      typeof parsed?.lng === 'number' &&
      Date.now() - (parsed.capturedAt || 0) < 30 * 60 * 1000
    ) {
      return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

function savePreciseGeo(geo: PreciseGeo): void {
  try {
    sessionStorage.setItem(GEO_CACHE_KEY, JSON.stringify(geo));
  } catch {
    // ignore
  }
}

async function resolveCoordsToPreciseGeo(
  lat: number,
  lng: number,
  accuracyMeters: number
): Promise<PreciseGeo> {
  // 1. Offline instant match inside Katsina State's 34 LGAs
  const ktMatch = matchKatsinaLgaFromCoords(lat, lng);
  if (ktMatch) {
    return {
      city: `${ktMatch.lgaName} LGA`,
      region: 'Katsina State (GPS)',
      country: 'NG',
      lat: Number(lat.toFixed(5)),
      lng: Number(lng.toFixed(5)),
      accuracyMeters: Math.round(accuracyMeters),
      lgaName: ktMatch.lgaName,
      source: 'gps',
      capturedAt: Date.now(),
    };
  }

  // 2. Outside Katsina: reverse geocode via OpenStreetMap Nominatim
  try {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 2500);
    const resp = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        lat.toFixed(5)
      )}&lon=${encodeURIComponent(lng.toFixed(5))}&zoom=10`,
      { signal: ctrl.signal, headers: { Accept: 'application/json' } }
    );
    window.clearTimeout(timer);
    if (resp.ok) {
      const data = (await resp.json()) as {
        address?: Record<string, string>;
      };
      const addr = data.address || {};
      const city = addr.city || addr.town || addr.village || addr.county || addr.state_district || 'GPS Pin';
      const state = addr.state || addr.region || '';
      const country = (addr.country_code || 'NG').toUpperCase();
      return {
        city,
        region: state ? `${state} (GPS)` : 'GPS Verified',
        country,
        lat: Number(lat.toFixed(5)),
        lng: Number(lng.toFixed(5)),
        accuracyMeters: Math.round(accuracyMeters),
        source: 'gps',
        capturedAt: Date.now(),
      };
    }
  } catch {
    // Fall through to coordinate-only GPS record
  }

  return {
    city: `${lat.toFixed(2)}°N, ${lng.toFixed(2)}°E`,
    region: 'GPS Verified',
    country: 'NG',
    lat: Number(lat.toFixed(5)),
    lng: Number(lng.toFixed(5)),
    accuracyMeters: Math.round(accuracyMeters),
    source: 'gps',
    capturedAt: Date.now(),
  };
}

/**
 * Prompts browser high-accuracy GPS (when user taps "Pin My Exact LGA")
 * and caches the exact Katsina LGA / city in sessionStorage.
 */
export function requestPreciseGpsLocation(): Promise<PreciseGeo> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('GPS is not supported on this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const geo = await resolveCoordsToPreciseGeo(
          pos.coords.latitude,
          pos.coords.longitude,
          pos.coords.accuracy || 50
        );
        savePreciseGeo(geo);
        resolve(geo);
      },
      (err) => {
        reject(new Error(err.message || 'Location permission denied.'));
      },
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 180_000 }
    );
  });
}

/**
 * Silently refreshes exact GPS ONLY if the user has already granted permission
 * (never shows an unsolicited popup).
 */
export async function trySilentGpsRefresh(): Promise<PreciseGeo | null> {
  const existing = getCachedPreciseGeo();
  if (existing) return existing;
  if (typeof navigator === 'undefined' || !navigator.permissions || !navigator.geolocation) {
    return null;
  }
  try {
    const status = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
    if (status.state === 'granted') {
      return await requestPreciseGpsLocation();
    }
  } catch {
    // Permissions API not supported (e.g. older Safari)
  }
  return null;
}
