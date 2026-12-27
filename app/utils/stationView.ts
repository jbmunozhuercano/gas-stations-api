import type { Station } from '../types/station';
import { parseCoordinate } from './parseCoordinate';
import { isStationOpen } from './stationHours';

export interface StationView {
  station: Station;
  lat: number;
  lon: number;
  latLng: [number, number];
  priceValue: number;
  priceText: string;
  isOpen: boolean | null;
  isFavorite: boolean;
}

interface BuildStationViewsOptions {
  priceKey: keyof Station;
  favorites: Iterable<string>;
  now?: Date;
}

export function parsePrice(value: unknown): number {
  const raw = String(value ?? '').trim().replace(',', '.');
  if (!raw) return NaN;
  return parseFloat(raw);
}

export function buildStationViews(
  stations: Station[],
  { priceKey, favorites, now = new Date() }: BuildStationViewsOptions,
): StationView[] {
  const favoriteSet =
    favorites instanceof Set ? favorites : new Set(favorites);

  return stations.map((station) => {
    const lat = parseCoordinate(station.Latitud);
    const lon = parseCoordinate(station['Longitud (WGS84)']);
    const rawPrice = station[priceKey];

    return {
      station,
      lat,
      lon,
      latLng: [lat, lon],
      priceValue: parsePrice(rawPrice),
      priceText: String(rawPrice ?? '').trim(),
      isOpen: isStationOpen(station.Horario, now),
      isFavorite: favoriteSet.has(station.IDEESS),
    };
  });
}
