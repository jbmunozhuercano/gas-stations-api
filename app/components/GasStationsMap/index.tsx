import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { StationCard } from '../StationCard';
import type { Station } from '../../types/station';
import type { LegacyStationView, StationView } from '../../utils/stationView';
import type { MarkerColor, ViewportBounds } from '../../utils/mapViewport';
import type { ShareResult } from '../../utils/shareUrl';
import {
  getFramingTarget,
  getMarkerColor,
  getStationsInBounds,
} from '../../utils/mapViewport';
import {
  clusterStations,
  getClusterDiameter,
  getClusterLabel,
  type StationCluster,
} from '../../utils/mapClusters';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: '/leaflet/marker-icon-2x.png',
  iconUrl: '/leaflet/marker-icon.png',
  shadowUrl: '/leaflet/marker-shadow.png',
});

const SHADOW_URL = '/leaflet/marker-shadow.png';
const ICON_SIZE: [number, number] = [25, 41];
const ICON_ANCHOR: [number, number] = [12, 41];
const POPUP_ANCHOR: [number, number] = [1, -34];
const SHADOW_SIZE: [number, number] = [41, 41];
const VIEWPORT_MARGIN_DEGREES = 0.02;
const MOBILE_POPUP_PADDING: [number, number] = [16, 16];
const DESKTOP_POPUP_PADDING: [number, number] = [24, 100];

function createMarkerIcon(color: MarkerColor, focused = false): L.Icon {
  return new L.Icon({
    iconUrl: `/leaflet/marker-${color}.svg`,
    shadowUrl: SHADOW_URL,
    iconSize: ICON_SIZE,
    iconAnchor: ICON_ANCHOR,
    popupAnchor: POPUP_ANCHOR,
    shadowSize: SHADOW_SIZE,
    className: focused ? 'station-marker-focused' : undefined,
  });
}

const MARKER_ICONS: Record<MarkerColor, L.Icon> = {
  green: createMarkerIcon('green'),
  yellow: createMarkerIcon('yellow'),
  red: createMarkerIcon('red'),
  grey: createMarkerIcon('grey'),
};

const FOCUSED_MARKER_ICONS: Record<MarkerColor, L.Icon> = {
  green: createMarkerIcon('green', true),
  yellow: createMarkerIcon('yellow', true),
  red: createMarkerIcon('red', true),
  grey: createMarkerIcon('grey', true),
};

export function getMarkerIcon(
  color: MarkerColor,
  focused = false,
): L.Icon {
  return (focused ? FOCUSED_MARKER_ICONS : MARKER_ICONS)[color];
}

const clusterIconCache = new Map<string, L.DivIcon>();

