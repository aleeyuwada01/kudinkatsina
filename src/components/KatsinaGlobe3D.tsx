import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { ensureMapLibreWorker } from '../utils/maplibreSetup';
import {
  Compass,
  Globe2,
  Layers,
  LocateFixed,
  MapPin,
  Minus,
  Pause,
  Play,
  Plus,
  ShieldAlert,
} from 'lucide-react';
import { LEDGER_DATA } from '../data/ledgerData';
import { useTheme } from './ThemeContext';
import { haptics } from '../utils/haptics';

type LgaItem = (typeof LEDGER_DATA.lgas)[number];
type GlobeLens = 'faac' | 'security' | 'zone';
type CameraPresetId = 'katsina' | 'lgaZoom' | 'nigeria' | 'planet';

interface KatsinaGlobe3DProps {
  selectedLga?: LgaItem;
  onSelectLga?: (lga: LgaItem) => void;
  onOpenFullMap?: () => void;
}

const CAMERA_PRESETS: Record<
  CameraPresetId,
  {
    label: string;
    shortLabel: string;
    center: [number, number];
    zoom: number;
    pitch: number;
    bearing: number;
  }
> = {
  katsina: {
    label: 'Katsina 3D',
    shortLabel: 'Katsina',
    center: [7.78, 12.24],
    zoom: 7.05,
    pitch: 46,
    bearing: -10,
  },
  lgaZoom: {
    label: '34-LGA Relief',
    shortLabel: '34 LGAs',
    center: [7.70, 12.34],
    zoom: 7.85,
    pitch: 56,
    bearing: -16,
  },
  nigeria: {
    label: 'Abuja FAAC Arc',
    shortLabel: 'Abuja Arc',
    center: [7.65, 10.95],
    zoom: 5.05,
    pitch: 44,
    bearing: 4,
  },
  planet: {
    label: 'Planet 3D',
    shortLabel: 'Planet',
    center: [9.0, 11.5],
    zoom: 2.35,
    pitch: 20,
    bearing: 0,
  },
};

function getLgaMetricLabel(name: string, fallback: string): string {
  const found = LEDGER_DATA.lgas.find((l) => l.name.toLowerCase() === name.toLowerCase());
  return found ? `₦${found.cum_38m_net_bn.toFixed(2)}B` : fallback;
}

// Zoom-tiered, directionally offset cartographic anchors (zero overlaps at every zoom level!)
const STRATEGIC_HUBS: Array<{
  id: string;
  name: string;
  metric: string;
  lng: number;
  lat: number;
  accent: string;
  anchor: maplibregl.PositionAnchor;
  offset: [number, number];
  minZoom: number;
  maxZoom: number;
  flyZoom: number;
}> = [
  // Planet & Abuja Arc overview beacon (shown when zoomed out < 6.1 so Katsina polygon stays clean & unobstructed)
  {
    id: 'katsina-state-beacon',
    name: 'Katsina State',
    metric: '₦2.09T Inflows',
    lng: 7.78,
    lat: 12.88,
    accent: '#10f5a8',
    anchor: 'left',
    offset: [14, -4],
    minZoom: 0,
    maxZoom: 6.09,
    flyZoom: 7.05,
  },
  // Abuja FAAC origin (shown cleanly in Abuja Arc & Nigeria views: zoom 3.6 -> 6.09)
  {
    id: 'abuja',
    name: 'Abuja FAAC',
    metric: 'Treasury',
    lng: 7.3986,
    lat: 9.0765,
    accent: '#818cf8',
    anchor: 'top',
    offset: [0, 8],
    minZoom: 3.6,
    maxZoom: 6.09,
    flyZoom: 5.2,
  },
  // Detailed regional hubs (shown ONLY when zoomed right into Katsina >= 6.1, spaced directionally!)
  {
    id: 'katsina',
    name: 'Katsina',
    metric: getLgaMetricLabel('Katsina', '₦20.89B'),
    lng: 7.6018,
    lat: 12.9908,
    accent: '#10b981',
    anchor: 'bottom',
    offset: [0, -10],
    minZoom: 6.1,
    maxZoom: 15,
    flyZoom: 8.1,
  },
  {
    id: 'daura',
    name: 'Daura',
    metric: getLgaMetricLabel('Daura', '₦16.92B'),
    lng: 8.3235,
    lat: 13.0358,
    accent: '#38bdf8',
    anchor: 'left',
    offset: [12, 0],
    minZoom: 6.1,
    maxZoom: 15,
    flyZoom: 8.1,
  },
  {
    id: 'funtua',
    name: 'Funtua',
    metric: getLgaMetricLabel('Funtua', '₦18.88B'),
    lng: 7.3117,
    lat: 11.5235,
    accent: '#a78bfa',
    anchor: 'top',
    offset: [0, 10],
    minZoom: 6.1,
    maxZoom: 15,
    flyZoom: 8.1,
  },
  {
    id: 'batsari',
    name: 'Batsari',
    metric: 'Frontline',
    lng: 7.2481,
    lat: 12.7555,
    accent: '#f43f5e',
    anchor: 'right',
    offset: [-12, 4],
    minZoom: 6.1,
    maxZoom: 15,
    flyZoom: 8.1,
  },
];

