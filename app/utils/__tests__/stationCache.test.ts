import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  clearStationsCache,
  getCachedStations,
  setCachedStations,
} from '../stationCache';
import type { Station } from '../../types/station';

const station = { IDEESS: '001' } as Station;

describe('stationCache', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T10:00:00Z'));
    clearStationsCache();
  });

  afterEach(() => {
    vi.useRealTimers();
    clearStationsCache();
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
  });
});
