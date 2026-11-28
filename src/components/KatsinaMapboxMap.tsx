import React, { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Compass, Layers, LocateFixed, ShieldAlert } from 'lucide-react';
import { LEDGER_DATA } from '../data/ledgerData';
import { useTheme } from './ThemeContext';
import { haptics } from '../utils/haptics';

type LgaItem = (typeof LEDGER_DATA.lgas)[number];
type MapColorMode = 'faac' | 'security' | 'zone' | 'projects';

interface KatsinaMapboxMapProps {
  selectedLga: LgaItem;
  onSelectLga: (lga: LgaItem) => void;
  colorMode: MapColorMode;
}

// Accurate Katsina State perimeter ring (GeoJSON [lng, lat])
const KATSINA_RING: [number, number][] = [
  [7.12, 13.18],
  [7.62, 13.26],
  [8.22, 13.28],
  [8.58, 13.15],
  [8.86, 12.88],
  [8.66, 12.66],
  [8.15, 12.56],
  [8.05, 12.39],
  [7.82, 12.22],
  [7.78, 11.78],
  [7.66, 11.32],
  [7.22, 11.10],
  [7.01, 11.15],
  [6.97, 11.50],
  [6.96, 11.82],
  [7.20, 12.22],
  [7.18, 12.50],
  [7.10, 12.82],
  [7.12, 13.18],
];

// Outer world box with Katsina cutout so ONLY Katsina State stands out sharply
const WORLD_OUTER_RING: [number, number][] = [
  [-20, -20],
  [40, -20],
  [40, 40],
  [-20, 40],
  [-20, -20],
];

const RUGU_BELT_RING: [number, number][] = [
  [7.14, 13.14],
  [7.12, 12.80],
  [7.22, 12.40],
  [7.23, 12.18],
  [6.98, 11.75],
  [7.04, 11.13],
  [7.26, 11.15],
  [7.25, 11.52],
  [7.50, 11.98],
  [7.53, 12.46],
  [7.39, 12.82],
  [7.36, 13.12],
  [7.14, 13.14],
];

const KATSINA_BOUNDS: [[number, number], [number, number]] = [
  [6.45, 10.80],
  [9.30, 13.62],
];

const ZONE_CAMERAS = [
  { id: 'all', label: 'All Katsina', center: [7.68, 12.22] as [number, number], zoom: 7.45, pitch: 22 },
  { id: 'daura', label: 'Daura Zone', center: [8.25, 12.88] as [number, number], zoom: 8.9, pitch: 32 },
  { id: 'central', label: 'Katsina Central', center: [7.54, 12.76] as [number, number], zoom: 8.9, pitch: 32 },
  { id: 'funtua', label: 'Funtua Zone', center: [7.35, 11.65] as [number, number], zoom: 8.9, pitch: 32 },
  { id: 'frontline', label: 'Frontline Belt', center: [7.22, 12.15] as [number, number], zoom: 8.1, pitch: 36 },
] as const;

function buildMapStyle(isDark: boolean, mapboxToken?: string): maplibregl.StyleSpecification {
  // If user provides VITE_MAPBOX_TOKEN in .env, automatically serve Mapbox high-res raster/streets tiles;
  // otherwise seamlessly serve free Carto Voyager / Dark Matter tiles with zero API key needed!
  const tileUrl = mapboxToken
    ? `https://api.mapbox.com/styles/v1/mapbox/${isDark ? 'dark-v11' : 'light-v11'}/tiles/256/{z}/{x}/{y}@2x?access_token=${mapboxToken}`
    : isDark
      ? 'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png'
      : 'https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png';

  return {
    version: 8,
    sources: {
      basemap: {
        type: 'raster',
        tiles: [tileUrl],
        tileSize: 256,
        attribution: mapboxToken ? '© Mapbox © OpenStreetMap' : '© OpenStreetMap © CARTO',
      },
    },
    layers: [
      {
        id: 'basemap-layer',
        type: 'raster',
        source: 'basemap',
        minzoom: 0,
        maxzoom: 19,
      },
    ],
  };
}

