import type { StationView } from './stationView';

export interface ViewportBounds {
  south: number;
  west: number;
  north: number;
  east: number;
}

export interface LatLon {
  lat: number;
  lon: number;
}

export type FramingTarget =
  | { type: 'bounds'; bounds: ViewportBounds }
  | { type: 'center'; latLng: [number, number]; zoom: number };

export type MarkerColor = 'green' | 'yellow' | 'red' | 'grey';

const PRICE_EPSILON = 0.001;

export function getMarkerColor(
  isOpen: boolean | null,
  priceValue: number,
  averagePrice: number,
): MarkerColor {
  if (isOpen === false) return 'grey';
  if (priceValue < averagePrice - PRICE_EPSILON) return 'green';
  if (priceValue > averagePrice + PRICE_EPSILON) return 'red';
  return 'yellow';
}

export function isWithinBounds(
  coords: LatLon,
  bounds: ViewportBounds,
  margin: number = 0,
): boolean {
  if (!Number.isFinite(coords.lat) || !Number.isFinite(coords.lon)) {
    return false;
  }

  const south = bounds.south - margin;
  const north = bounds.north + margin;
  const west = bounds.west - margin;
  const east = bounds.east + margin;

  const inLatitude = coords.lat >= south && coords.lat <= north;
  const inLongitude =
    west <= east
      ? coords.lon >= west && coords.lon <= east
      : coords.lon >= west || coords.lon <= east;

  return inLatitude && inLongitude;
}

export function getStationsInBounds(
  views: StationView[],
  bounds: ViewportBounds,
  margin: number = 0,
): StationView[] {
  return views.filter(
    (view) =>
      Number.isFinite(view.priceValue) &&
      isWithinBounds({ lat: view.lat, lon: view.lon }, bounds, margin),
  );
}

export function getFramingTarget(
  views: StationView[],
  fallbackCenter: [number, number],
  fallbackZoom: number,
): FramingTarget {
  const valid = views.filter(
    (view) =>
      Number.isFinite(view.lat) &&
      Number.isFinite(view.lon) &&
      Number.isFinite(view.priceValue),
  );

  if (valid.length === 1) {
    return {
      type: 'center',
      latLng: [valid[0].lat, valid[0].lon],
      zoom: 14,
    };
  }

  if (valid.length > 1) {
    let south = valid[0].lat;
    let north = valid[0].lat;
    let west = valid[0].lon;
    let east = valid[0].lon;

    for (let i = 1; i < valid.length; i += 1) {
      south = Math.min(south, valid[i].lat);
      north = Math.max(north, valid[i].lat);
      west = Math.min(west, valid[i].lon);
      east = Math.max(east, valid[i].lon);
    }

    return { type: 'bounds', bounds: { south, west, north, east } };
  }

  return {
    type: 'center',
    latLng: fallbackCenter,
    zoom: fallbackZoom,
  };
}