/**
 * Generates a clean smooth curved arc in geographic coordinates between origin and destination.
 */
function buildCurvedArc(
  from: [number, number],
  to: [number, number],
  curveOffsetLng: number,
  steps = 48
): [number, number][] {
  const pts: [number, number][] = [];
  const midLng = (from[0] + to[0]) / 2 + curveOffsetLng;
  const midLat = (from[1] + to[1]) / 2;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    const lng = inv * inv * from[0] + 2 * inv * t * midLng + t * t * to[0];
    const lat = inv * inv * from[1] + 2 * inv * t * midLat + t * t * to[1];
    pts.push([Number(lng.toFixed(4)), Number(lat.toFixed(4))]);
  }
  return pts;
}

function buildFaacArcsGeoJson(): GeoJSON.FeatureCollection {
  const abuja: [number, number] = [7.3986, 9.0765];
  const corridors: Array<{
    name: string;
    to: [number, number];
    bend: number;
    color: string;
  }> = [
    { name: 'Abuja → Katsina Capital', to: [7.6018, 12.9908], bend: -0.42, color: '#10b981' },
    { name: 'Abuja → Daura Zone', to: [8.3235, 13.0358], bend: 0.45, color: '#38bdf8' },
    { name: 'Abuja → Funtua Zone', to: [7.3117, 11.5235], bend: -0.26, color: '#a78bfa' },
  ];

  return {
    type: 'FeatureCollection',
    features: corridors.map((c) => ({
      type: 'Feature',
      properties: { name: c.name, color: c.color },
      geometry: {
        type: 'LineString',
        coordinates: buildCurvedArc(abuja, c.to, c.bend),
      },
    })),
  };
}

function getLgaFillColor(lens: GlobeLens, isDark: boolean): maplibregl.ExpressionSpecification {
  if (lens === 'faac') {
    return [
      'interpolate',
      ['linear'],
      ['get', 'cum_38m_net_bn'],
      13.5,
      isDark ? '#1e293b' : '#cbd5e1',
      15.2,
      isDark ? '#1d4ed8' : '#60a5fa',
      16.8,
      isDark ? '#0284c7' : '#0ea5e9',
      18.2,
      isDark ? '#059669' : '#10b981',
      21.0,
      isDark ? '#10f5a8' : '#047857',
    ];
  }
  if (lens === 'security') {
    return [
      'match',
      ['get', 'security_tier'],
      'Frontline',
      '#e11d48',
      'Adjacent / Vulnerable',
      '#f59e0b',
      isDark ? '#2563eb' : '#6366f1',
    ];
  }
  return [
    'case',
    ['in', 'Daura', ['get', 'zone']],
    isDark ? '#0284c7' : '#0ea5e9',
    ['in', 'Central', ['get', 'zone']],
    isDark ? '#6366f1' : '#4f46e5',
    isDark ? '#059669' : '#10b981',
  ];
}

