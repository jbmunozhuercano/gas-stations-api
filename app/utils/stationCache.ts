import type { Station } from '../types/station';
import { STATIONS_CACHE_TTL_MS } from '../constants/network';

type CacheEntry = {
  stations: Station[];
  expiresAt: number;
};

const cache = new Map<string, CacheEntry>();

export function getCachedStations(regionCode: string): Station[] | null {
  const entry = cache.get(regionCode);
  if (!entry) return null;
  if (Date.now() >= entry.expiresAt) {
    cache.delete(regionCode);
    return null;
  }
  return entry.stations;
}

export function setCachedStations(regionCode: string, stations: Station[]): void {
  cache.set(regionCode, {
    stations,
    expiresAt: Date.now() + STATIONS_CACHE_TTL_MS,
  });
}

export function clearStationsCache(): void {
  cache.clear();
}
