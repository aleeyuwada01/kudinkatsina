import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { ensureMapLibreWorker } from '../utils/maplibreSetup';
import { Compass, Grid, Layers, LocateFixed, ShieldAlert } from 'lucide-react';
import { LEDGER_DATA } from '../data/ledgerData';
import { useTheme } from './ThemeContext';
import { haptics } from '../utils/haptics';

type LgaItem = (typeof LEDGER_DATA.lgas)[number];
type MapColorMode = 'faac' | 'security' | 'zone' | 'projects';

interface KatsinaMapboxMapProps {
  selectedLga: LgaItem;
  onSelectLga: (lga: LgaItem) => void;
  colorMode: MapColorMode;
  compact?: boolean;
}

const WORLD_OUTER_RING: [number, number][] = [
  [-20, -20],
  [40, -20],
  [40, 40],
  [-20, 40],
  [-20, -20],
];

const KATSINA_BOUNDS: [[number, number], [number, number]] = [
  [6.35, 10.75],
  [9.45, 13.72],
];

// Key hubs that display floating Orion dark-pill data badges (like Chicago / Berlin / Giza in Orion UI)
const FEATURED_PILL_LGAS = new Set([
  'Katsina',
  'Daura',
  'Funtua',
  'Malumfashi',
  'Kankara',
  'Jibia',
  'Batsari',
  'Dutsin-Ma',
]);

const ZONE_CAMERAS = [
  { id: 'all', label: 'All Katsina', center: [7.82, 12.24] as [number, number], zoom: 7.35, pitch: 24 },
  { id: 'daura', label: 'Daura Zone', center: [8.26, 12.88] as [number, number], zoom: 8.85, pitch: 34 },
  { id: 'central', label: 'Katsina Central', center: [7.62, 12.74] as [number, number], zoom: 8.85, pitch: 34 },
  { id: 'funtua', label: 'Funtua Zone', center: [7.36, 11.66] as [number, number], zoom: 8.85, pitch: 34 },
  { id: 'frontline', label: 'Frontline Belt', center: [7.26, 12.16] as [number, number], zoom: 8.15, pitch: 36 },
] as const;

function buildMapStyle(isDark: boolean, mapboxToken?: string): maplibregl.StyleSpecification {
  const tileUrl = mapboxToken
    ? `https://api.mapbox.com/styles/v1/mapbox/${isDark ? 'dark-v11' : 'light-v11'}/tiles/256/{z}/{x}/{y}@2x?access_token=${mapboxToken}`
    : isDark
      ? 'https://a.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}@2x.png'
      : 'https://a.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}@2x.png';

  return {
    version: 8,
    sources: {
      basemap: {
        type: 'raster',
        tiles: [tileUrl],
        tileSize: 256,
        attribution: mapboxToken ? '© Mapbox © OpenStreetMap' : '© OpenStreetMap © CARTO · geoBoundaries ADM1/ADM2',
      },
    },
    layers: [
      {
        id: 'basemap-layer',
        type: 'raster',
        source: 'basemap',
        minzoom: 0,
        maxzoom: 19,
        paint: {
          'raster-opacity': isDark ? 0.58 : 0.72,
          'raster-saturation': isDark ? -0.45 : -0.25,
        },
      },
    ],
  };
}

function getMarkerAccent(lga: LgaItem, mode: MapColorMode): string {
  if (mode === 'faac') {
    if (lga.cum_38m_net_bn >= 18.0) return '#ff477e';
    if (lga.cum_38m_net_bn >= 16.5) return '#10f5a8';
    if (lga.cum_38m_net_bn >= 15.2) return '#00e5ff';
    return '#8676ff';
  }
  if (mode === 'security') {
    if (lga.security_tier === 'Frontline') return '#ff3b6b';
    if (lga.security_tier === 'Adjacent / Vulnerable') return '#ff9f43';
    return '#8676ff';
  }
  if (mode === 'zone') {
    if (lga.zone.includes('Daura')) return '#00e5ff';
    if (lga.zone.includes('Central')) return '#8676ff';
    return '#10f5a8';
  }
  if (lga.key_projects.length >= 4) return '#10f5a8';
  if (lga.key_projects.length === 3) return '#00e5ff';
  return '#8676ff';
}

