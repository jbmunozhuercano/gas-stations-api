import type { Station } from '../types/station';
import { STATIONS_CACHE_TTL_MS } from '../constants/network';

const STORAGE_PREFIX = 'gasStationsCache:v1:';
const PERSISTED_VERSION = 1;
export const MAX_PERSISTED_REGIONS = 3;

type CacheEntry = {
  version: typeof PERSISTED_VERSION;
  regionCode: string;
  stations: Station[];
  expiresAt: number;
  lastAccessedAt: number;
};

const cache = new Map<string, CacheEntry>();

function getSessionStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function isCacheEntry(
  value: unknown,
  expectedRegionCode?: string,
): value is CacheEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Partial<CacheEntry>;
  return (
    entry.version === PERSISTED_VERSION &&
    typeof entry.regionCode === 'string' &&
    (!expectedRegionCode || entry.regionCode === expectedRegionCode) &&
    Array.isArray(entry.stations) &&
    typeof entry.expiresAt === 'number' &&
    Number.isFinite(entry.expiresAt) &&
    typeof entry.lastAccessedAt === 'number' &&
    Number.isFinite(entry.lastAccessedAt)
  );
}

function safeRemove(storage: Storage, key: string): void {
  try {
    storage.removeItem(key);
  } catch {
    // Storage can be unavailable or throw in restricted contexts.
  }
}

function readStoredEntry(
  storage: Storage,
  key: string,
  regionCode: string,
  now: number,
): CacheEntry | null {
  let raw: string | null;
  try {
    raw = storage.getItem(key);
  } catch {
    return null;
  }
  if (!raw) return null;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isCacheEntry(parsed, regionCode) || now >= parsed.expiresAt) {
      safeRemove(storage, key);
      return null;
    }
    return parsed;
  } catch {
    safeRemove(storage, key);
    return null;
  }
}

function getStoredEntries(
  storage: Storage,
  now: number,
  excludeRegionCode?: string,
): CacheEntry[] {
  const entries: CacheEntry[] = [];
  try {
    for (let index = storage.length - 1; index >= 0; index -= 1) {
      const key = storage.key(index);
      if (!key?.startsWith(STORAGE_PREFIX)) continue;
      const regionCode = key.slice(STORAGE_PREFIX.length);
      if (regionCode === excludeRegionCode) continue;
      const entry = readStoredEntry(storage, key, regionCode, now);
      if (entry) entries.push(entry);
    }
  } catch {
    return entries;
  }
  return entries;
}

function safeSetEntry(storage: Storage, entry: CacheEntry): boolean {
  try {
    storage.setItem(
      `${STORAGE_PREFIX}${entry.regionCode}`,
      JSON.stringify(entry),
    );
    return true;
  } catch {
    return false;
  }
}

function persistEntry(entry: CacheEntry, now: number): void {
  const storage = getSessionStorage();
  if (!storage) return;

  const others = getStoredEntries(storage, now, entry.regionCode).sort(
    (a, b) =>
      a.lastAccessedAt - b.lastAccessedAt ||
      a.regionCode.localeCompare(b.regionCode),
  );

  const entries = [...others, entry].sort(
    (a, b) =>
      a.lastAccessedAt - b.lastAccessedAt ||
      a.regionCode.localeCompare(b.regionCode),
  );

  while (entries.length > MAX_PERSISTED_REGIONS) {
    const oldest = entries.shift();
    if (oldest) safeRemove(storage, `${STORAGE_PREFIX}${oldest.regionCode}`);
  }

  if (safeSetEntry(storage, entry)) return;

  const oldestOther = entries.find(
    (candidate) => candidate.regionCode !== entry.regionCode,
  );
  if (oldestOther) {
    safeRemove(storage, `${STORAGE_PREFIX}${oldestOther.regionCode}`);
    if (safeSetEntry(storage, entry)) return;
  }

  safeRemove(storage, `${STORAGE_PREFIX}${entry.regionCode}`);
}

export function getCachedStations(regionCode: string): Station[] | null {
  const now = Date.now();
  const cached = cache.get(regionCode);

  if (cached) {
    if (now >= cached.expiresAt) {
      cache.delete(regionCode);
      const storage = getSessionStorage();
      if (storage) safeRemove(storage, `${STORAGE_PREFIX}${regionCode}`);
    } else {
      const refreshed = { ...cached, lastAccessedAt: now };
      cache.set(regionCode, refreshed);
      persistEntry(refreshed, now);
      return refreshed.stations;
    }
  }

  const storage = getSessionStorage();
  if (!storage) return null;

  getStoredEntries(storage, now);
  const entry = readStoredEntry(
    storage,
    `${STORAGE_PREFIX}${regionCode}`,
    regionCode,
    now,
  );
  if (!entry) return null;

  const hydrated = { ...entry, lastAccessedAt: now };
  cache.set(regionCode, hydrated);
  persistEntry(hydrated, now);
  return hydrated.stations;
}

export function setCachedStations(regionCode: string, stations: Station[]): void {
  const now = Date.now();
  const entry: CacheEntry = {
    version: PERSISTED_VERSION,
    regionCode,
    stations,
    expiresAt: now + STATIONS_CACHE_TTL_MS,
    lastAccessedAt: now,
  };
  cache.set(regionCode, entry);
  persistEntry(entry, now);
}

export function clearStationsCache(): void {
  cache.clear();
  const storage = getSessionStorage();
  if (!storage) return;

  try {
    for (let index = storage.length - 1; index >= 0; index -= 1) {
      const key = storage.key(index);
      if (key?.startsWith(STORAGE_PREFIX)) safeRemove(storage, key);
    }
  } catch {
    // Ignore unavailable storage.
  }
}