function getLgaExtrusionHeight(lens: GlobeLens): maplibregl.ExpressionSpecification {
  if (lens === 'security') {
    return [
      'match',
      ['get', 'security_tier'],
      'Frontline',
      19000,
      'Adjacent / Vulnerable',
      10500,
      4500,
    ];
  }
  if (lens === 'zone') {
    return [
      'interpolate',
      ['linear'],
      ['get', 'wards'],
      10,
      5500,
      12,
      12000,
      15,
      18500,
    ];
  }
  // Proportional architectural relief based on 38-month FAAC billions (₦13.4B -> ₦22.4B)
  return [
    'interpolate',
    ['linear'],
    ['get', 'cum_38m_net_bn'],
    13.4,
    3800,
    16.0,
    9500,
    18.5,
    16500,
    22.5,
    26000,
  ];
}

function buildGlobeStyle(isDark: boolean, mapboxToken?: string): maplibregl.StyleSpecification {
  const tileUrl = mapboxToken
    ? `https://api.mapbox.com/styles/v1/mapbox/${isDark ? 'dark-v11' : 'light-v11'}/tiles/256/{z}/{x}/{y}@2x?access_token=${mapboxToken}`
    : isDark
      ? 'https://a.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}@2x.png'
      : 'https://a.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}@2x.png';

  return {
    version: 8,
    projection: {
      type: 'globe',
    },
    sky: isDark
      ? {
          'sky-color': '#090a0d',
          'sky-horizon-blend': 0.45,
          'horizon-color': '#182238',
          'horizon-fog-blend': 0.55,
          'fog-color': '#0d111a',
          'fog-ground-blend': 0.35,
          'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.9, 5, 0.65, 8, 0.25],
        }
      : {
          'sky-color': '#dbe7fb',
          'sky-horizon-blend': 0.5,
          'horizon-color': '#f1f5fb',
          'horizon-fog-blend': 0.5,
          'fog-color': '#e8effa',
          'fog-ground-blend': 0.2,
          'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.85, 5, 0.55, 8, 0.2],
        },
    light: {
      anchor: 'viewport',
      color: isDark ? '#e2ecff' : '#ffffff',
      intensity: isDark ? 0.55 : 0.45,
      position: [1.25, 195, 38],
    },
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
        paint: {
          'raster-opacity': isDark ? 0.64 : 0.82,
          'raster-saturation': isDark ? -0.35 : -0.18,
          'raster-contrast': isDark ? 0.08 : 0.04,
        },
      },
    ],
  };
}

