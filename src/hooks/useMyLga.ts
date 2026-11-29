import { useSyncExternalStore } from 'react';
import { LEDGER_DATA } from '../data/ledgerData';
import { findLgaBySlug, lgaSlug, type LgaItem } from '../utils/lgaInsights';
import { trackEvent } from '../utils/tracker';

const STORAGE_KEY = 'kudinkatsina-my-lga-v1';
const DEFAULT_LGA = 'Katsina';

const listeners = new Set<() => void>();

/** Resolves an LGA from a shared link (/lga/daura or ?lga=daura) — highest priority. */
export function lgaFromUrl(): LgaItem | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const m = window.location.pathname.match(/^\/lga\/([^/]+)/i);
    if (m) {
      const f = findLgaBySlug(m[1]);
      if (f) return f;
    }
    const q = new URLSearchParams(window.location.search).get('lga');
    if (q) return findLgaBySlug(q);
  } catch {
    // ignore
  }
  return undefined;
}

function readInitial(): string | null {
  const fromUrl = lgaFromUrl();
  if (fromUrl) return fromUrl.name;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && LEDGER_DATA.lgas.some((l) => l.name === saved)) return saved;
  } catch {
    // ignore
  }
  return null;
}

let current: string | null = typeof window !== 'undefined' ? readInitial() : null;

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    const next = lgaFromUrl();
    if (next && next.name !== current) {
      current = next.name;
      listeners.forEach((l) => l());
    }
  });
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function setMyLgaName(name: string) {
  if (!LEDGER_DATA.lgas.some((l) => l.name === name)) return;
  const changed = current !== name;
  current = name;
  if (changed) {
    trackEvent('lga_check', 'lgas', name);
  }
  try {
    localStorage.setItem(STORAGE_KEY, name);
  } catch {
    // ignore private-mode failures
  }
  if (typeof window !== 'undefined') {
    try {
      const slug = lgaSlug(name);
      if (/^\/lga\/[^/]+/i.test(window.location.pathname)) {
        const nextUrl = `/lga/${slug}${window.location.search}${window.location.hash}`;
        if (window.location.pathname !== `/lga/${slug}`) {
          window.history.replaceState(null, '', nextUrl);
        }
      } else if (new URLSearchParams(window.location.search).has('lga')) {
        const params = new URLSearchParams(window.location.search);
        params.set('lga', slug);
        window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}${window.location.hash}`);
      }
    } catch {
      // ignore history errors
    }
  }
  listeners.forEach((l) => l());
}

export interface MyLgaState {
  /** The chosen LGA, or Katsina as a neutral default until the visitor picks one. */
  lga: LgaItem;
  hasChosen: boolean;
  setMyLga: (name: string) => void;
}

export function useMyLga(): MyLgaState {
  const name = useSyncExternalStore(
    subscribe,
    () => current,
    () => null
  );
  const chosen = name ? LEDGER_DATA.lgas.find((l) => l.name === name) : undefined;
  const fallback = LEDGER_DATA.lgas.find((l) => l.name === DEFAULT_LGA) ?? LEDGER_DATA.lgas[0];
  return { lga: chosen ?? fallback, hasChosen: Boolean(chosen), setMyLga: setMyLgaName };
}
