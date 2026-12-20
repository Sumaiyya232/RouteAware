import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CircleMarker,
  MapContainer,
  Polyline,
  Popup,
  ScaleControl,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import type { LatLngBoundsExpression, LeafletMouseEvent, Map as LeafletMap, Path } from 'leaflet';
import { Expand, Layers, LocateFixed, Minimize, MousePointerClick } from 'lucide-react';
import type { LocationItem, RouteItem } from '../../api/types';
import { decodePolyline } from '../../utils/polyline';
import { formatDurationHours, formatKm } from '../../utils/format';

/**
 * Keyless basemaps only. CARTO's basemap CDN now stamps an "API KEY REQUIRED"
 * watermark on unauthenticated tiles, so RouteAware uses OpenStreetMap-based
 * tile servers that need no key or account (attribution is mandatory).
 */
const BASEMAPS = {
  pastel: {
    label: 'Pastel',
    source: 'OpenStreetMap',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
    className: 'ra-tiles-pastel',
  },
  standard: {
    label: 'Standard',
    source: 'OpenStreetMap',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
    className: '',
  },
  terrain: {
    label: 'Terrain',
    source: 'OpenTopoMap',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution:
      'Map data &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, SRTM | Style &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)',
    maxZoom: 17,
    className: 'ra-tiles-pastel-soft',
  },
} as const;

type BasemapKey = keyof typeof BASEMAPS;
const BASEMAP_STORAGE_KEY = 'routeaware.basemap';

const ROUTE_COLOR_TOKENS = [
  '--chart-sage',
  '--chart-blush',
  '--chart-sky',
  '--chart-lavender',
  '--chart-honey',
  '--chart-teal',
];

interface RouteMapProps {
  locations: LocationItem[];
  routes?: RouteItem[];
  /** Route to focus: the map fits to it and other routes are muted. */
  highlightRouteId?: string;
  /** Route hovered elsewhere on the page (for example a route card). */
  activeRouteId?: string | null;
  onRouteHover?: (routeId: string | null) => void;
  onRouteSelect?: (routeId: string) => void;
  heightClass?: string;
  showPopups?: boolean;
}

