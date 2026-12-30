import type { Station } from '../types/station';
import { FUEL_OPTIONS, type FuelKey } from '../constants/fuels';
import { parseCoordinate } from './parseCoordinate';
import { parsePrice } from './parsePrice';
import { isStationOpen } from './stationHours';

export { parsePrice };

export interface StationBaseView {
  station: Station;
  lat: number;
  lon: number;
  latLng: [number, number];
  prices: Record<FuelKey, number>;
  priceTexts: Record<FuelKey, string>;
}

export interface StationView {
  station: Station;
  lat: number;
  lon: number;
  latLng: [number, number];
  priceValue: number;
  priceText: string;
}

const baseViewCache = new WeakMap<Station, StationBaseView>();
const fuelViewsCache = new WeakMap<
  StationBaseView[],
  Map<FuelKey, StationView[]>
>();

function buildStationBase(station: Station): StationBaseView {
  const cached = baseViewCache.get(station);
  if (cached) return cached;

  const lat = parseCoordinate(station.Latitud);
  const lon = parseCoordinate(station['Longitud (WGS84)']);
  const prices = {} as Record<FuelKey, number>;
  const priceTexts = {} as Record<FuelKey, string>;

  for (const { key } of FUEL_OPTIONS) {
    const priceText = String(station[key] ?? '').trim();
    prices[key] = parsePrice(priceText);
    priceTexts[key] = priceText;
  }

  const view: StationBaseView = {
    station,
    lat,
    lon,
    latLng: [lat, lon],
    prices,
    priceTexts,
  };
  baseViewCache.set(station, view);
  return view;
}

export function buildStationBases(stations: Station[]): StationBaseView[] {
  return stations.map(buildStationBase);
}

export const buildBaseStationViews = buildStationBases;
export const buildBaseViews = buildStationBases;

export function getFuelViews(
  baseViews: StationBaseView[],
  priceKey: FuelKey,
): StationView[];
export function getFuelViews(
  baseViews: StationBaseView[],
  options: { priceKey: FuelKey },
): StationView[];
export function getFuelViews(
  baseViews: StationBaseView[],
  priceKeyOrOptions: FuelKey | { priceKey: FuelKey },
): StationView[] {
  const priceKey =
    typeof priceKeyOrOptions === 'string'
      ? priceKeyOrOptions
      : priceKeyOrOptions.priceKey;

  let cachedByFuel = fuelViewsCache.get(baseViews);
  const cached = cachedByFuel?.get(priceKey);
  if (cached) return cached;

  const views = baseViews.map((baseView) => ({
    station: baseView.station,
    lat: baseView.lat,
    lon: baseView.lon,
    latLng: baseView.latLng,
    priceValue: baseView.prices[priceKey],
    priceText: baseView.priceTexts[priceKey],
  }));

  if (!cachedByFuel) {
    cachedByFuel = new Map();
    fuelViewsCache.set(baseViews, cachedByFuel);
  }
  cachedByFuel.set(priceKey, views);
  return views;
}

export function buildOpenStatusMap(
  views: StationView[],
  now: Date = new Date(),
): Map<string, boolean | null> {
  const statuses = new Map<string, boolean | null>();
  for (const view of views) {
    statuses.set(
      view.station.IDEESS,
      isStationOpen(view.station.Horario, now),
    );
  }
  return statuses;
}

export const getOpenStatusMap = buildOpenStatusMap;

export interface LegacyStationView extends StationView {
  isOpen: boolean | null;
  isFavorite: boolean;
}

export function buildStationViews(
  stations: Station[],
  {
    priceKey,
    favorites,
    now = new Date(),
  }: {
    priceKey: FuelKey;
    favorites: Iterable<string>;
    now?: Date;
  },
): LegacyStationView[] {
  const baseViews = buildStationBases(stations);
  const views = getFuelViews(baseViews, priceKey);
  const favoriteSet =
    favorites instanceof Set ? favorites : new Set(favorites);
  const openStatuses = buildOpenStatusMap(views, now);

  return views.map((view) => ({
    ...view,
    isOpen: openStatuses.get(view.station.IDEESS) ?? null,
    isFavorite: favoriteSet.has(view.station.IDEESS),
  }));
}
