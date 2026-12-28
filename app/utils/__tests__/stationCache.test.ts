import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  clearStationsCache,
  getCachedStations,
  setCachedStations,
  MAX_PERSISTED_REGIONS,
} from '../stationCache';
import type { Station } from '../../types/station';

const station = { IDEESS: '001' } as Station;
const PREFIX = 'gasStationsCache:v1:';

function persistedEntry(regionCode: string, value: unknown): string {
  return JSON.stringify({
    version: 1,
    regionCode,
    stations: [station],
    expiresAt: Date.now() + 10 * 60 * 1000,
    lastAccessedAt: Date.now(),
    ...(typeof value === 'object' && value !== null ? value : {}),
  });
}

function storedKeys(): string[] {
  const keys: string[] = [];
  for (let index = 0; index < sessionStorage.length; index += 1) {
    const key = sessionStorage.key(index);
    if (key) keys.push(key);
  }
  return keys.filter((key) => key.startsWith(PREFIX)).sort();
}

describe('stationCache', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T10:00:00Z'));
    clearStationsCache();
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    clearStationsCache();
    sessionStorage.clear();
  });

  it('returns cached stations before expiry', () => {
    setCachedStations('01', [station]);
    expect(getCachedStations('01')).toEqual([station]);
  });

  it('returns null for unknown region', () => {
    expect(getCachedStations('99')).toBeNull();
  });

  it('expires entries after the TTL', () => {
    setCachedStations('01', [station]);
    vi.advanceTimersByTime(10 * 60 * 1000);
    expect(getCachedStations('01')).toBeNull();
    expect(sessionStorage.getItem(`${PREFIX}01`)).toBeNull();
  });

  it('restores persisted stations after an in-memory reset', async () => {
    setCachedStations('01', [station]);
    expect(sessionStorage.getItem(`${PREFIX}01`)).not.toBeNull();

    vi.resetModules();
    const reloaded = await import('../stationCache');

    expect(reloaded.getCachedStations('01')).toEqual([station]);
  });

  it('ignores invalid persisted entries and removes them', () => {
    sessionStorage.setItem(`${PREFIX}01`, '{not-json');
    sessionStorage.setItem(`${PREFIX}02`, persistedEntry('02', { version: 2 }));
    sessionStorage.setItem(`${PREFIX}03`, persistedEntry('99', {}));
    sessionStorage.setItem(
      `${PREFIX}04`,
      persistedEntry('04', { expiresAt: Date.now() - 1 }),
    );
    sessionStorage.setItem(`${PREFIX}05`, persistedEntry('05', { stations: 'x' }));

    for (const regionCode of ['01', '02', '03', '04', '05']) {
      expect(getCachedStations(regionCode)).toBeNull();
      expect(sessionStorage.getItem(`${PREFIX}${regionCode}`)).toBeNull();
    }
  });

  it('keeps at most three persisted regions and evicts the least recently used', () => {
    setCachedStations('01', [station]);
    vi.advanceTimersByTime(1000);
    setCachedStations('02', [station]);
    vi.advanceTimersByTime(1000);
    setCachedStations('03', [station]);
    vi.advanceTimersByTime(1000);
    getCachedStations('01');
    vi.advanceTimersByTime(1000);
    setCachedStations('04', [station]);

    expect(MAX_PERSISTED_REGIONS).toBe(3);
    expect(storedKeys()).toEqual([
      `${PREFIX}01`,
      `${PREFIX}03`,
      `${PREFIX}04`,
    ]);
  });

  it('evicts the oldest persisted region and retries once on quota errors', () => {
    setCachedStations('01', [station]);
    vi.advanceTimersByTime(1000);
    setCachedStations('02', [station]);
    vi.advanceTimersByTime(1000);
    setCachedStations('03', [station]);

    const originalSetItem = Storage.prototype.setItem;
    let failures = 1;
    const setItemSpy = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(function (this: Storage, key: string, value: string) {
        if (key === `${PREFIX}04` && failures > 0) {
          failures -= 1;
          throw new DOMException('Quota exceeded', 'QuotaExceededError');
        }
        return originalSetItem.call(this, key, value);
      });

    setCachedStations('04', [station]);

    expect(setItemSpy).toHaveBeenCalledWith(
      `${PREFIX}04`,
      expect.any(String),
    );
    expect(storedKeys()).toEqual([`${PREFIX}03`, `${PREFIX}04`]);
  });

  it('keeps working in memory when storage keeps failing', () => {
    setCachedStations('01', [station]);

    const originalSetItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      key: string,
      value: string,
    ) {
      if (key === `${PREFIX}02`) {
        throw new DOMException('Quota exceeded', 'QuotaExceededError');
      }
      return originalSetItem.call(this, key, value);
    });

    expect(() => setCachedStations('02', [station])).not.toThrow();
    expect(getCachedStations('02')).toEqual([station]);
    expect(sessionStorage.getItem(`${PREFIX}02`)).toBeNull();
  });

  it('continues without persistence when sessionStorage is unavailable', () => {
    vi.spyOn(window, 'sessionStorage', 'get').mockImplementation(() => {
      throw new Error('blocked');
    });

    expect(() => setCachedStations('01', [station])).not.toThrow();
    expect(getCachedStations('01')).toEqual([station]);
  });

  it('clears only its own versioned sessionStorage keys', () => {
    sessionStorage.setItem('unrelated', 'keep');
    sessionStorage.setItem('gasStationsCache:v0:01', 'keep-old-version');
    setCachedStations('01', [station]);

    clearStationsCache();

    expect(sessionStorage.getItem('unrelated')).toBe('keep');
    expect(sessionStorage.getItem('gasStationsCache:v0:01')).toBe(
      'keep-old-version',
    );
    expect(sessionStorage.getItem(`${PREFIX}01`)).toBeNull();
  });
});