function getMarkerColor(lga: LgaItem, mode: MapColorMode): string {
  if (mode === 'faac') {
    if (lga.cum_38m_net_bn >= 18.0) return '#008751';
    if (lga.cum_38m_net_bn >= 16.0) return '#0891b2';
    if (lga.cum_38m_net_bn >= 15.0) return '#2563eb';
    return '#6366f1';
  }
  if (mode === 'security') {
    if (lga.security_tier === 'Frontline') return '#dc2626';
    if (lga.security_tier === 'Adjacent / Vulnerable') return '#d97706';
    return '#008751';
  }
  if (mode === 'zone') {
    if (lga.zone.includes('Daura')) return '#0284c7';
    if (lga.zone.includes('Central')) return '#7c3aed';
    return '#008751';
  }
  if (lga.key_projects.length >= 4) return '#008751';
  if (lga.key_projects.length === 3) return '#0284c7';
  return '#64748b';
}

export const KatsinaMapboxMap: React.FC<KatsinaMapboxMapProps> = ({
  selectedLga,
  onSelectLga,
  colorMode,
}) => {
  const { isDark } = useTheme();
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined;

  // Initialize Mapbox-compatible WebGL map strictly locked to Katsina State
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    const map = new maplibregl.Map({
      container,
      style: buildMapStyle(isDark, mapboxToken),
      center: [7.68, 12.22],
      zoom: 7.45,
      minZoom: 6.9,
      maxZoom: 13.5,
      pitch: 22,
      maxBounds: KATSINA_BOUNDS,
      attributionControl: { compact: true },
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');

    map.on('load', () => {
      // 1. Outside-Katsina dimming mask so ONLY Katsina State stays vivid
      map.addSource('outside-mask', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'Polygon',
            coordinates: [WORLD_OUTER_RING, KATSINA_RING],
          },
        },
      });
      map.addLayer({
        id: 'outside-mask-fill',
        type: 'fill',
        source: 'outside-mask',
        paint: {
          'fill-color': isDark ? '#020a07' : '#e6efe9',
          'fill-opacity': isDark ? 0.78 : 0.72,
        },
      });

      // 2. Katsina State official Nigerian Green perimeter glow
      map.addSource('katsina-boundary', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'Polygon',
            coordinates: [KATSINA_RING],
          },
        },
      });
      map.addLayer({
        id: 'katsina-fill-tint',
        type: 'fill',
        source: 'katsina-boundary',
        paint: {
          'fill-color': '#008751',
          'fill-opacity': isDark ? 0.12 : 0.06,
        },
      });
      map.addLayer({
        id: 'katsina-outline',
        type: 'line',
        source: 'katsina-boundary',
        paint: {
          'line-color': isDark ? '#10b981' : '#008751',
          'line-width': 3,
        },
      });

      // 3. Rugu Forest Western Frontline Security Corridor overlay
      map.addSource('rugu-frontline', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'Polygon',
            coordinates: [RUGU_BELT_RING],
          },
        },
      });
      map.addLayer({
        id: 'rugu-fill',
        type: 'fill',
        source: 'rugu-frontline',
        paint: {
          'fill-color': '#dc2626',
          'fill-opacity': isDark ? 0.18 : 0.12,
        },
      });
      map.addLayer({
        id: 'rugu-line',
        type: 'line',
        source: 'rugu-frontline',
        paint: {
          'line-color': '#dc2626',
          'line-width': 1.8,
          'line-dasharray': [4, 3],
        },
      });

      setMapReady(true);
    });

    mapRef.current = map;

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      popupRef.current?.remove();
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, [isDark, mapboxToken]);

  // Render interactive 34-LGA markers whenever colorMode, selectedLga, or mapReady changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    LEDGER_DATA.lgas.forEach((lga) => {
      const isSelected = selectedLga.name === lga.name;
      const color = getMarkerColor(lga, colorMode);
      const size = isSelected ? 22 : lga.name === 'Katsina' || lga.name === 'Daura' || lga.name === 'Funtua' ? 18 : 14;

      const el = document.createElement('button');
      el.type = 'button';
      el.setAttribute('aria-label', `${lga.name} LGA`);
      el.style.position = 'relative';
      el.style.display = 'flex';
      el.style.flexDirection = 'column';
      el.style.alignItems = 'center';
      el.style.cursor = 'pointer';
      el.style.background = 'transparent';
      el.style.border = 'none';
      el.style.padding = '0';

      const dotWrap = document.createElement('div');
      dotWrap.style.position = 'relative';
      dotWrap.style.width = `${size}px`;
      dotWrap.style.height = `${size}px`;
      dotWrap.style.display = 'flex';
      dotWrap.style.alignItems = 'center';
      dotWrap.style.justifyContent = 'center';

      if (lga.security_tier === 'Frontline' || isSelected) {
        const ring = document.createElement('span');
        ring.style.position = 'absolute';
        ring.style.inset = '-6px';
        ring.style.borderRadius = '9999px';
        ring.style.border = `2px solid ${isSelected ? '#008751' : '#dc2626'}`;
        ring.className = 'animate-pulse-ring';
        dotWrap.appendChild(ring);
      }

      const dot = document.createElement('span');
      dot.style.width = `${size}px`;
      dot.style.height = `${size}px`;
      dot.style.borderRadius = '9999px';
      dot.style.backgroundColor = color;
      dot.style.border = isSelected ? '3px solid #ffffff' : '2px solid #ffffff';
      dot.style.boxShadow = isSelected
        ? '0 0 0 3px rgba(0,135,81,0.55), 0 4px 14px rgba(0,0,0,0.45)'
        : '0 2px 6px rgba(0,0,0,0.35)';
      dotWrap.appendChild(dot);
      el.appendChild(dotWrap);

      const lbl = document.createElement('span');
      lbl.textContent = lga.name;
      lbl.style.marginTop = '2px';
      lbl.style.fontSize = isSelected ? '11px' : '9.5px';
      lbl.style.fontWeight = isSelected || lga.name === 'Katsina' ? '800' : '700';
      lbl.style.padding = '1px 5px';
      lbl.style.borderRadius = '6px';
      lbl.style.whiteSpace = 'nowrap';
      lbl.style.color = isSelected ? '#ffffff' : isDark ? '#ecfdf5' : '#052e1b';
      lbl.style.backgroundColor = isSelected
        ? '#008751'
        : isDark
          ? 'rgba(4, 18, 12, 0.82)'
          : 'rgba(255, 255, 255, 0.88)';
      lbl.style.boxShadow = '0 1px 4px rgba(0,0,0,0.18)';
      el.appendChild(lbl);

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        haptics.select();
        onSelectLga(lga);
        map.flyTo({
          center: [lga.lng, lga.lat],
          zoom: 9.8,
          pitch: 36,
          duration: 850,
        });

        popupRef.current?.remove();
        popupRef.current = new maplibregl.Popup({ offset: 18, closeButton: true })
          .setLngLat([lga.lng, lga.lat])
          .setHTML(
            `<div style="min-width:190px">
              <div style="font-size:10px;font-weight:700;color:#008751;text-transform:uppercase">${lga.zone}</div>
              <div style="font-size:14px;font-weight:800;margin-top:2px">${lga.name} LGA</div>
              <div style="font-size:11px;margin-top:4px">
                <strong>38-Mo FAAC:</strong> ₦${lga.cum_38m_net_bn.toFixed(2)}B<br/>
                <strong>Avg (25–26):</strong> ₦${lga.avg_monthly_25_26_m}M / mo<br/>
                <strong>Wards:</strong> ${lga.wards} · <strong>Tier:</strong> ${lga.security_tier}
              </div>
            </div>`
          )
          .addTo(map);
      });

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([lga.lng, lga.lat])
        .addTo(map);
      markersRef.current.push(marker);
    });
  }, [colorMode, selectedLga, mapReady, isDark, onSelectLga]);

  const flyToZone = (cam: (typeof ZONE_CAMERAS)[number]) => {
    haptics.tap();
    popupRef.current?.remove();
    mapRef.current?.flyTo({
      center: cam.center,
      zoom: cam.zoom,
      pitch: cam.pitch,
      duration: 900,
    });
  };

  return (
    <div className="space-y-2.5">
      {/* Quick Native Fly-To Zone Pills (Touch-Friendly Horizontal Rail) */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-emerald-300/70">
          <Compass className="h-3.5 w-3.5 text-[#008751] dark:text-emerald-400" /> Fly to:
        </span>
        {ZONE_CAMERAS.map((cam) => (
          <button
            key={cam.id}
            type="button"
            onClick={() => flyToZone(cam)}
            className="touch-press shrink-0 rounded-full border border-emerald-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-emerald-950 shadow-xs hover:border-[#008751] hover:bg-emerald-50 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-100 dark:hover:bg-emerald-900"
          >
            {cam.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            haptics.select();
            mapRef.current?.flyTo({
              center: [selectedLga.lng, selectedLga.lat],
              zoom: 10.2,
              pitch: 38,
              duration: 850,
            });
          }}
          className="touch-press inline-flex shrink-0 items-center gap-1 rounded-full bg-[#008751] px-3 py-1.5 text-[11px] font-semibold text-white shadow-xs hover:bg-[#006b3f]"
        >
          <LocateFixed className="h-3 w-3" /> Center {selectedLga.name}
        </button>
      </div>

      {/* Live WebGL Map Container Strictly Locked to Katsina State */}
      <div className="relative overflow-hidden rounded-2xl border border-emerald-200 shadow-inner dark:border-emerald-800/60">
        <div ref={mapContainerRef} className="h-[430px] w-full sm:h-[500px]" />

        {/* Subtle Mapbox / Katsina-Lock Badge */}
        <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#008751] px-2.5 py-1 text-[10px] font-bold text-white shadow-md">
            <Layers className="h-3 w-3" /> Katsina State Locked · 34 LGAs
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-600/90 px-2.5 py-1 text-[10px] font-bold text-white shadow-md">
            <ShieldAlert className="h-3 w-3" /> Red Dashed = Rugu Frontline
          </span>
        </div>
      </div>

      {/* Legend Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-100 bg-emerald-50/60 px-3.5 py-2 text-[11px] text-slate-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
        {colorMode === 'faac' && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#008751]" /> ≥₦18B</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-cyan-600" /> ₦16–18B</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-blue-600" /> ₦15–16B</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-indigo-500" /> &lt;₦15B</span>
          </div>
        )}
        {colorMode === 'security' && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-rose-600" /> Frontline (8 — pulsing)</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-600" /> Adjacent (9)</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#008751]" /> Non-Frontline (17)</span>
          </div>
        )}
        {colorMode === 'zone' && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-sky-600" /> Daura (12)</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-violet-600" /> Katsina Central (11)</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#008751]" /> Funtua (11)</span>
          </div>
        )}
        {colorMode === 'projects' && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#008751]" /> 4+ Named Programs</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-sky-600" /> 3 Programs</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-slate-500" /> 2 Baseline</span>
          </div>
        )}
        <span className="text-[10px] text-slate-500 dark:text-emerald-300/70">
          {mapboxToken ? 'Mapbox GL Live Tiles' : 'Mapbox-Compatible WebGL Engine (MapLibre + OpenStreetMap/CARTO)'}
        </span>
      </div>
    </div>
  );
};
