type GasStationsMapModule = typeof import('../components/GasStationsMap');
type ImportMap = () => Promise<GasStationsMapModule>;

interface NavigatorWithConnection extends Navigator {
  connection?: {
    saveData?: boolean;
  };
}

export interface GasStationsMapLoader {
  load: () => Promise<GasStationsMapModule>;
  preload: () => void;
}

function shouldSkipPreload(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (navigator as NavigatorWithConnection).connection?.saveData === true;
}

export function createMapLoader(
  importMap: ImportMap = () => import('../components/GasStationsMap'),
): GasStationsMapLoader {
  let promise: Promise<GasStationsMapModule> | null = null;
  let scheduled = false;

  const load = () => {
    if (!promise) {
      promise = importMap().catch((error: unknown) => {
        promise = null;
        throw error;
      });
    }
    return promise;
  };

  const preload = () => {
    if (scheduled || shouldSkipPreload() || typeof window === 'undefined') {
      return;
    }
    scheduled = true;
    let started = false;

    const start = () => {
      if (started) return;
      started = true;
      void load().catch(() => {
        scheduled = false;
        started = false;
      });
    };

    if (typeof window.requestIdleCallback === 'function') {
      const fallbackId = window.setTimeout(start, 1000);
      window.requestIdleCallback(
        () => {
          window.clearTimeout(fallbackId);
          start();
        },
        { timeout: 1000 },
      );
      return;
    }

    start();
  };

  return { load, preload };
}

export const { load: loadGasStationsMap, preload: preloadGasStationsMap } =
  createMapLoader();