function getHexColorExpression(mode: MapColorMode, isDark: boolean): maplibregl.ExpressionSpecification {
  if (mode === 'faac') {
    return [
      'interpolate',
      ['linear'],
      ['get', 'faac_bn'],
      13.0,
      isDark ? '#252669' : '#b7b9f5',
      15.0,
      isDark ? '#5847d8' : '#7b6df6',
      16.5,
      isDark ? '#00b8ff' : '#0ea5e9',
      17.8,
      isDark ? '#10f5a8' : '#00a862',
      19.8,
      '#ff477e',
    ];
  }
  if (mode === 'security') {
    return [
      'match',
      ['get', 'security_tier'],
      'Frontline',
      '#ff3366',
      'Adjacent / Vulnerable',
      '#ff9f43',
      isDark ? '#2f3278' : '#8b95f6',
    ];
  }
  if (mode === 'zone') {
    return [
      'case',
      ['in', 'Daura', ['get', 'zone']],
      isDark ? '#00c8ff' : '#0284c7',
      ['in', 'Central', ['get', 'zone']],
      isDark ? '#8676ff' : '#6c5ce7',
      isDark ? '#10f5a8' : '#008751',
    ];
  }
  return [
    'step',
    ['get', 'projects_count'],
    isDark ? '#34357a' : '#a5b4fc',
    3,
    isDark ? '#00c8ff' : '#0284c7',
    4,
    isDark ? '#10f5a8' : '#008751',
  ];
}

