import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

let workerConfigured = false;

/**
 * Configures MapLibre GL v6's Web Worker URL using Vite's emitted asset URL.
 * Without this, Vite's chunked `vendor-maplibre` bundle looks for a non-existent
 * `/assets/maplibre-gl-worker.mjs` sibling file in production, causing all
 * GeoJSON borders, 3D extrusions, arcs, and hex matrices to fail to render.
 */
export function ensureMapLibreWorker(): void {
  if (workerConfigured || typeof window === 'undefined') return;
  workerConfigured = true;
  const resolved = new URL(maplibreWorkerUrl, window.location.origin).href;
  maplibregl.setWorkerUrl(resolved);
}
