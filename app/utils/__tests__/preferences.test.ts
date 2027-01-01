import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  clearRememberedRegion,
  readPreferences,
  writePreferences,
} from '../preferences';

const STORAGE_KEY = 'gasStationsPreferences';

describe('preferences', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('reads valid versioned preferences', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        regionCode: '01',
        fuel: 'gasoleo-a',
      }),
    );

    expect(readPreferences()).toEqual({
      regionCode: '01',
      fuel: 'gasoleo-a',
    });
  });

  it('returns null for missing, corrupt or wrong-version data', () => {
    expect(readPreferences()).toBeNull();

    localStorage.setItem(STORAGE_KEY, '{broken');
    expect(readPreferences()).toBeNull();

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 2, regionCode: '01' }),
    );
    expect(readPreferences()).toBeNull();
  });

  it('drops invalid region and fuel values while keeping valid ones', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        regionCode: 'abc',
        fuel: 'gasoleo-a',
      }),
    );
    expect(readPreferences()).toEqual({ fuel: 'gasoleo-a' });

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        regionCode: '01',
        fuel: 'unknown',
      }),
    );
    expect(readPreferences()).toEqual({ regionCode: '01' });
  });

  it('merges changes and persists both region and fuel', () => {
    writePreferences({ regionCode: '01' });
    writePreferences({ fuel: 'gasolina98' });

    expect(readPreferences()).toEqual({
      regionCode: '01',
      fuel: 'gasolina98',
    });
  });

  it('persists and validates the selected theme', () => {
    writePreferences({ regionCode: '01', theme: 'dark' });

    expect(readPreferences()).toEqual({
      regionCode: '01',
      theme: 'dark',
    });

    writePreferences({ theme: 'light' });
    expect(readPreferences()).toEqual({
      regionCode: '01',
      theme: 'light',
    });

    writePreferences({ theme: 'invalid' as never });
    expect(readPreferences()).toEqual({
      regionCode: '01',
      theme: 'light',
    });
  });

  it('drops invalid stored themes while keeping other preferences', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        regionCode: '01',
        theme: 'sepia',
      }),
    );

    expect(readPreferences()).toEqual({ regionCode: '01' });
  });

  it('clears the theme while preserving region and fuel', () => {
    writePreferences({ regionCode: '01', fuel: 'gasolina98', theme: 'dark' });
    writePreferences({ theme: null });

    expect(readPreferences()).toEqual({
      regionCode: '01',
      fuel: 'gasolina98',
    });
  });

  it('clears the remembered region while preserving fuel', () => {
    writePreferences({ regionCode: '01', fuel: 'gasoleo-premium' });
    clearRememberedRegion();

    expect(readPreferences()).toEqual({ fuel: 'gasoleo-premium' });
  });

  it('ignores invalid patches', () => {
    writePreferences({ regionCode: '01', fuel: 'gasolina98' });
    writePreferences({
      regionCode: 'invalid',
      fuel: 'invalid' as never,
    });

    expect(readPreferences()).toEqual({
      regionCode: '01',
      fuel: 'gasolina98',
    });
  });

  it('returns null without window', () => {
    vi.stubGlobal('window', undefined);
    expect(readPreferences()).toBeNull();
    expect(() => writePreferences({ regionCode: '01' })).not.toThrow();
  });

  it('tolerates localStorage errors and quota failures', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });

    expect(() => writePreferences({ regionCode: '01' })).not.toThrow();
  });

  it('returns null when localStorage is inaccessible', () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, 'localStorage');
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('Storage disabled');
      },
    });

    try {
      expect(readPreferences()).toBeNull();
      expect(() => writePreferences({ regionCode: '01' })).not.toThrow();
    } finally {
      if (descriptor) {
        Object.defineProperty(window, 'localStorage', descriptor);
      }
    }
  });
});
