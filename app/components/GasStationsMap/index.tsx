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

const MARKER_COLORS: Record<MarkerColor, { fill: string; stroke: string }> = {
  green: { fill: '#15803d', stroke: '#14532d' },
  yellow: { fill: '#b45309', stroke: '#78350f' },
  red: { fill: '#b91c1c', stroke: '#7f1d1d' },
  grey: { fill: '#788591', stroke: '#47515a' },
};

export interface MarkerIconOptions {
  focused?: boolean;
  cheapest?: boolean;
  closed?: boolean;
}

const STAR_BADGE =
  '<circle cx="20" cy="5.5" r="4.5" fill="#101815" stroke="#ffffff" stroke-width="1"/>' +
  '<path fill="#ffffff" d="m20 3.1.75 1.55 1.7.25-1.23 1.2.29 1.7L20 7l-1.51.8.29-1.7-1.23-1.2 1.7-.25z"/>';
const CLOSED_GLYPH =
  '<path d="M10.1 9.1 14.9 13.9M14.9 9.1 10.1 13.9" fill="none" stroke="#47515a" stroke-width="1.7" stroke-linecap="round"/>';

function createMarkerSvg(
  color: MarkerColor,
  { cheapest = false, closed = false }: MarkerIconOptions,
): string {
  const { fill, stroke } = MARKER_COLORS[color];
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="25" height="41" viewBox="0 0 25 41">` +
    `<path fill="${fill}" stroke="${stroke}" stroke-width="1.5" d="M12.5 2C7.25 2 3 6.25 3 11.5c0 8 9.5 27.5 9.5 27.5s9.5-19.5 9.5-27.5C22 6.25 17.75 2 12.5 2z"/>` +
    `<circle cx="12.5" cy="11.5" r="4" fill="#ffffff"/>` +
    (closed ? CLOSED_GLYPH : '') +
    (cheapest ? STAR_BADGE : '') +
    `</svg>`
  );
}

const markerIconCache = new Map<string, L.Icon>();

function normalizeMarkerIconOptions(
  focusedOrOptions: boolean | MarkerIconOptions,
): Required<MarkerIconOptions> {
  if (typeof focusedOrOptions === 'boolean') {
    return {
      focused: focusedOrOptions,
      cheapest: false,
      closed: false,
    };
  }
  return {
    focused: focusedOrOptions.focused ?? false,
    cheapest: focusedOrOptions.cheapest ?? false,
    closed: focusedOrOptions.closed ?? false,
  };
}

function createMarkerIcon(
  color: MarkerColor,
  options: Required<MarkerIconOptions>,
): L.Icon {
  const { focused, cheapest, closed } = options;
  const svg = createMarkerSvg(color, { cheapest, closed });
  return new L.Icon({
    iconUrl: `data:image/svg+xml,${encodeURIComponent(svg)}`,
    shadowUrl: SHADOW_URL,
    iconSize: ICON_SIZE,
    iconAnchor: ICON_ANCHOR,
    popupAnchor: POPUP_ANCHOR,
    shadowSize: SHADOW_SIZE,
    className: focused ? 'station-marker-focused' : undefined,
  });
}

export function getMarkerIcon(
  color: MarkerColor,
  focusedOrOptions: boolean | MarkerIconOptions = false,
): L.Icon {
  const options = normalizeMarkerIconOptions(focusedOrOptions);
  const cacheKey = `${color}:${Number(options.focused)}:${Number(options.cheapest)}:${Number(options.closed)}`;
  const cached = markerIconCache.get(cacheKey);
  if (cached) return cached;

  const icon = createMarkerIcon(color, options);
  markerIconCache.set(cacheKey, icon);
  return icon;
}

export function getMarkerAccessibleLabel(
  stationLabel: string,
  isOpen: boolean | null,
  isCheapest: boolean,
): string {
  const parts = [stationLabel];
  if (isOpen === true) parts.push('Abierta');
  if (isOpen === false) parts.push('Cerrada');
  if (isCheapest) parts.push('Más barata');
  return parts.join(' · ');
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
  cheapestStationId?: string | null;
  onStationSelect?: (station: Station) => void;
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
  isCheapest: boolean;
  isOpen: boolean | null;
  isFavorite: boolean;
  showDistance: boolean;
  highlightFuelKey: keyof Station;
  averagePrice: number;
  popupPadding: [number, number];
  onStationSelect?: (station: Station) => void;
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
  isCheapest,
  isOpen,
  isFavorite,
  showDistance,
  highlightFuelKey,
  averagePrice,
  popupPadding,
  onStationSelect,
  onToggleFavorite,
  onShare,
  registerMarker,
}: StationMarkerProps) {
  const position = useMemo<[number, number]>(() => [lat, lon], [lat, lon]);
  const label = getMarkerAccessibleLabel(
    `${station.Rótulo} - ${station.Municipio}`,
    isOpen,
    isCheapest,
  );
  const [popupOpen, setPopupOpen] = useState(false);
  const popupRef = useRef<L.Popup | null>(null);
  const selectionNotifiedRef = useRef(false);

  const eventHandlers = useMemo(
    () => ({
      popupopen: () => {
        setPopupOpen(true);
        if (!selectionNotifiedRef.current) {
          selectionNotifiedRef.current = true;
          onStationSelect?.(station);
        }
      },
      popupclose: () => {
        selectionNotifiedRef.current = false;
        setPopupOpen(false);
      },
      click: () => {
        if (!selectionNotifiedRef.current) {
          selectionNotifiedRef.current = true;
          onStationSelect?.(station);
        }
      },
    }),
    [onStationSelect, station],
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
            isCheapest={isCheapest}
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
  cheapestStationId,
  onStationSelect,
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
        const isCheapest = cheapestStationId === view.station.IDEESS;
        const icon = getMarkerIcon(
          getMarkerColor(isOpen, view.priceValue, averagePrice),
          {
            focused: isFocused,
            cheapest: isCheapest,
            closed: isOpen === false,
          },
        );

        return (
          <StationMarker
            key={view.station.IDEESS}
            station={view.station}
            lat={view.lat}
            lon={view.lon}
            icon={icon}
            isFocused={isFocused}
            isCheapest={isCheapest}
            isOpen={isOpen}
            isFavorite={isFavorite}
            showDistance={showDistance}
            highlightFuelKey={selectedFuelKey}
            averagePrice={averagePrice}
            popupPadding={
              isDesktop ? DESKTOP_POPUP_PADDING : MOBILE_POPUP_PADDING
            }
            onStationSelect={onStationSelect}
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
