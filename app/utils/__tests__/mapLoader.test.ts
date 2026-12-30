import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createMapLoader } from '../mapLoader';

type MapModule = { default: (typeof import('../components/GasStationsMap'))['default'] };

function makeImportMap() {
  const loadedModule = { default: vi.fn() } as unknown as MapModule;
  return {
    loadedModule,
    importMap: vi.fn(() => Promise.resolve(loadedModule)),
  };
}

describe('createMapLoader', () => {
  const originalIdle = window.requestIdleCallback;
  const originalCancelIdle = window.cancelIdleCallback;

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    Object.defineProperty(window, 'requestIdleCallback', {
      configurable: true,
      value: originalIdle,
    });
    Object.defineProperty(window, 'cancelIdleCallback', {
      configurable: true,
      value: originalCancelIdle,
    });
    delete (navigator as Navigator & { connection?: unknown }).connection;
  });

  it('caches a single import promise for load and repeated preloads', async () => {
    const { importMap, loadedModule } = makeImportMap();
    const loader = createMapLoader(importMap);

    const first = loader.load();
    const second = loader.load();
    loader.preload();
    loader.preload();

    expect(first).toBe(second);
    expect(importMap).toHaveBeenCalledTimes(1);
    await expect(first).resolves.toBe(loadedModule);
    loader.preload();
    expect(importMap).toHaveBeenCalledTimes(1);
  });

  it('schedules preload with requestIdleCallback and a timeout fallback', async () => {
    const idleCallbacks: Array<() => void> = [];
    Object.defineProperty(window, 'requestIdleCallback', {
      configurable: true,
      value: vi.fn((callback: () => void) => {
        idleCallbacks.push(callback);
        return 1;
      }),
    });
    const { importMap } = makeImportMap();
    const loader = createMapLoader(importMap);

    loader.preload();
    expect(importMap).not.toHaveBeenCalled();
    expect(window.requestIdleCallback).toHaveBeenCalledTimes(1);

    idleCallbacks[0]();
    expect(importMap).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1000);
    expect(importMap).toHaveBeenCalledTimes(1);
  });

  it('uses the timeout fallback when the idle callback does not run', async () => {
    Object.defineProperty(window, 'requestIdleCallback', {
      configurable: true,
      value: vi.fn(() => 1),
    });
    const { importMap } = makeImportMap();
    const loader = createMapLoader(importMap);

    loader.preload();
    expect(importMap).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1000);
    expect(importMap).toHaveBeenCalledTimes(1);
  });

  it('preloads immediately when requestIdleCallback is unavailable', async () => {
    Object.defineProperty(window, 'requestIdleCallback', {
      configurable: true,
      value: undefined,
    });
    const { importMap } = makeImportMap();
    const loader = createMapLoader(importMap);

    loader.preload();

    expect(importMap).toHaveBeenCalledTimes(1);
    await Promise.resolve();
  });

  it('skips preload when saveData is enabled', async () => {
    Object.defineProperty(navigator, 'connection', {
      configurable: true,
      value: { saveData: true },
    });
    const { importMap } = makeImportMap();
    const loader = createMapLoader(importMap);

    loader.preload();
    await vi.advanceTimersByTimeAsync(2000);

    expect(importMap).not.toHaveBeenCalled();
  });

  it('ignores import errors and allows a later retry', async () => {
    Object.defineProperty(window, 'requestIdleCallback', {
      configurable: true,
      value: undefined,
    });
    const importMap = vi
      .fn<() => Promise<MapModule>>()
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce({ default: vi.fn() } as unknown as MapModule);
    const loader = createMapLoader(importMap);

    expect(() => loader.preload()).not.toThrow();
    await Promise.resolve();
    await Promise.resolve();

    loader.preload();
    await Promise.resolve();

    expect(importMap).toHaveBeenCalledTimes(2);
  });
});
