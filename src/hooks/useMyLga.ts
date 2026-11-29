import { useSyncExternalStore } from 'react';
import { LEDGER_DATA } from '../data/ledgerData';
import { findLgaBySlug, type LgaItem } from '../utils/lgaInsights';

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

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function setMyLgaName(name: string) {
  if (!LEDGER_DATA.lgas.some((l) => l.name === name)) return;
  current = name;
  try {
    localStorage.setItem(STORAGE_KEY, name);
  } catch {
    // ignore private-mode failures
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