export const KatsinaGlobe3D: React.FC<KatsinaGlobe3DProps> = ({
  selectedLga,
  onSelectLga,
  onOpenFullMap,
}) => {
  const { isDark } = useTheme();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<
    Array<{ marker: maplibregl.Marker; minZoom: number; maxZoom: number }>
  >([]);
  const isInteractingRef = useRef(false);
  const autoOrbitRef = useRef(false);

  const [ready, setReady] = useState(false);
  const [lens, setLens] = useState<GlobeLens>('faac');
  const [show3DRelief, setShow3DRelief] = useState(true);
  const [activePreset, setActivePreset] = useState<CameraPresetId>('katsina');
  const [autoOrbit, setAutoOrbit] = useState(false);
  const [hoveredLga, setHoveredLga] = useState<LgaItem | null>(null);
  const [internalSelected, setInternalSelected] = useState<LgaItem>(
    () => selectedLga || LEDGER_DATA.lgas.find((l) => l.name === 'Katsina') || LEDGER_DATA.lgas[0]
  );
  const selectedNameRef = useRef<string>(selectedLga?.name || internalSelected.name);

  const activeLga = hoveredLga || selectedLga || internalSelected;
  const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined;

  const lgaByName = useMemo(() => {
    const map = new Map<string, LgaItem>();
    for (const l of LEDGER_DATA.lgas) map.set(l.name.toLowerCase(), l);
    return map;
  }, []);

  useEffect(() => {
    autoOrbitRef.current = autoOrbit;
  }, [autoOrbit]);

  useEffect(() => {
    if (selectedLga) {
      setInternalSelected(selectedLga);
      selectedNameRef.current = selectedLga.name;
    }
  }, [selectedLga]);

  // Mount genuine WebGL 3D Globe with Katsina State borders, 34 LGA borders & 3D relief
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    setReady(false);
    ensureMapLibreWorker();

    const initial = CAMERA_PRESETS.katsina;
    const map = new maplibregl.Map({
      container,
      style: buildGlobeStyle(isDark, mapboxToken),
      center: initial.center,
      zoom: initial.zoom,
      minZoom: 1.75,
      maxZoom: 11.5,
      pitch: initial.pitch,
      bearing: initial.bearing,
      maxPitch: 68,
      attributionControl: { compact: true },
    });

    const stopAutoOrbit = () => {
      isInteractingRef.current = true;
      autoOrbitRef.current = false;
      setAutoOrbit(false);
    };
    map.on('dragstart', stopAutoOrbit);
    map.on('zoomstart', () => {
      isInteractingRef.current = true;
    });
    map.on('moveend', () => {
      isInteractingRef.current = false;
    });

    map.on('load', async () => {
      try {
        const [stateRes, lgasRes] = await Promise.all([
          fetch('/data/katsina_state_border.geojson'),
          fetch('/data/katsina_lgas_34.geojson'),
        ]);
        if (cancelled) return;

        const stateGeo = await stateRes.json();
        const lgasGeo = await lgasRes.json();
        if (cancelled) return;

        // 1. Abuja -> Katsina / Daura / Funtua curved FAAC inflow arcs
        map.addSource('faac-arcs', {
          type: 'geojson',
          data: buildFaacArcsGeoJson(),
        });
        map.addLayer({
          id: 'faac-arcs-glow',
          type: 'line',
          source: 'faac-arcs',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': ['get', 'color'],
            'line-width': ['interpolate', ['linear'], ['zoom'], 2, 3.2, 6, 4.5, 8, 2.5],
            'line-blur': 4,
            'line-opacity': ['interpolate', ['linear'], ['zoom'], 2, 0.55, 6.2, 0.35, 8.2, 0.14],
          },
        });
        map.addLayer({
          id: 'faac-arcs-core',
          type: 'line',
          source: 'faac-arcs',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': ['get', 'color'],
            'line-width': ['interpolate', ['linear'], ['zoom'], 2, 1.4, 6, 2.0, 8, 1.2],
            'line-dasharray': [2.5, 2],
            'line-opacity': ['interpolate', ['linear'], ['zoom'], 2, 0.9, 6.2, 0.72, 8.2, 0.25],
          },
        });

        // 2. Real 34-LGA Polygons (Flat Choropleth Base + 3D Architectural Relief + Crisp Borders)
        map.addSource('katsina-lgas', {
          type: 'geojson',
          data: lgasGeo,
        });

        map.addLayer({
          id: 'katsina-lga-fill',
          type: 'fill',
          source: 'katsina-lgas',
          paint: {
            'fill-color': getLgaFillColor('faac', isDark),
            'fill-opacity': isDark ? 0.72 : 0.68,
          },
        });

        map.addLayer({
          id: 'katsina-lga-extrusion',
          type: 'fill-extrusion',
          source: 'katsina-lgas',
          paint: {
            'fill-extrusion-color': getLgaFillColor('faac', isDark),
            'fill-extrusion-height': getLgaExtrusionHeight('faac'),
            'fill-extrusion-base': 0,
            'fill-extrusion-opacity': isDark ? 0.86 : 0.82,
            'fill-extrusion-vertical-gradient': true,
          },
        });

        // Crisp 34-LGA Internal Dividing Borders
        map.addLayer({
          id: 'katsina-lga-borders',
          type: 'line',
          source: 'katsina-lgas',
          paint: {
            'line-color': isDark ? 'rgba(255, 255, 255, 0.42)' : 'rgba(15, 23, 42, 0.48)',
            'line-width': ['interpolate', ['linear'], ['zoom'], 4, 0.6, 6.5, 1.25, 9, 2.0],
          },
        });

        // Selected / Hovered LGA crisp highlight border
        map.addLayer({
          id: 'katsina-lga-active-outline',
          type: 'line',
          source: 'katsina-lgas',
          filter: ['==', ['get', 'name'], selectedLga?.name || 'Katsina'],
          paint: {
            'line-color': '#ffffff',
            'line-width': 3.2,
          },
        });

        // 3. Authentic Katsina State ADM1 Perimeter Glow + Crisp Sovereign State Border
        map.addSource('katsina-state-border', {
          type: 'geojson',
          data: stateGeo,
        });

        map.addLayer({
          id: 'katsina-state-glow',
          type: 'line',
          source: 'katsina-state-border',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': isDark ? '#10f5a8' : '#008751',
            'line-width': ['interpolate', ['linear'], ['zoom'], 2, 9, 6.5, 12, 9, 14],
            'line-blur': 7,
            'line-opacity': isDark ? 0.55 : 0.35,
          },
        });

        map.addLayer({
          id: 'katsina-state-outline',
          type: 'line',
          source: 'katsina-state-border',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': isDark ? '#34d399' : '#008751',
            'line-width': ['interpolate', ['linear'], ['zoom'], 2, 2.0, 6.5, 2.8, 9, 3.6],
            'line-opacity': 1,
          },
        });

        // 4. Clean, Zoom-Tiered Cartographic Hub Pins (uses display:none so MapLibre globe opacity never overrides!)
        const createdMarkers: Array<{
          marker: maplibregl.Marker;
          minZoom: number;
          maxZoom: number;
        }> = [];
        for (const hub of STRATEGIC_HUBS) {
          const el = document.createElement('button');
          el.type = 'button';
          el.setAttribute('aria-label', `${hub.name} — ${hub.metric}`);
          el.style.cssText = [
            'display:inline-flex',
            'align-items:center',
            'gap:5px',
            'padding:3px 8px 3px 6px',
            'border-radius:9999px',
            isDark
              ? 'background:rgba(9,10,13,0.90);color:#f8fafc;border:1px solid rgba(255,255,255,0.18);box-shadow:0 6px 18px rgba(0,0,0,0.52)'
              : 'background:rgba(255,255,255,0.96);color:#0f172a;border:1px solid rgba(15,23,42,0.14);box-shadow:0 6px 16px rgba(15,23,42,0.14)',
            'font-family:"Instrument Sans","Plus Jakarta Sans",sans-serif',
            'font-size:11px',
            'font-weight:700',
            'line-height:1',
            'white-space:nowrap',
            'cursor:pointer',
            'backdrop-filter:blur(8px)',
          ].join(';');

          const dot = document.createElement('span');
          dot.style.cssText = `width:7px;height:7px;border-radius:9999px;background:${hub.accent};box-shadow:0 0 8px ${hub.accent};flex-shrink:0;`;
          const nameSpan = document.createElement('span');
          nameSpan.textContent = hub.name;
          const metricSpan = document.createElement('span');
          metricSpan.textContent = hub.metric;
          metricSpan.style.cssText = `font-family:"IBM Plex Mono",monospace;font-size:10px;font-weight:600;color:${hub.accent};margin-left:2px;`;

          el.appendChild(dot);
          el.appendChild(nameSpan);
          el.appendChild(metricSpan);

          el.addEventListener('click', (ev) => {
            ev.stopPropagation();
            haptics.select();
            const matched = lgaByName.get(hub.name.toLowerCase());
            if (matched) {
              setInternalSelected(matched);
              onSelectLga?.(matched);
            }
            if (hub.id === 'katsina-state-beacon') {
              setActivePreset('katsina');
            }
            map.flyTo({
              center: [hub.lng, hub.lat],
              zoom: hub.flyZoom,
              pitch: 50,
              duration: 900,
              essential: true,
            });
          });

          const marker = new maplibregl.Marker({
            element: el,
            anchor: hub.anchor,
            offset: hub.offset,
          })
            .setLngLat([hub.lng, hub.lat])
            .addTo(map);
          createdMarkers.push({ marker, minZoom: hub.minZoom, maxZoom: hub.maxZoom });
        }
        markersRef.current = createdMarkers;

        // Zoom-tiered display visibility (display:none prevents MapLibre globe horizon shader from forcing opacity back to 1)
        const syncMarkerVisibility = () => {
          const z = map.getZoom();
          for (const item of createdMarkers) {
            const el = item.marker.getElement();
            const show = z >= item.minZoom && z <= item.maxZoom;
            el.style.display = show ? 'inline-flex' : 'none';
          }
        };
        syncMarkerVisibility();
        map.on('zoom', syncMarkerVisibility);

        // 5. Crisp Hover & Click Selection Across All 34 LGAs
        const interactiveLayers = ['katsina-lga-extrusion', 'katsina-lga-fill'];
        for (const layerId of interactiveLayers) {
          map.on('mousemove', layerId, (e) => {
            const feat = e.features?.[0];
            const name = String(feat?.properties?.name || '');
            const found = lgaByName.get(name.toLowerCase());
            if (found) {
              map.getCanvas().style.cursor = 'pointer';
              setHoveredLga(found);
              if (map.getLayer('katsina-lga-active-outline')) {
                map.setFilter('katsina-lga-active-outline', ['==', ['get', 'name'], found.name]);
              }
            }
          });
          map.on('mouseleave', layerId, () => {
            map.getCanvas().style.cursor = 'grab';
            setHoveredLga(null);
            if (map.getLayer('katsina-lga-active-outline')) {
              map.setFilter('katsina-lga-active-outline', ['==', ['get', 'name'], selectedNameRef.current]);
            }
          });
          map.on('click', layerId, (e) => {
            const feat = e.features?.[0];
            const name = String(feat?.properties?.name || '');
            const found = lgaByName.get(name.toLowerCase());
            if (found) {
              haptics.select();
              selectedNameRef.current = found.name;
              setInternalSelected(found);
              onSelectLga?.(found);
              if (map.getLayer('katsina-lga-active-outline')) {
                map.setFilter('katsina-lga-active-outline', ['==', ['get', 'name'], found.name]);
              }
              map.flyTo({
                center: [found.lng, found.lat],
                zoom: Math.max(map.getZoom(), 7.8),
                pitch: 54,
                duration: 750,
                essential: true,
              });
            }
          });
        }

        map.getCanvas().style.cursor = 'grab';
        setReady(true);
      } catch (err) {
        console.error('Failed to load Katsina 3D globe layers:', err);
      }
    });

    // Subtle cinematic bearing orbit around Katsina when enabled (never spins Katsina out of sight!)
    let rafId = 0;
    const tick = () => {
      if (autoOrbitRef.current && !isInteractingRef.current && mapRef.current) {
        const curBearing = mapRef.current.getBearing();
        mapRef.current.setBearing(curBearing + 0.08);
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    mapRef.current = map;

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      for (const item of markersRef.current) item.marker.remove();
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, [isDark, mapboxToken]);

  // Dynamically update Lens colors & 3D Extrusion height/visibility without rebuilding the globe
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    if (map.getLayer('katsina-lga-fill')) {
      map.setPaintProperty('katsina-lga-fill', 'fill-color', getLgaFillColor(lens, isDark));
    }
    if (map.getLayer('katsina-lga-extrusion')) {
      map.setLayoutProperty('katsina-lga-extrusion', 'visibility', show3DRelief ? 'visible' : 'none');
      map.setPaintProperty('katsina-lga-extrusion', 'fill-extrusion-color', getLgaFillColor(lens, isDark));
      map.setPaintProperty('katsina-lga-extrusion', 'fill-extrusion-height', getLgaExtrusionHeight(lens));
    }
  }, [lens, show3DRelief, isDark, ready]);

  // Sync highlighted LGA outline when parent selectedLga changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !selectedLga) return;
    if (map.getLayer('katsina-lga-active-outline')) {
      map.setFilter('katsina-lga-active-outline', ['==', ['get', 'name'], selectedLga.name]);
    }
  }, [selectedLga, ready]);

  const flyToPreset = (presetId: CameraPresetId) => {
    haptics.select();
    setActivePreset(presetId);
    const p = CAMERA_PRESETS[presetId];
    mapRef.current?.flyTo({
      center: p.center,
      zoom: p.zoom,
      pitch: p.pitch,
      bearing: p.bearing,
      duration: 1100,
      essential: true,
    });
  };

  const handleZoom = (delta: number) => {
    haptics.tap();
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({ zoom: Math.max(1.8, Math.min(11.2, map.getZoom() + delta)), duration: 350 });
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-[#e8effa] dark:border-white/[0.08] dark:bg-[#090a0d]">
      {/* Top Toolbar: Camera Presets + Data Lens Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-white/95 px-3 py-2.5 sm:px-4 dark:border-white/[0.08] dark:bg-[#111318]">
        {/* Camera Zoom Presets */}
        <div className="flex flex-wrap items-center gap-1">
          {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((id) => {
            const p = CAMERA_PRESETS[id];
            const active = activePreset === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => flyToPreset(id)}
                className={`touch-press inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  active
                    ? 'bg-[#008751] text-white shadow-xs'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:text-slate-950 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:bg-white/[0.08] dark:hover:text-white'
                }`}
              >
                {id === 'planet' ? (
                  <Globe2 className="h-3 w-3" />
                ) : id === 'katsina' ? (
                  <LocateFixed className="h-3 w-3" />
                ) : null}
                <span className="hidden sm:inline">{p.label}</span>
                <span className="sm:hidden">{p.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Data Lens & 3D Relief Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['faac', 'FAAC'],
              ['security', 'Security'],
              ['zone', 'Zones'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                haptics.tap();
                setLens(id);
              }}
              className={`touch-press rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                lens === id
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                  : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-950 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => {
              haptics.tap();
              setShow3DRelief((v) => !v);
            }}
            title="Toggle 3D LGA Height Extrusion"
            className={`touch-press inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
              show3DRelief
                ? 'border-emerald-500/40 bg-emerald-500/10 text-[#006b3f] dark:text-emerald-300'
                : 'border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400'
            }`}
          >
            <Layers className="h-3 w-3" />
            <span>3D</span>
          </button>

          <button
            type="button"
            onClick={() => {
              haptics.tap();
              setAutoOrbit((v) => !v);
            }}
            aria-label={autoOrbit ? 'Pause 3D orbit' : 'Start gentle 3D orbit'}
            title={autoOrbit ? 'Pause 3D orbit' : 'Gentle 3D orbit around Katsina'}
            className={`touch-press inline-flex items-center justify-center rounded-lg border p-1.5 transition ${
              autoOrbit
                ? 'border-emerald-500/40 bg-emerald-500/12 text-[#006b3f] dark:text-emerald-300'
                : 'border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300'
            }`}
          >
            {autoOrbit ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          </button>
        </div>
      </div>

      {/* Main 3D WebGL Globe Stage */}
      <div className="relative h-[430px] w-full sm:h-[500px]">
        <div ref={containerRef} className="h-full w-full" />

        {/* Loading Shimmer */}
        {!ready && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-100/70 backdrop-blur-xs dark:bg-[#090a0d]/80">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm dark:border-white/10 dark:bg-[#14171f] dark:text-slate-200">
              <Compass className="h-4 w-4 animate-spin text-[#008751] dark:text-emerald-400" />
              <span>Rendering 3D Katsina Globe &amp; 34-LGA Borders…</span>
            </div>
          </div>
        )}

        {/* Top-Left Subtle Status Pill */}
        <div className="pointer-events-none absolute top-3 left-3 z-10 inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/90 px-3 py-1 text-[11px] font-semibold text-slate-800 shadow-xs backdrop-blur-md dark:border-white/12 dark:bg-[#090a0d]/85 dark:text-slate-200">
          <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" />
          <span>Katsina State · 34 LGAs · 3D Globe</span>
        </div>

        {/* Top-Right Compact Zoom Controls (+ / −) */}
        <div className="absolute top-3 right-3 z-10 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => handleZoom(1.1)}
            aria-label="Zoom in 3D globe"
            className="touch-press flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/90 bg-white/92 text-slate-800 shadow-xs backdrop-blur-md hover:bg-white dark:border-white/12 dark:bg-[#090a0d]/88 dark:text-white dark:hover:bg-[#14171f]"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => handleZoom(-1.1)}
            aria-label="Zoom out 3D globe"
            className="touch-press flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/90 bg-white/92 text-slate-800 shadow-xs backdrop-blur-md hover:bg-white dark:border-white/12 dark:bg-[#090a0d]/88 dark:text-white dark:hover:bg-[#14171f]"
          >
            <Minus className="h-4 w-4" />
          </button>
        </div>

        {/* Bottom-Left Floating LGA Inspector HUD (Updates on Hover or Click of Any of the 34 LGAs!) */}
        <div className="pointer-events-auto absolute bottom-3 left-3 z-10 max-w-[290px] rounded-xl border border-slate-200/90 bg-white/94 px-3.5 py-2.5 shadow-lg backdrop-blur-md dark:border-white/12 dark:bg-[#090a0d]/90">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#008751] dark:text-emerald-400" />
              <span className="text-xs font-bold text-slate-950 dark:text-white">
                {activeLga.name} LGA
              </span>
            </div>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                activeLga.security_tier === 'Frontline'
                  ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                  : activeLga.security_tier === 'Adjacent / Vulnerable'
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'bg-emerald-500/15 text-[#006b3f] dark:text-emerald-300'
              }`}
            >
              {activeLga.security_tier === 'Frontline' && (
                <ShieldAlert className="mr-0.5 inline h-2.5 w-2.5" />
              )}
              {activeLga.security_tier === 'Non-Frontline' ? 'Core LGA' : activeLga.security_tier}
            </span>
          </div>

          <div className="mt-1 text-[10px] font-medium text-slate-500 dark:text-slate-400">
            {activeLga.zone} · {activeLga.wards} Wards · {activeLga.key_projects.length} Named Projects
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2 border-t border-slate-200/80 pt-2 dark:border-white/[0.08]">
            <div>
              <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                38-Mo Net FAAC
              </div>
              <div className="font-mono-num text-sm font-bold text-[#006b3f] dark:text-emerald-400">
                ₦{activeLga.cum_38m_net_bn.toFixed(2)}B
              </div>
            </div>
            <div>
              <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                Monthly Avg
              </div>
              <div className="font-mono-num text-sm font-bold text-slate-900 dark:text-white">
                ₦{activeLga.avg_monthly_25_26_m}M
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Legend & Full Map Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-white/95 px-3.5 py-2.5 text-[11px] text-slate-600 sm:px-4 dark:border-white/[0.08] dark:bg-[#111318] dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          {lens === 'faac' && (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#10f5a8] dark:bg-[#10f5a8]" /> High FAAC (₦18B+)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#0284c7]" /> Mid FAAC (₦15–18B)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#1d4ed8]" /> Baseline (&lt;₦15B)
              </span>
            </>
          )}
          {lens === 'security' && (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-rose-600" /> 8 Frontline LGAs
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" /> Adjacent / Vulnerable
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-blue-600" /> Core LGAs
              </span>
            </>
          )}
          {lens === 'zone' && (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-sky-500" /> Daura Zone
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-indigo-500" /> Katsina Central
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" /> Funtua Zone
              </span>
            </>
          )}
          <span className="hidden text-slate-400 md:inline">
            · Tap any LGA or scroll/drag to tilt 3D globe
          </span>
        </div>

        {onOpenFullMap && (
          <button
            type="button"
            onClick={() => {
              haptics.select();
              onOpenFullMap();
            }}
            className="font-semibold text-[#008751] hover:underline dark:text-emerald-400"
          >
            Switch to 430-Cell Hex Map →
          </button>
        )}
      </div>
    </div>
  );
};