export function getClusterIcon(count: number): L.DivIcon {
  const label = getClusterLabel(count);
  const size = getClusterDiameter(label);
  const cacheKey = `${label}:${size}`;
  const cached = clusterIconCache.get(cacheKey);
  if (cached) return cached;

  const icon = L.divIcon({
    className: 'station-cluster-icon',
    html: `<span class="station-cluster">${label}</span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
  clusterIconCache.set(cacheKey, icon);
  return icon;
}

interface GasStationsMapProps {
  stations: StationView[];
  centerLat: number;
  centerLon: number;
  showDistance: boolean;
  fallbackZoom: number;
  viewKey: string;
  averagePrice: number;
  selectedFuelKey: keyof Station;
  focusedStation: Station | null;
  focusNonce: number;
  onToggleFavorite: (ideess: string) => void;
  onShareStation?: (station: Station) => Promise<ShareResult>;
  favoriteIds?: ReadonlySet<string>;
  openById?: ReadonlyMap<string, boolean | null>;
}

interface StationMarkerProps {
  station: Station;
  lat: number;
  lon: number;
  icon: L.Icon;
  isFocused: boolean;
  isOpen: boolean | null;
  isFavorite: boolean;
  showDistance: boolean;
  highlightFuelKey: keyof Station;
  averagePrice: number;
  popupPadding: [number, number];
  onToggleFavorite: (ideess: string) => void;
  onShare?: (station: Station) => Promise<ShareResult>;
  registerMarker: (ideess: string, marker: L.Marker | null) => void;
}

const StationMarker = memo(function StationMarker({
  station,
  lat,
  lon,
  icon,
  isFocused,
  isOpen,
  isFavorite,
  showDistance,
  highlightFuelKey,
  averagePrice,
  popupPadding,
  onToggleFavorite,
  onShare,
  registerMarker,
}: StationMarkerProps) {
  const position = useMemo<[number, number]>(() => [lat, lon], [lat, lon]);
  const label = `${station.Rótulo} - ${station.Municipio}`;
  const [popupOpen, setPopupOpen] = useState(false);
  const popupRef = useRef<L.Popup | null>(null);

  const eventHandlers = useMemo(
    () => ({
      popupopen: () => setPopupOpen(true),
      popupclose: () => setPopupOpen(false),
    }),
    [],
  );

  useEffect(() => {
    if (!popupOpen) return;
    popupRef.current?.update();
  }, [popupOpen]);

  const setMarkerRef = useCallback(
    (marker: L.Marker | null) => {
      registerMarker(station.IDEESS, marker);
    },
    [registerMarker, station.IDEESS],
  );

  return (
    <Marker
      position={position}
      icon={icon}
      ref={setMarkerRef}
      title={label}
      alt={label}
      zIndexOffset={isFocused ? 1000 : 0}
      eventHandlers={eventHandlers}
    >
      <Popup ref={popupRef} autoPanPaddingTopLeft={popupPadding}>
        {popupOpen ? (
          <StationCard
            station={station}
            showDistance={showDistance}
            isFavorite={isFavorite}
            isOpen={isOpen}
            highlightFuelKey={highlightFuelKey}
            averagePrice={averagePrice}
            onToggleFavorite={onToggleFavorite}
            onShare={onShare}
          />
        ) : null}
      </Popup>
    </Marker>
  );
});

const StationClusterMarker = memo(function StationClusterMarker({
  cluster,
}: {
  cluster: StationCluster;
}) {
  const map = useMap();
  const count = cluster.stations.length;
  const position = useMemo<[number, number]>(
    () => [cluster.lat, cluster.lon],
    [cluster.lat, cluster.lon],
  );
  const icon = useMemo(() => getClusterIcon(count), [count]);

  const handleClick = useCallback(() => {
    const bounds = L.latLngBounds(
      cluster.stations.map((view) => [view.lat, view.lon] as [number, number]),
    );
    map.fitBounds(bounds, { padding: [60, 60], maxZoom: 16 });
  }, [cluster.stations, map]);

  const label = `${count} gasolineras en esta zona. Pulsa para acercar`;

  return (
    <Marker
      position={position}
      icon={icon}
      title={label}
      alt={label}
      eventHandlers={{ click: handleClick }}
    />
  );
});

function MapViewport({
  stations,
  viewKey,
  fallbackCenter,
  fallbackZoom,
}: {
  stations: StationView[];
  viewKey: string;
  fallbackCenter: [number, number];
  fallbackZoom: number;
}) {
  const map = useMap();
  const lastViewKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (lastViewKeyRef.current === viewKey) return;
    lastViewKeyRef.current = viewKey;

    const target = getFramingTarget(stations, fallbackCenter, fallbackZoom);
    if (target.type === 'bounds') {
      const bounds = L.latLngBounds(
        [target.bounds.south, target.bounds.west],
        [target.bounds.north, target.bounds.east],
      );
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    } else {
      map.setView(target.latLng, target.zoom);
    }
  }, [viewKey, stations, fallbackCenter, fallbackZoom, map]);

  return null;
}

function MapViewportObserver({
  onBoundsChange,
  onZoomChange,
}: {
  onBoundsChange: (bounds: ViewportBounds) => void;
  onZoomChange: (zoom: number) => void;
}) {
  const map = useMap();

  const publishViewport = useCallback(() => {
    const bounds = map.getBounds();
    onBoundsChange({
      south: bounds.getSouth(),
      west: bounds.getWest(),
      north: bounds.getNorth(),
      east: bounds.getEast(),
    });
    onZoomChange(map.getZoom());
  }, [map, onBoundsChange, onZoomChange]);

  useEffect(() => {
    publishViewport();
  }, [publishViewport]);

  useMapEvents({
    moveend: publishViewport,
    zoomend: publishViewport,
  });

  return null;
}

function MapController({
  focusedStation,
  focusedLat,
  focusedLon,
  focusNonce,
  markerRefs,
}: {
  focusedStation: Station | null;
  focusedLat: number | null;
  focusedLon: number | null;
  focusNonce: number;
  markerRefs: React.RefObject<Map<string, L.Marker>>;
}) {
  const map = useMap();

  useEffect(() => {
    if (!focusedStation || focusedLat === null || focusedLon === null) return;
    if (!Number.isFinite(focusedLat) || !Number.isFinite(focusedLon)) return;

    const lat = focusedLat;
    const lon = focusedLon;

    const key = focusedStation.IDEESS;
    let cancelled = false;
    let popupOpened = false;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let retryId: ReturnType<typeof setTimeout> | null = null;
    let retries = 0;

    function clearTimers() {
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      if (retryId !== null) {
        clearTimeout(retryId);
        retryId = null;
      }
    }

    function openPopup() {
      if (cancelled || popupOpened || map.getZoom() < 16) return;
      const marker = markerRefs.current?.get(key);
      if (!marker) return;
      popupOpened = true;
      clearTimers();
      map.off('moveend', handleMoveEnd);
      marker.openPopup();
    }

    function handleMoveEnd() {
      openPopup();
    }

    function retryOpenPopup() {
      openPopup();
      if (cancelled || popupOpened || retries >= 15) return;
      retries += 1;
      retryId = setTimeout(retryOpenPopup, 100);
    }

    map.on('moveend', handleMoveEnd);
    map.flyTo([lat, lon], 16, { duration: 0.5 });
    timeoutId = setTimeout(retryOpenPopup, 700);

    return () => {
      cancelled = true;
      clearTimers();
      map.off('moveend', handleMoveEnd);
    };
  }, [focusedStation, focusedLat, focusedLon, focusNonce, map, markerRefs]);

  return null;
}

const GasStationsMap = memo(function GasStationsMap({
  stations,
  centerLat,
  centerLon,
  showDistance,
  fallbackZoom,
  viewKey,
  averagePrice,
  selectedFuelKey,
  focusedStation,
  focusNonce,
  onToggleFavorite,
  onShareStation,
  favoriteIds,
  openById,
}: GasStationsMapProps) {
  const markerRefs = useRef<Map<string, L.Marker>>(new Map());
  const [viewportBounds, setViewportBounds] = useState<ViewportBounds | null>(
    null,
  );
  const [zoom, setZoom] = useState<number | null>(null);
  const [isDesktop, setIsDesktop] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(min-width: 1024px)').matches,
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const handler = (event: MediaQueryListEvent) => setIsDesktop(event.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const fallbackCenter = useMemo<[number, number]>(
    () => [centerLat, centerLon],
    [centerLat, centerLon],
  );

  const registerMarker = useCallback(
    (ideess: string, marker: L.Marker | null) => {
      if (marker) {
        markerRefs.current.set(ideess, marker);
      } else {
        markerRefs.current.delete(ideess);
      }
    },
    [],
  );

  const focusedView = useMemo(
    () =>
      focusedStation
        ? (stations.find(
            (view) => view.station.IDEESS === focusedStation.IDEESS,
          ) ?? null)
        : null,
    [focusedStation, stations],
  );

  const visibleStations = useMemo(() => {
    if (!viewportBounds) {
      return focusedView &&
        Number.isFinite(focusedView.priceValue) &&
        Number.isFinite(focusedView.lat) &&
        Number.isFinite(focusedView.lon)
        ? [focusedView]
        : [];
    }

    const inView = getStationsInBounds(
      stations,
      viewportBounds,
      VIEWPORT_MARGIN_DEGREES,
    );

    if (
      focusedView &&
      Number.isFinite(focusedView.priceValue) &&
      Number.isFinite(focusedView.lat) &&
      Number.isFinite(focusedView.lon) &&
      !inView.some(
        (view) => view.station.IDEESS === focusedView.station.IDEESS,
      )
    ) {
      return [...inView, focusedView];
    }

    return inView;
  }, [stations, viewportBounds, focusedView]);

  const clusters = useMemo(
    () => clusterStations(visibleStations, zoom),
    [visibleStations, zoom],
  );

  const focusedIdeess = focusedStation?.IDEESS ?? null;

  return (
    <MapContainer
      center={fallbackCenter}
      zoom={fallbackZoom}
      className="relative z-0 h-[54svh] min-h-[380px] w-full overflow-hidden border-y border-line bg-surface-muted sm:h-[500px] lg:h-[clamp(580px,70vh,700px)] lg:min-h-[580px] lg:rounded-panel lg:border lg:border-line"
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <MapViewport
        stations={stations}
        viewKey={viewKey}
        fallbackCenter={fallbackCenter}
        fallbackZoom={fallbackZoom}
      />
      <MapViewportObserver
        onBoundsChange={setViewportBounds}
        onZoomChange={setZoom}
      />
      <MapController
        focusedStation={focusedStation}
        focusedLat={focusedView?.lat ?? null}
        focusedLon={focusedView?.lon ?? null}
        focusNonce={focusNonce}
        markerRefs={markerRefs}
      />
      {clusters.map((cluster) => {
        if (cluster.stations.length > 1) {
          return (
            <StationClusterMarker key={cluster.id} cluster={cluster} />
          );
        }

        const view = cluster.stations[0];
        const isFocused = focusedIdeess === view.station.IDEESS;
        const isOpen = openById
          ? (openById.get(view.station.IDEESS) ?? null)
          : ((view as LegacyStationView).isOpen ?? null);
        const isFavorite = favoriteIds
          ? favoriteIds.has(view.station.IDEESS)
          : Boolean((view as LegacyStationView).isFavorite);
        const icon = getMarkerIcon(
          getMarkerColor(isOpen, view.priceValue, averagePrice),
          isFocused,
        );

        return (
          <StationMarker
            key={view.station.IDEESS}
            station={view.station}
            lat={view.lat}
            lon={view.lon}
            icon={icon}
            isFocused={isFocused}
            isOpen={isOpen}
            isFavorite={isFavorite}
            showDistance={showDistance}
            highlightFuelKey={selectedFuelKey}
            averagePrice={averagePrice}
            popupPadding={
              isDesktop ? DESKTOP_POPUP_PADDING : MOBILE_POPUP_PADDING
            }
            onToggleFavorite={onToggleFavorite}
            onShare={onShareStation}
            registerMarker={registerMarker}
          />
        );
      })}
    </MapContainer>
  );
});

export default GasStationsMap;