export const KatsinaMapboxMap: React.FC<KatsinaMapboxMapProps> = ({
  selectedLga,
  onSelectLga,
  colorMode,
  compact = false,
}) => {
  const { isDark } = useTheme();
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [showHexMatrix, setShowHexMatrix] = useState(true);
  const [showLgaBorders, setShowLgaBorders] = useState(true);
  const [hoveredLgaName, setHoveredLgaName] = useState<string | null>(null);

  const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined;

  const monthlyPulse = useMemo(() => {
    const series = LEDGER_DATA.lga_monthly_series;
    const maxGross = Math.max(...series.map((m) => m.gross_bn), 1);
    return series.map((m) => ({
      label: m.label,
      gross: m.gross_bn,
      pct: Math.max(18, Math.round((m.gross_bn / maxGross) * 100)),
    }));
  }, []);

  // Initialize Mapbox/MapLibre GL locked to REAL Katsina State borders + 34 LGA borders + 430 Orion hex cells
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    let cancelled = false;
    ensureMapLibreWorker();
    const map = new maplibregl.Map({
      container,
      style: buildMapStyle(isDark, mapboxToken),
      center: [7.82, 12.24],
      zoom: compact ? 7.15 : 7.4,
      minZoom: 6.7,
      maxZoom: 13.5,
      pitch: 24,
      maxBounds: KATSINA_BOUNDS,
      attributionControl: { compact: true },
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');

    map.on('load', async () => {
      try {
        const [stateRes, lgasRes, hexRes] = await Promise.all([
          fetch('/data/katsina_state_border.geojson'),
          fetch('/data/katsina_lgas_34.geojson'),
          fetch('/data/katsina_hex_matrix.geojson'),
        ]);
        if (cancelled) return;

        const stateGeo = await stateRes.json();
        const lgasGeo = await lgasRes.json();
        const hexGeo = await hexRes.json();
        if (cancelled) return;

        // 1. Exact outside-Katsina dimming mask using REAL Katsina ADM1 perimeter ring
        const stateRing = stateGeo.features?.[0]?.geometry?.coordinates?.[0];
        if (Array.isArray(stateRing)) {
          map.addSource('outside-mask', {
            type: 'geojson',
            data: {
              type: 'Feature',
              properties: {},
              geometry: {
                type: 'Polygon',
                coordinates: [WORLD_OUTER_RING, stateRing],
              },
            },
          });
          map.addLayer({
            id: 'outside-mask-fill',
            type: 'fill',
            source: 'outside-mask',
            paint: {
              'fill-color': isDark ? '#060612' : '#e6ebf8',
              'fill-opacity': isDark ? 0.88 : 0.84,
            },
          });
        }

        // 2. Real Katsina State base fill
        map.addSource('katsina-state', { type: 'geojson', data: stateGeo });
        map.addLayer({
          id: 'katsina-state-base',
          type: 'fill',
          source: 'katsina-state',
          paint: {
            'fill-color': isDark ? '#12122e' : '#dfe6ff',
            'fill-opacity': isDark ? 0.72 : 0.45,
          },
        });

        // 3. Orion Luminous Hex-Dot Matrix (430 honeycomb cells clipped strictly inside Katsina!)
        map.addSource('katsina-hex', { type: 'geojson', data: hexGeo });
        map.addLayer({
          id: 'katsina-hex-fill',
          type: 'fill',
          source: 'katsina-hex',
          paint: {
            'fill-color': getHexColorExpression(colorMode, isDark),
            'fill-opacity': isDark ? 0.76 : 0.68,
          },
        });
        map.addLayer({
          id: 'katsina-hex-outline',
          type: 'line',
          source: 'katsina-hex',
          paint: {
            'line-color': isDark ? '#070716' : '#f4f6ff',
            'line-width': 1.2,
            'line-opacity': 0.88,
          },
        });

        // 4. All 34 Real Katsina LGA Border Polygons (interactive fill + crisp borders + active highlight)
        map.addSource('katsina-lgas', { type: 'geojson', data: lgasGeo });
        map.addLayer({
          id: 'lga-hit-fill',
          type: 'fill',
          source: 'katsina-lgas',
          paint: {
            'fill-color': isDark ? '#8676ff' : '#6c5ce7',
            'fill-opacity': 0.01,
          },
        });
        map.addLayer({
          id: 'lga-selected-fill',
          type: 'fill',
          source: 'katsina-lgas',
          filter: ['==', ['get', 'name'], selectedLga.name],
          paint: {
            'fill-color': isDark ? '#00e5ff' : '#008751',
            'fill-opacity': isDark ? 0.22 : 0.18,
          },
        });
        map.addLayer({
          id: 'lga-borders-line',
          type: 'line',
          source: 'katsina-lgas',
          paint: {
            'line-color': isDark ? 'rgba(199, 210, 254, 0.52)' : 'rgba(67, 56, 202, 0.48)',
            'line-width': 1.35,
          },
        });
        map.addLayer({
          id: 'lga-selected-outline',
          type: 'line',
          source: 'katsina-lgas',
          filter: ['==', ['get', 'name'], selectedLga.name],
          paint: {
            'line-color': isDark ? '#10f5a8' : '#008751',
            'line-width': 3.2,
          },
        });

        // 5. Triple-Layer Glowing Katsina State Outer Border (Niger, Zamfara, Kaduna, Kano, Jigawa perimeter)
        map.addLayer({
          id: 'katsina-state-glow',
          type: 'line',
          source: 'katsina-state',
          paint: {
            'line-color': isDark ? '#8676ff' : '#6c5ce7',
            'line-width': 9,
            'line-blur': 6,
            'line-opacity': isDark ? 0.58 : 0.35,
          },
        });
        map.addLayer({
          id: 'katsina-state-border',
          type: 'line',
          source: 'katsina-state',
          paint: {
            'line-color': isDark ? '#00e5ff' : '#008751',
            'line-width': 2.8,
          },
        });

        // Interactive LGA Polygon Click & Hover
        map.on('mousemove', 'lga-hit-fill', (e) => {
          map.getCanvas().style.cursor = 'pointer';
          const name = e.features?.[0]?.properties?.name as string | undefined;
          if (name) setHoveredLgaName(name);
        });
        map.on('mouseleave', 'lga-hit-fill', () => {
          map.getCanvas().style.cursor = '';
          setHoveredLgaName(null);
        });
        map.on('click', 'lga-hit-fill', (e) => {
          const name = e.features?.[0]?.properties?.name as string | undefined;
          if (!name) return;
          const match = LEDGER_DATA.lgas.find((l) => l.name === name);
          if (!match) return;
          haptics.select();
          onSelectLga(match);
          map.flyTo({ center: [match.lng, match.lat], zoom: 9.4, pitch: 34, duration: 800 });
        });

        setMapReady(true);
      } catch {
        setMapReady(true);
      }
    });

    mapRef.current = map;

    return () => {
      cancelled = true;
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      popupRef.current?.remove();
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDark, mapboxToken, compact]);

  // Dynamically update hex color mode, layer visibility & selected LGA outline without recreating map
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    if (map.getLayer('katsina-hex-fill')) {
      map.setPaintProperty('katsina-hex-fill', 'fill-color', getHexColorExpression(colorMode, isDark));
      map.setLayoutProperty('katsina-hex-fill', 'visibility', showHexMatrix ? 'visible' : 'none');
    }
    if (map.getLayer('katsina-hex-outline')) {
      map.setLayoutProperty('katsina-hex-outline', 'visibility', showHexMatrix ? 'visible' : 'none');
    }
    if (map.getLayer('lga-borders-line')) {
      map.setLayoutProperty('lga-borders-line', 'visibility', showLgaBorders ? 'visible' : 'none');
    }
    if (map.getLayer('lga-selected-fill')) {
      map.setFilter('lga-selected-fill', ['==', ['get', 'name'], selectedLga.name]);
    }
    if (map.getLayer('lga-selected-outline')) {
      map.setFilter('lga-selected-outline', ['==', ['get', 'name'], selectedLga.name]);
    }
  }, [colorMode, isDark, mapReady, showHexMatrix, showLgaBorders, selectedLga]);

  // Render Orion Floating Dark-Pill Callouts (Image #1 style!) for hub + selected LGAs, crisp dots for others
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    LEDGER_DATA.lgas.forEach((lga) => {
      const isSelected = selectedLga.name === lga.name;
      const isPillHub = isSelected || FEATURED_PILL_LGAS.has(lga.name);
      const accent = getMarkerAccent(lga, colorMode);

      const el = document.createElement('button');
      el.type = 'button';
      el.setAttribute('aria-label', `${lga.name} LGA`);
      el.style.cursor = 'pointer';
      el.style.background = 'transparent';
      el.style.border = 'none';
      el.style.padding = '0';

      if (isPillHub) {
        // Orion Dark Floating Pill Badge (like Chicago 98,320,300 / Berlin / Giza in Image #1)
        const pill = document.createElement('div');
        pill.style.display = 'inline-flex';
        pill.style.alignItems = 'center';
        pill.style.gap = '7px';
        pill.style.padding = isSelected ? '5px 10px 5px 6px' : '4px 8px 4px 5px';
        pill.style.borderRadius = '12px';
        pill.style.background = isDark
          ? isSelected
            ? 'rgba(13, 14, 38, 0.96)'
            : 'rgba(10, 10, 26, 0.88)'
          : isSelected
            ? '#17173b'
            : 'rgba(255, 255, 255, 0.95)';
        pill.style.border = isSelected
          ? `1.5px solid ${accent}`
          : isDark
            ? '1px solid rgba(134, 118, 255, 0.32)'
            : '1px solid rgba(108, 92, 231, 0.25)';
        pill.style.boxShadow = isSelected
          ? `0 0 0 3px ${accent}40, 0 12px 28px rgba(0,0,0,0.55)`
          : '0 8px 20px rgba(8, 8, 28, 0.38)';
        pill.style.backdropFilter = 'blur(8px)';

        const badgeBox = document.createElement('span');
        badgeBox.style.width = isSelected ? '22px' : '18px';
        badgeBox.style.height = isSelected ? '22px' : '18px';
        badgeBox.style.borderRadius = '7px';
        badgeBox.style.backgroundColor = accent;
        badgeBox.style.display = 'inline-flex';
        badgeBox.style.alignItems = 'center';
        badgeBox.style.justifyContent = 'center';
        badgeBox.style.color = '#070713';
        badgeBox.style.fontSize = '9px';
        badgeBox.style.fontWeight = '800';
        badgeBox.textContent = lga.name.slice(0, 2).toUpperCase();

        const txtWrap = document.createElement('div');
        txtWrap.style.textAlign = 'left';
        txtWrap.style.lineHeight = '1.15';

        const nameRow = document.createElement('div');
        nameRow.textContent = lga.name;
        nameRow.style.fontSize = '9px';
        nameRow.style.fontWeight = '700';
        nameRow.style.color = isDark || isSelected ? '#a5b4fc' : '#646894';

        const valRow = document.createElement('div');
        valRow.textContent = `₦${lga.cum_38m_net_bn.toFixed(1)}B`;
        valRow.style.fontSize = isSelected ? '11.5px' : '10.5px';
        valRow.style.fontWeight = '800';
        valRow.style.fontFamily = '"IBM Plex Mono", monospace';
        valRow.style.color = isDark || isSelected ? '#ffffff' : '#17173b';

        txtWrap.appendChild(nameRow);
        txtWrap.appendChild(valRow);
        pill.appendChild(badgeBox);
        pill.appendChild(txtWrap);
        el.appendChild(pill);
      } else {
        // Subtle glowing node for remaining LGAs (clickable, never clutters the hex canvas)
        const dotWrap = document.createElement('div');
        dotWrap.style.position = 'relative';
        dotWrap.style.width = '11px';
        dotWrap.style.height = '11px';
        dotWrap.style.display = 'flex';
        dotWrap.style.alignItems = 'center';
        dotWrap.style.justifyContent = 'center';
        dotWrap.title = `${lga.name} LGA — ₦${lga.cum_38m_net_bn.toFixed(2)}B (₦${lga.avg_monthly_25_26_m}M/mo)`;

        if (lga.security_tier === 'Frontline') {
          const ring = document.createElement('span');
          ring.style.position = 'absolute';
          ring.style.inset = '-4px';
          ring.style.borderRadius = '9999px';
          ring.style.border = '1.5px solid #ff3366';
          ring.className = 'animate-pulse-ring';
          dotWrap.appendChild(ring);
        }

        const dot = document.createElement('span');
        dot.style.width = '9px';
        dot.style.height = '9px';
        dot.style.borderRadius = '9999px';
        dot.style.backgroundColor = accent;
        dot.style.border = '1.5px solid #ffffff';
        dot.style.boxShadow = `0 0 10px ${accent}`;
        dotWrap.appendChild(dot);
        el.appendChild(dotWrap);
      }

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        haptics.select();
        onSelectLga(lga);
        map.flyTo({
          center: [lga.lng, lga.lat],
          zoom: 9.6,
          pitch: 36,
          duration: 850,
        });

        popupRef.current?.remove();
        popupRef.current = new maplibregl.Popup({ offset: 18, closeButton: true })
          .setLngLat([lga.lng, lga.lat])
          .setHTML(
            `<div style="min-width:205px">
              <div style="font-size:10px;font-weight:700;color:#8676ff;text-transform:uppercase;letter-spacing:0.06em">${lga.zone} · ${lga.wards} Wards</div>
              <div style="font-size:15px;font-weight:800;margin-top:2px">${lga.name} LGA</div>
              <div style="font-size:11.5px;margin-top:6px;line-height:1.55">
                <strong>38-Mo FAAC:</strong> <span style="color:#10f5a8;font-weight:800">₦${lga.cum_38m_net_bn.toFixed(2)}B</span><br/>
                <strong>Avg (25–26):</strong> ₦${lga.avg_monthly_25_26_m}M / month<br/>
                <strong>Security Tier:</strong> ${lga.security_tier}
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
      {/* Quick Native Fly-To Zone Pills + Orion Layer Toggles */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-slate-500 dark:text-indigo-300/75">
            <Compass className="h-3.5 w-3.5 text-[#6c5ce7] dark:text-[#00e5ff]" /> Fly to:
          </span>
          {ZONE_CAMERAS.map((cam) => (
            <button
              key={cam.id}
              type="button"
              onClick={() => flyToZone(cam)}
              className="touch-press shrink-0 rounded-full border border-indigo-200 bg-white px-3 py-1 text-[11px] font-bold text-slate-800 shadow-xs hover:border-[#8676ff] dark:border-indigo-500/25 dark:bg-[#161922] dark:text-indigo-100 dark:hover:border-[#00e5ff]"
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
                zoom: 9.8,
                pitch: 36,
                duration: 850,
              });
            }}
            className="touch-press inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-[#8676ff] to-[#00b4d8] px-3 py-1 text-[11px] font-bold text-white shadow-sm"
          >
            <LocateFixed className="h-3 w-3" /> {selectedLga.name}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              haptics.tap();
              setShowHexMatrix((v) => !v);
            }}
            className={`touch-press inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] font-bold transition ${
              showHexMatrix
                ? 'border-[#8676ff]/50 bg-[#8676ff]/15 text-[#5b4ce2] dark:text-[#00e5ff]'
                : 'border-indigo-200/70 bg-white text-slate-500 dark:border-white/10 dark:bg-[#14171f] dark:text-indigo-300/60'
            }`}
          >
            <Grid className="h-3 w-3" />
            <span>Hex Matrix</span>
          </button>
          <button
            type="button"
            onClick={() => {
              haptics.tap();
              setShowLgaBorders((v) => !v);
            }}
            className={`touch-press inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] font-bold transition ${
              showLgaBorders
                ? 'border-emerald-500/50 bg-emerald-500/15 text-[#006b3f] dark:text-[#10f5a8]'
                : 'border-indigo-200/70 bg-white text-slate-500 dark:border-white/10 dark:bg-[#14171f] dark:text-indigo-300/60'
            }`}
          >
            <Layers className="h-3 w-3" />
            <span>34 Borders</span>
          </button>
        </div>
      </div>

      {/* Live WebGL Orion Katsina Map Container */}
      <div className="relative overflow-hidden rounded-3xl border border-indigo-300/40 bg-[#060612] shadow-2xl dark:border-indigo-500/30">
        <div
          ref={mapContainerRef}
          className={compact ? 'h-[370px] w-full sm:h-[430px]' : 'h-[450px] w-full sm:h-[540px]'}
        />

        {/* Top-Left Live GeoJSON Telemetry Pills */}
        <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-[#08081c]/90 px-3 py-1 text-[10px] font-bold text-cyan-200 shadow-lg backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-[#10f5a8] shadow-[0_0_8px_#10f5a8]" />
            Real Katsina ADM1 &amp; 34-LGA Borders · 430 Hex Cells
          </span>
          {hoveredLgaName && (
            <span className="inline-flex items-center gap-1 rounded-full border border-violet-400/40 bg-[#141436]/92 px-2.5 py-1 text-[10.5px] font-extrabold text-white shadow-lg backdrop-blur-md">
              Hover: {hoveredLgaName} LGA
            </span>
          )}
        </div>

        {/* Orion Bottom 31-Month FAAC Equalizer Scrubber Strip (inspired by bottom bar of Image #1!) */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 hidden rounded-2xl border border-indigo-400/25 bg-[#08081a]/88 px-3.5 py-2 backdrop-blur-md sm:block">
          <div className="mb-1 flex items-center justify-between text-[9.5px] font-bold uppercase tracking-wider text-indigo-200/80">
            <span>31-Month 34-LGA FAAC Pulse (Jan 2024 → Jul 2026)</span>
            <span className="font-mono-num text-[#10f5a8]">Peak ₦20.6B · Active: {selectedLga.name} (₦{selectedLga.cum_38m_net_bn.toFixed(2)}B)</span>
          </div>
          <div className="flex h-6 items-end gap-[3px]">
            {monthlyPulse.map((m, idx) => (
              <div
                key={m.label}
                title={`${m.label}: ₦${m.gross.toFixed(2)}B`}
                className="flex-1 rounded-t-sm"
                style={{
                  height: `${m.pct}%`,
                  background:
                    idx >= 24
                      ? 'linear-gradient(180deg, #10f5a8 0%, #00e5ff 100%)'
                      : idx >= 12
                        ? 'linear-gradient(180deg, #00e5ff 0%, #8676ff 100%)'
                        : 'rgba(134, 118, 255, 0.45)',
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Orion Map Legend Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200/60 bg-white/85 px-3.5 py-2 text-[11px] font-semibold text-slate-700 dark:border-indigo-500/20 dark:bg-[#14171f] dark:text-indigo-200">
        {colorMode === 'faac' && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#ff477e]" /> ≥₦18B Hotspot</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#10f5a8]" /> ₦16.5–18B</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#00e5ff]" /> ₦15–16.5B</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#8676ff]" /> &lt;₦15B</span>
          </div>
        )}
        {colorMode === 'security' && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#ff3366]" /> Frontline (8 — pulsing)</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#ff9f43]" /> Adjacent (9)</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#8676ff]" /> Lower-Incidence (17)</span>
          </div>
        )}
        {colorMode === 'zone' && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#00e5ff]" /> Daura Zone (12)</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#8676ff]" /> Katsina Central (11)</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#10f5a8]" /> Funtua Zone (11)</span>
          </div>
        )}
        {colorMode === 'projects' && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#10f5a8]" /> 4+ Tracked Programs</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#00e5ff]" /> 3 Programs</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#8676ff]" /> 2 Baseline</span>
          </div>
        )}
        <span className="inline-flex items-center gap-1 text-[10px] text-slate-500 dark:text-indigo-300/70">
          <ShieldAlert className="h-3 w-3 text-[#ff477e]" />
          {mapboxToken ? 'Mapbox GL Live Tiles + geoBoundaries ADM2' : 'MapLibre WebGL + Official geoBoundaries ADM1/ADM2'}
        </span>
      </div>
    </div>
  );
};