function readToken(name: string): string {
  if (typeof window === 'undefined') return '';
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function readStoredBasemap(): BasemapKey {
  try {
    const v = window.localStorage.getItem(BASEMAP_STORAGE_KEY);
    if (v && v in BASEMAPS) return v as BasemapKey;
  } catch {
    /* storage unavailable */
  }
  return 'pastel';
}

function FitBoundsHelper({
  bounds,
  fitKey,
  maxZoom,
}: {
  bounds: LatLngBoundsExpression | null;
  fitKey: string;
  maxZoom: number;
}) {
  const map = useMap();
  useEffect(() => {
    if (bounds) {
      map.fitBounds(bounds, { padding: [32, 32], maxZoom });
    }
    // Refit only when what is shown changes (fitKey), not on every re-render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, fitKey]);
  return null;
}

function MapRefCapture({ onReady }: { onReady: (map: LeafletMap) => void }) {
  const map = useMap();
  useEffect(() => onReady(map), [map, onReady]);
  return null;
}

/** Scroll-wheel zoom switches on after a click inside the map and off when the pointer leaves. */
function ScrollZoomToggle({ onChange }: { onChange: (enabled: boolean) => void }) {
  const map = useMapEvents({
    click() {
      if (!map.scrollWheelZoom.enabled()) {
        map.scrollWheelZoom.enable();
        onChange(true);
      }
    },
    mouseout() {
      if (map.scrollWheelZoom.enabled()) {
        map.scrollWheelZoom.disable();
        onChange(false);
      }
    },
  });
  return null;
}

export function RouteMap({
  locations,
  routes = [],
  highlightRouteId,
  activeRouteId = null,
  onRouteHover,
  onRouteSelect,
  heightClass = 'h-[380px]',
  showPopups = true,
}: RouteMapProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<LeafletMap | null>(null);
  const [basemap, setBasemap] = useState<BasemapKey>(readStoredBasemap);
  const [hoveredRouteId, setHoveredRouteId] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [scrollZoom, setScrollZoom] = useState(false);
  const [tileErrors, setTileErrors] = useState(0);
  const [tilesLoaded, setTilesLoaded] = useState(false);

  const mapColors = useMemo(
    () => ({
      routes: ROUTE_COLOR_TOKENS.map((t) => readToken(t) || '#699477'),
      muted: readToken('--sky') || '#A7CBE3',
      pinStroke: readToken('--forest') || '#243D2F',
      pinFill: readToken('--blush') || '#F2B8B8',
      pinFillActive: readToken('--sage') || '#9AB595',
    }),
    [],
  );

  const parsedRoutes = useMemo(() => {
    const sortedIds = routes.map((r) => r.route_id).sort();
    return routes.map((r) => {
      const polylineCoords = r.encoded_polyline ? decodePolyline(r.encoded_polyline) : [];
      const hasExactGeometry = polylineCoords.length > 1;
      const fallbackCoords: [number, number][] =
        r.origin_lat !== null &&
        r.origin_lon !== null &&
        r.destination_lat !== null &&
        r.destination_lon !== null
          ? [
              [r.origin_lat, r.origin_lon],
              [r.destination_lat, r.destination_lon],
            ]
          : [];
      const colorIndex = Math.max(0, sortedIds.indexOf(r.route_id)) % mapColors.routes.length;
      return {
        route: r,
        positions: hasExactGeometry ? polylineCoords : fallbackCoords,
        isSchematic: !hasExactGeometry,
        color: mapColors.routes[colorIndex],
      };
    });
  }, [routes, mapColors]);

  const bounds: LatLngBoundsExpression | null = useMemo(() => {
    const pts: [number, number][] = [];
    for (const item of parsedRoutes) {
      if (!highlightRouteId || item.route.route_id === highlightRouteId) {
        for (const p of item.positions) pts.push(p);
      }
    }
    if (!highlightRouteId || pts.length === 0) {
      for (const loc of locations) pts.push([loc.latitude, loc.longitude]);
    }
    return pts.length ? pts : null;
  }, [locations, parsedRoutes, highlightRouteId]);

  const fitKey = useMemo(
    () =>
      [
        highlightRouteId ?? '',
        parsedRoutes.map((p) => p.route.route_id).join(','),
        locations.map((l) => l.location_id).join(','),
      ].join('|'),
    [highlightRouteId, parsedRoutes, locations],
  );

  // Short single corridors deserve a closer look than the whole network.
  const fitMaxZoom = highlightRouteId ? 13 : 11;
  const focusId = hoveredRouteId ?? activeRouteId ?? null;
  const focusedRoute = parsedRoutes.find((p) => p.route.route_id === focusId)?.route;
  const hasAnySchematic = parsedRoutes.some((p) => p.isSchematic && p.positions.length > 1);
  const center: [number, number] = [36.25, 74.75];

  const handleReady = useCallback((m: LeafletMap) => setMap(m), []);

  const setHover = (id: string | null) => {
    setHoveredRouteId(id);
    onRouteHover?.(id);
  };

  const chooseBasemap = (key: BasemapKey) => {
    setBasemap(key);
    setTileErrors(0);
    setTilesLoaded(false);
    try {
      window.localStorage.setItem(BASEMAP_STORAGE_KEY, key);
    } catch {
      /* storage unavailable */
    }
  };

  const resetView = () => {
    if (map && bounds) map.fitBounds(bounds, { padding: [32, 32], maxZoom: fitMaxZoom });
  };

  const toggleFullscreen = () => {
    const el = wrapperRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => undefined);
    } else {
      el.requestFullscreen?.().catch(() => undefined);
    }
  };

  useEffect(() => {
    const onChange = () => {
      setIsFullscreen(document.fullscreenElement === wrapperRef.current);
      // Leaflet must re-measure after its container changes size.
      window.setTimeout(() => map?.invalidateSize(), 120);
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, [map]);

  const base = BASEMAPS[basemap];
  const tilesFailing = tileErrors >= 4 && !tilesLoaded;

  return (
    <div className="space-y-2.5">
      <div
        ref={wrapperRef}
        className={`ra-map-shell relative isolate w-full ${isFullscreen ? 'h-screen' : heightClass} rounded-[16px] overflow-hidden border border-line bg-ivory`}
      >
        <MapContainer
          center={center}
          zoom={8}
          scrollWheelZoom={false}
          className="w-full h-full"
          aria-label="Interactive Northern Pakistan route map"
        >
          <MapRefCapture onReady={handleReady} />
          <ScrollZoomToggle onChange={setScrollZoom} />
          <TileLayer
            key={basemap}
            attribution={base.attribution}
            url={base.url}
            maxZoom={base.maxZoom}
            className={base.className}
            eventHandlers={{
              tileerror: () => setTileErrors((n) => n + 1),
              tileload: () => setTilesLoaded(true),
            }}
          />
          <ScaleControl position="bottomleft" imperial={false} />
          <FitBoundsHelper bounds={bounds} fitKey={fitKey} maxZoom={fitMaxZoom} />

          {parsedRoutes.map(({ route, positions, isSchematic, color }) => {
            if (positions.length < 2) return null;
            const isPinned = !highlightRouteId || route.route_id === highlightRouteId;
            const isFocused = focusId === route.route_id;
            const dimmed = (focusId !== null && !isFocused) || !isPinned;
            return (
              <Polyline
                key={route.route_id}
                positions={positions}
                pathOptions={{
                  color: isPinned ? color : mapColors.muted,
                  weight: isFocused ? 7 : isPinned ? 4.5 : 3,
                  opacity: dimmed ? 0.4 : 0.95,
                  dashArray: isSchematic ? '6 8' : undefined,
                  lineCap: 'round',
                  lineJoin: 'round',
                  className: 'ra-route-line',
                }}
                eventHandlers={{
                  mouseover: (e: LeafletMouseEvent) => {
                    (e.target as Path).bringToFront();
                    setHover(route.route_id);
                  },
                  mouseout: () => setHover(null),
                  click: () => onRouteSelect?.(route.route_id),
                }}
              >
                <Tooltip sticky direction="top" className="ra-map-tooltip">
                  <span className="font-semibold">{route.route_name}</span>
                  <span className="tabular-nums"> · {formatKm(route.distance_km)}</span>
                </Tooltip>
                {showPopups && (
                  <Popup>
                    <div className="space-y-1 text-[13px]">
                      <p className="font-heading font-semibold text-forest">{route.route_name}</p>
                      <p className="text-forest-muted tabular-nums">
                        {formatKm(route.distance_km)} · Estimated duration:{' '}
                        {formatDurationHours(route.estimated_duration_hours)}
                      </p>
                      {isSchematic && (
                        <p className="text-[12px] text-forest-muted italic">Schematic straight connector</p>
                      )}
                      <Link
                        to={`/routes/${encodeURIComponent(route.route_id)}`}
                        className="inline-block font-semibold text-forest underline underline-offset-2 mt-1"
                      >
                        View route details →
                      </Link>
                    </div>
                  </Popup>
                )}
              </Polyline>
            );
          })}

          {locations.map((loc) => {
            const isEndpoint =
              !!focusedRoute &&
              (focusedRoute.origin_id === loc.location_id || focusedRoute.destination_id === loc.location_id);
            return (
              <CircleMarker
                key={loc.location_id}
                center={[loc.latitude, loc.longitude]}
                radius={isEndpoint ? 10 : 7}
                pathOptions={{
                  color: mapColors.pinStroke,
                  weight: 2,
                  fillColor: isEndpoint ? mapColors.pinFillActive : mapColors.pinFill,
                  fillOpacity: 1,
                  className: 'ra-map-pin',
                }}
              >
                <Tooltip direction="top" offset={[0, -6]} className="ra-map-tooltip">
                  {loc.location_name}
                </Tooltip>
                {showPopups && (
                  <Popup>
                    <div className="space-y-1 text-[13px]">
                      <p className="font-heading font-semibold text-forest">{loc.location_name}</p>
                      <p className="text-[12px] text-forest-muted tabular-nums">
                        {loc.latitude.toFixed(4)}° N, {loc.longitude.toFixed(4)}° E
                      </p>
                      <p className="text-[12px] text-forest-muted tabular-nums">
                        {loc.weather_days.toLocaleString()} weather days · {loc.disruption_reports} synthetic
                        events
                      </p>
                    </div>
                  </Popup>
                )}
              </CircleMarker>
            );
          })}
        </MapContainer>

        {/* Floating pastel controls */}
        <div className="absolute top-3 right-3 z-[500] flex flex-col items-end gap-2">
          <div
            className="flex items-center gap-1 rounded-full bg-card/95 border border-line shadow-soft p-1"
            role="radiogroup"
            aria-label="Map style"
          >
            <Layers className="w-3.5 h-3.5 text-forest-muted ml-1.5" strokeWidth={1.75} aria-hidden="true" />
            {(Object.keys(BASEMAPS) as BasemapKey[]).map((key) => (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={basemap === key}
                onClick={() => chooseBasemap(key)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer border ${
                  basemap === key
                    ? 'bg-sage-100 text-forest border-sage'
                    : 'text-forest-muted hover:text-forest border-transparent'
                }`}
              >
                {BASEMAPS[key].label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={resetView} className="ra-map-btn" title="Fit all routes" aria-label="Fit all routes in view">
              <LocateFixed className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="ra-map-btn"
              title={isFullscreen ? 'Exit full screen' : 'Full screen'}
              aria-label={isFullscreen ? 'Exit full screen map' : 'Open map full screen'}
            >
              {isFullscreen ? (
                <Minimize className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Expand className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {!scrollZoom && !tilesFailing && (
          <div className="pointer-events-none absolute bottom-8 right-3 z-[500] hidden sm:inline-flex items-center gap-1.5 rounded-full bg-card/90 border border-line px-2.5 py-1 text-[11px] font-semibold text-forest-muted">
            <MousePointerClick className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            Click the map to zoom with your scroll wheel
          </div>
        )}

        {tilesFailing && (
          <div className="absolute inset-x-3 bottom-10 z-[500] rounded-[14px] bg-card/95 border border-blush px-3.5 py-2.5 text-[12px] text-forest shadow-soft">
            Map tiles couldn&apos;t load. Check your internet connection or try another map style. Routes and pins
            still work.
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-forest-muted">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 mr-1">
            <span className="w-3 h-3 rounded-full bg-blush border-2 border-forest inline-block" aria-hidden="true" />
            Location pin
          </span>
          {parsedRoutes.length > 1 ? (
            parsedRoutes.map(({ route, color }) => (
              <button
                key={route.route_id}
                type="button"
                onMouseEnter={() => setHover(route.route_id)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(route.route_id)}
                onBlur={() => setHover(null)}
                onClick={() => onRouteSelect?.(route.route_id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 border transition-colors cursor-pointer ${
                  focusId === route.route_id
                    ? 'bg-sage-100 border-sage text-forest'
                    : 'border-transparent hover:text-forest'
                }`}
                title={route.route_name}
              >
                <span className="w-4 border-t-[3px] inline-block rounded" style={{ borderColor: color }} aria-hidden="true" />
                {route.route_id}
              </button>
            ))
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-5 border-t-[3px] border-sage-600 inline-block" aria-hidden="true" />
              {hasAnySchematic ? 'Route geometry (dashed = schematic)' : 'Route polyline (OpenRouteService)'}
            </span>
          )}
        </div>
        <span>Tiles: {base.source} · no API key needed</span>
      </div>
    </div>
  );
}
