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
import styles from './GasStationsMap.module.css';
import { StationCard } from '../StationCard';
import type { Station } from '../../types/station';
import type { StationView } from '../../utils/stationView';
import type { MarkerColor, ViewportBounds } from '../../utils/mapViewport';
import {
  getFramingTarget,
  getMarkerColor,
  getStationsInBounds,
} from '../../utils/mapViewport';
import { parseCoordinate } from '../../utils/parseCoordinate';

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

function createMarkerIcon(color: MarkerColor): L.Icon {
  return new L.Icon({
    iconUrl: `/leaflet/marker-${color}.svg`,
    shadowUrl: SHADOW_URL,
    iconSize: ICON_SIZE,
    iconAnchor: ICON_ANCHOR,
    popupAnchor: POPUP_ANCHOR,
    shadowSize: SHADOW_SIZE,
  });
}

const greenIcon = createMarkerIcon('green');
const yellowIcon = createMarkerIcon('yellow');
const redIcon = createMarkerIcon('red');
const greyIcon = createMarkerIcon('grey');

const MARKER_ICONS: Record<MarkerColor, L.Icon> = {
  green: greenIcon,
  yellow: yellowIcon,
  red: redIcon,
  grey: greyIcon,
};

interface GasStationsMapProps {
  stations: StationView[];
  centerLat: number;
  centerLon: number;
  showDistance: boolean;
  fallbackZoom: number;
  viewKey: string;
  averagePrice: number;
  focusedStation: Station | null;
  focusNonce: number;
  onToggleFavorite: (ideess: string) => void;
}

interface StationMarkerProps {
  station: Station;
  lat: number;
  lon: number;
  icon: L.Icon;
  isOpen: boolean | null;
  isFavorite: boolean;
  showDistance: boolean;
  onToggleFavorite: (ideess: string) => void;
  registerMarker: (ideess: string, marker: L.Marker | null) => void;
}

const StationMarker = memo(function StationMarker({
  station,
  lat,
  lon,
  icon,
  isOpen,
  isFavorite,
  showDistance,
  onToggleFavorite,
  registerMarker,
}: StationMarkerProps) {
  const position = useMemo<[number, number]>(() => [lat, lon], [lat, lon]);
  const label = `${station.Rótulo} - ${station.Municipio}`;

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
    >
      <Popup>
        <StationCard
          station={station}
          showDistance={showDistance}
          isFavorite={isFavorite}
          isOpen={isOpen}
          onToggleFavorite={onToggleFavorite}
        />
      </Popup>
    </Marker>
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
}: {
  onBoundsChange: (bounds: ViewportBounds) => void;
}) {
  const map = useMap();

  const publishBounds = useCallback(() => {
    const bounds = map.getBounds();
    onBoundsChange({
      south: bounds.getSouth(),
      west: bounds.getWest(),
      north: bounds.getNorth(),
      east: bounds.getEast(),
    });
  }, [map, onBoundsChange]);

  useEffect(() => {
    publishBounds();
  }, [publishBounds]);

  useMapEvents({
    moveend: publishBounds,
    zoomend: publishBounds,
  });

  return null;
}

function MapController({
  focusedStation,
  focusNonce,
  markerRefs,
}: {
  focusedStation: Station | null;
  focusNonce: number;
  markerRefs: React.RefObject<Map<string, L.Marker>>;
}) {
  const map = useMap();

  useEffect(() => {
    if (!focusedStation) return;

    const lat = parseCoordinate(focusedStation.Latitud);
    const lon = parseCoordinate(focusedStation['Longitud (WGS84)']);
    if (isNaN(lat) || isNaN(lon)) return;

    const key = focusedStation.IDEESS;
    let cancelled = false;
    let popupOpened = false;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const openPopup = () => {
      if (cancelled || popupOpened) return;
      const marker = markerRefs.current?.get(key);
      if (marker) {
        popupOpened = true;
        marker.openPopup();
      }
    };

    const handleMoveEnd = () => {
      openPopup();
    };

    map.flyTo([lat, lon], 16, { duration: 0.5 });
    map.on('moveend', handleMoveEnd);
    timeoutId = setTimeout(() => {
      openPopup();
      map.off('moveend', handleMoveEnd);
      timeoutId = null;
    }, 700);

    return () => {
      cancelled = true;
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
      }
      map.off('moveend', handleMoveEnd);
    };
  }, [focusedStation, focusNonce, map, markerRefs]);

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
  focusedStation,
  focusNonce,
  onToggleFavorite,
}: GasStationsMapProps) {
  const markerRefs = useRef<Map<string, L.Marker>>(new Map());
  const [viewportBounds, setViewportBounds] = useState<ViewportBounds | null>(
    null,
  );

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

  return (
    <MapContainer
      center={fallbackCenter}
      zoom={fallbackZoom}
      className={styles.mapContainer}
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
      <MapViewportObserver onBoundsChange={setViewportBounds} />
      <MapController
        focusedStation={focusedStation}
        focusNonce={focusNonce}
        markerRefs={markerRefs}
      />
      {visibleStations.map((view) => {
        const icon =
          MARKER_ICONS[
            getMarkerColor(view.isOpen, view.priceValue, averagePrice)
          ];
        const key = view.station.IDEESS;

        return (
          <StationMarker
            key={key}
            station={view.station}
            lat={view.lat}
            lon={view.lon}
            icon={icon}
            isOpen={view.isOpen}
            isFavorite={view.isFavorite}
            showDistance={showDistance}
            onToggleFavorite={onToggleFavorite}
            registerMarker={registerMarker}
          />
        );
      })}
    </MapContainer>
  );
});

export default GasStationsMap;
