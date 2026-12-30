'use client';
import { useState, useEffect, useMemo, useCallback, useRef, JSX } from 'react';
import dynamic from 'next/dynamic';
import { Select } from './components/Select';
import { InputField } from './components/InputField';
import { GasTypeSelector } from './components/GasTypeSelector';
import { LocationButton } from './components/LocationButton';
import { ClearButton } from './components/ClearButton';
import { FilterToggleButton } from './components/FilterToggleButton';
import { MapLegend } from './components/MapLegend';
import { MapErrorBoundary } from './components/MapErrorBoundary';
import { QuickCommunities } from './components/QuickCommunities';
import { StationList } from './components/StationList';
import { useGeolocation } from './hooks/useGeolocation';
import { useDebouncedCallback } from './hooks/useDebouncedCallback';
import { useKeyboardInset } from './hooks/useKeyboardInset';
import {
  DEFAULT_FUEL_KEY,
  getFuelByKey,
  getFuelBySlug,
  isFuelKey,
  type FuelKey,
} from './constants/fuels';
import { filterStationsByDistance } from './utils/distance';
import { getFavorites, toggleFavorite } from './utils/favorites';
import { loadCommunities } from './utils/communities';
import {
  clearRememberedRegion,
  readPreferences,
  writePreferences,
} from './utils/preferences';
import {
  buildShareStateUrl,
  getFuelKeyFromSlug,
  isStationSort,
  parseShareState,
  type StationSort,
} from './utils/shareState';
import { shareOrCopyUrl, type ShareResult } from './utils/shareUrl';
import { filterOpenStations } from './utils/stationSort';
import { getCheapestStationId } from './utils/stationInsights';
import {
  filterStationsBySearch,
  normalizeSearchText,
} from './utils/search';
import { getCachedStations, setCachedStations } from './utils/stationCache';
import {
  buildOpenStatusMap,
  buildStationBases,
  getFuelViews,
  type StationView,
} from './utils/stationView';
import {
  loadGasStationsMap,
  preloadGasStationsMap,
} from './utils/mapLoader';
import { REQUEST_TIMEOUT_MS } from './constants/network';
import { REGION_CENTERS } from './constants/regionCenters';
import { stationsByRegionUrl } from './constants/ministryApi';

import type { Station } from './types/station';

function MapLoadingFallback(): JSX.Element {
  return (
    <div className="flex h-[54svh] min-h-[380px] w-full items-center justify-center border-y border-line bg-surface-muted sm:h-[500px] lg:h-[clamp(580px,70vh,700px)] lg:min-h-[580px] lg:rounded-panel lg:border lg:border-line">
      <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/95 px-3.5 py-2 text-xs font-medium text-ink-soft shadow-float backdrop-blur-sm">
        <span
          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-line border-t-accent"
          aria-hidden="true"
        />
        Cargando mapa…
      </span>
    </div>
  );
}

const GasStationsMap = dynamic(
  () => loadGasStationsMap().then((mod) => mod.default),
  {
    ssr: false,
    loading: MapLoadingFallback,
  },
);

const STATIONS_ERROR_MESSAGE =
  'No se pudieron cargar las gasolineras. Comprueba tu conexión e inténtalo de nuevo.';
const SEARCH_DEBOUNCE_MS = 300;
const CLOCK_TICK_MS = 60_000;

function getAveragePrice(views: StationView[]): number {
  let total = 0;
  let count = 0;
  for (const view of views) {
    if (Number.isFinite(view.priceValue)) {
      total += view.priceValue;
      count += 1;
    }
  }
  if (count === 0) return 0;
  return total / count;
}

function getScrollBehavior(): ScrollBehavior {
  if (typeof window === 'undefined') return 'smooth';
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 'auto'
    : 'smooth';
}

export default function Home(): JSX.Element {
  const [regionCode, setRegionCode] = useState('');
  const [stations, setStations] = useState<Station[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [retryToken, setRetryToken] = useState(0);
  const [useLocation, setUseLocation] = useState(false);
  const [locationRequested, setLocationRequested] = useState(false);
  const [focusedStation, setFocusedStation] = useState<Station | null>(null);
  const [focusNonce, setFocusNonce] = useState(0);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [selectedFuel, setSelectedFuel] = useState<FuelKey>(DEFAULT_FUEL_KEY);
  const [hydrated, setHydrated] = useState(false);
  const [sharedStationId, setSharedStationId] = useState<string | null>(null);
  const [mapBoundaryKey, setMapBoundaryKey] = useState(0);
  const [openOnly, setOpenOnly] = useState(false);
  const [sort, setSort] = useState<StationSort>('precio');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [referenceNow, setReferenceNow] = useState(() => new Date());
  const mapRowRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const hydratedRef = useRef(false);
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setFavorites(getFavorites());
  }, []);

  useKeyboardInset(headerRef);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const update = () =>
      document.documentElement.style.setProperty(
        '--nav-h',
        `${header.offsetHeight}px`,
      );
    update();
    const observer = new ResizeObserver(update);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current) {
        clearTimeout(scrollTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const intervalId = setInterval(() => {
      setReferenceNow(new Date());
    }, CLOCK_TICK_MS);
    return () => clearInterval(intervalId);
  }, []);

  const {
    latitude,
    longitude,
    error: locationError,
    loading: locationLoading,
    getCurrentLocation,
    clearError,
  } = useGeolocation();

  const hasCoordinates = latitude !== null && longitude !== null;
  const hasActiveLocation = useLocation && hasCoordinates;
  const effectiveSort: StationSort =
    sort === 'distancia' && !hasActiveLocation ? 'precio' : sort;
  const activeOptionCount =
    (openOnly ? 1 : 0) + (effectiveSort !== 'precio' ? 1 : 0);
  const canClear = Boolean(
    regionCode ||
      inputValue.trim() ||
      searchTerm.trim() ||
      useLocation ||
      locationRequested ||
      openOnly ||
      effectiveSort !== 'precio',
  );

  useEffect(() => {
    if (sort === 'distancia' && !hasActiveLocation) {
      setSort('precio');
    }
  }, [sort, hasActiveLocation]);

  useEffect(() => {
    if (!locationRequested || locationLoading) return;

    if (locationError) {
      setLocationRequested(false);
      return;
    }

    if (latitude !== null && longitude !== null) {
      setUseLocation(true);
      setLocationRequested(false);
    }
  }, [
    locationRequested,
    locationLoading,
    latitude,
    longitude,
    locationError,
  ]);

  const debouncedFilter = useDebouncedCallback((term: string) => {
    setSearchTerm(term);
  }, SEARCH_DEBOUNCE_MS);

  useEffect(() => {
    if (!regionCode) {
      setStations([]);
      setError('');
      setLoading(false);
      return;
    }

    const cached = getCachedStations(regionCode);
    if (cached) {
      setStations(cached);
      setError('');
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    let timedOut = false;
    let active = true;
    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, REQUEST_TIMEOUT_MS);

    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await fetch(stationsByRegionUrl(regionCode), {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('Error al obtener datos');
        const data = await response.json();
        if (!active) return;
        const nextStations: Station[] = Array.isArray(data?.ListaEESSPrecio)
          ? data.ListaEESSPrecio
          : [];
        setCachedStations(regionCode, nextStations);
        setStations(nextStations);
      } catch {
        if (!active) return;
        setError(
          timedOut
            ? 'La solicitud ha tardado demasiado. Inténtalo de nuevo.'
            : STATIONS_ERROR_MESSAGE,
        );
      } finally {
        clearTimeout(timeoutId);
        if (active) setLoading(false);
      }
    };

    load();

    return () => {
      active = false;
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [regionCode, retryToken]);

  const filteredStations = useMemo(() => {
    if (!regionCode || stations.length === 0) return [];
    if (useLocation && latitude !== null && longitude !== null) {
      return filterStationsByDistance(stations, latitude, longitude, 3);
    }
    if (!normalizeSearchText(searchTerm)) return stations;
    return filterStationsBySearch(stations, searchTerm);
  }, [stations, searchTerm, useLocation, latitude, longitude, regionCode]);

  const baseViews = useMemo(
    () => buildStationBases(filteredStations),
    [filteredStations],
  );

  const stationViews = useMemo(
    () => getFuelViews(baseViews, selectedFuel),
    [baseViews, selectedFuel],
  );

  const favoriteIds = useMemo(() => new Set(favorites), [favorites]);

  const openById = useMemo(
    () => buildOpenStatusMap(stationViews, referenceNow),
    [stationViews, referenceNow],
  );

  const displayViews = useMemo(
    () => (openOnly ? filterOpenStations(stationViews, openById) : stationViews),
    [openOnly, stationViews, openById],
  );

  const cheapestStationId = useMemo(
    () => getCheapestStationId(displayViews),
    [displayViews],
  );

  const handleMarkerSelect = useCallback((station: Station) => {
    setSharedStationId(null);
    setFocusedStation(station);
  }, []);

  const handleStationClick = useCallback((station: Station) => {
    setSharedStationId(null);
    setFocusedStation(station);
    setFocusNonce((n) => n + 1);
    if (scrollTimerRef.current) {
      clearTimeout(scrollTimerRef.current);
    }
    scrollTimerRef.current = setTimeout(() => {
      scrollTimerRef.current = null;
      mapRowRef.current?.scrollIntoView({
        behavior: getScrollBehavior(),
        block: 'start',
      });
    }, 150);
  }, []);

  const applyRegion = useCallback(
    (code: string, options: { resetSearch?: boolean } = {}) => {
      debouncedFilter.cancel();
      const cached = code ? getCachedStations(code) : null;
      setRegionCode(code);
      setStations(cached ?? []);
      setLoading(Boolean(code) && !cached);
      setError('');
      setUseLocation(false);
      setLocationRequested(false);
      if (options.resetSearch !== false) {
        setInputValue('');
        setSearchTerm('');
      }
      setFocusedStation(null);
      clearError();
    },
    [debouncedFilter, clearError],
  );

  const handleRegionChange = useCallback(
    (code: string) => {
      if (code) preloadGasStationsMap();
      setSharedStationId(null);
      applyRegion(code);
      if (code) {
        writePreferences({ regionCode: code });
      } else {
        clearRememberedRegion();
        setOpenOnly(false);
        setSort('precio');
      }
    },
    [applyRegion],
  );

  useEffect(() => {
    let cancelled = false;
    const share = parseShareState(window.location.search);
    const preferences = readPreferences();

    if (share.query !== undefined) {
      setInputValue(share.query);
      setSearchTerm(share.query);
    }

    if (share.stationId) {
      setSharedStationId(share.stationId);
    }

    if (share.openOnly) {
      setOpenOnly(true);
    }
    if (share.sort) {
      setSort(share.sort === 'distancia' ? 'precio' : share.sort);
    }

    const urlFuel = share.fuelSlug
      ? getFuelKeyFromSlug(share.fuelSlug)
      : undefined;
    const preferredFuel = preferences?.fuel
      ? getFuelBySlug(preferences.fuel)?.key
      : undefined;
    if (urlFuel) {
      setSelectedFuel(urlFuel);
    } else if (preferredFuel) {
      setSelectedFuel(preferredFuel);
    }

    const finishHydration = () => {
      if (cancelled) return;
      hydratedRef.current = true;
      setHydrated(true);
    };

    if (share.regionCode) {
      const requestedRegion = share.regionCode;
      loadCommunities()
        .then((communities) => {
          if (cancelled) return;
          if (communities.some((community) => community.IDCCAA === requestedRegion)) {
            applyRegion(requestedRegion, { resetSearch: false });
          }
          finishHydration();
        })
        .catch(() => {
          finishHydration();
        });
    } else {
      if (preferences?.regionCode) {
        applyRegion(preferences.regionCode, { resetSearch: false });
      }
      finishHydration();
    }

    return () => {
      cancelled = true;
    };
  }, [applyRegion]);

  useEffect(() => {
    if (!sharedStationId || !hydrated || loading) return;

    if (regionCode) {
      const station = displayViews.find(
        (view) => view.station.IDEESS === sharedStationId,
      );
      if (station) {
        setFocusedStation(station.station);
        setFocusNonce((n) => n + 1);
      }
    }
    setSharedStationId(null);
  }, [sharedStationId, hydrated, loading, regionCode, displayViews]);

  useEffect(() => {
    if (!hydrated || !hydratedRef.current) return;

    const nextUrl = buildShareStateUrl(window.location.href, {
      regionCode: regionCode || undefined,
      query: searchTerm,
      fuelSlug: getFuelByKey(selectedFuel)?.slug,
      stationId: focusedStation?.IDEESS ?? sharedStationId ?? undefined,
      openOnly,
      sort: effectiveSort,
    });
    window.history.replaceState(null, '', nextUrl);
  }, [
    hydrated,
    regionCode,
    searchTerm,
    selectedFuel,
    focusedStation,
    sharedStationId,
    openOnly,
    effectiveSort,
  ]);

  const handleRetry = useCallback(() => {
    if (!regionCode) return;
    setError('');
    setLoading(true);
    setRetryToken((n) => n + 1);
  }, [regionCode]);

  const handleLocationClick = useCallback(() => {
    if (!regionCode) return;
    debouncedFilter.cancel();
    setSharedStationId(null);
    setUseLocation(false);
    setInputValue('');
    setSearchTerm('');
    setFocusedStation(null);
    setError('');
    setLocationRequested(true);
    clearError();
    getCurrentLocation();
  }, [regionCode, debouncedFilter, clearError, getCurrentLocation]);

  const clearSearch = useCallback(() => {
    debouncedFilter.cancel();
    setSharedStationId(null);
    setInputValue('');
    setSearchTerm('');
    setUseLocation(false);
    setLocationRequested(false);
    setFocusedStation(null);
    setError('');
    clearError();
  }, [debouncedFilter, clearError]);

  const clearOpenFilter = useCallback(() => {
    setOpenOnly(false);
  }, []);

  const clearSelections = useCallback(() => {
    setSharedStationId(null);
    setOpenOnly(false);
    setSort('precio');
    applyRegion('');
    clearRememberedRegion();
  }, [applyRegion]);

  const handleToggleFavorite = useCallback((ideess: string) => {
    const updated = toggleFavorite(ideess);
    setFavorites(updated);
  }, []);

  const handleInputChange = useCallback(
    (value: string) => {
      setInputValue(value);
      setLocationRequested(false);
      debouncedFilter.run(value);
      setError('');
      clearError();
    },
    [debouncedFilter, clearError],
  );

  const handleFuelChange = useCallback(
    (key: string) => {
      if (!isFuelKey(key)) return;
      setSelectedFuel(key);
      const fuel = getFuelByKey(key);
      if (fuel) writePreferences({ fuel: fuel.slug });
      clearError();
    },
    [clearError],
  );

  const handleSortChange = useCallback(
    (value: string) => {
      if (!isStationSort(value)) return;
      if (value === 'distancia' && !hasActiveLocation) return;
      setSort(value);
    },
    [hasActiveLocation],
  );

  const handleShareStation = useCallback(
    async (station: Station): Promise<ShareResult> => {
      const path = buildShareStateUrl(window.location.href, {
        regionCode: regionCode || undefined,
        query: searchTerm,
        fuelSlug: getFuelByKey(selectedFuel)?.slug,
        stationId: station.IDEESS,
        openOnly,
        sort: effectiveSort,
      });
      const url = new URL(path, window.location.origin).toString();
      return shareOrCopyUrl({
        title: `${station.Rótulo} · Precios de combustible`,
        text: `Consulta el precio y el horario de ${station.Rótulo} en ${station.Municipio}.`,
        url,
      });
    },
    [regionCode, searchTerm, selectedFuel, openOnly, effectiveSort],
  );

  const center = useMemo<{ lat: number; lon: number }>(() => {
    if (useLocation && hasCoordinates) {
      return { lat: latitude, lon: longitude };
    }

    let sumLat = 0;
    let sumLon = 0;
    let count = 0;
    for (const view of displayViews) {
      if (Number.isFinite(view.lat) && Number.isFinite(view.lon)) {
        sumLat += view.lat;
        sumLon += view.lon;
        count += 1;
      }
    }
    if (count > 0) {
      return { lat: sumLat / count, lon: sumLon / count };
    }

    const regionCenter = regionCode ? REGION_CENTERS[regionCode] : undefined;
    if (regionCenter) {
      return { lat: regionCenter[0], lon: regionCenter[1] };
    }
    return { lat: 40.4168, lon: -3.7038 };
  }, [useLocation, hasCoordinates, latitude, longitude, displayViews, regionCode]);

  const fallbackZoom = useMemo(() => {
    if (useLocation && hasCoordinates) return 12;
    if (searchTerm) return 10;
    if (regionCode && REGION_CENTERS[regionCode]) return 7;
    return 6;
  }, [useLocation, hasCoordinates, searchTerm, regionCode]);

  const mapViewKey = useMemo(() => {
    const sample =
      displayViews.length > 0
        ? `${displayViews.length}:${displayViews[0].station.IDEESS}:${displayViews[displayViews.length - 1].station.IDEESS}`
        : '0';
    const searchKey =
      useLocation && hasCoordinates
        ? `loc:${latitude},${longitude}`
        : `search:${normalizeSearchText(searchTerm)}`;
    return `${regionCode}|${searchKey}|${sample}`;
  }, [
    regionCode,
    searchTerm,
    useLocation,
    hasCoordinates,
    latitude,
    longitude,
    displayViews,
  ]);

  const showDistance = !!(useLocation && hasCoordinates);
  const showMap = Boolean(regionCode);

  const averagePrice = useMemo(
    () => getAveragePrice(displayViews),
    [displayViews],
  );

  const selectedFuelLabel = useMemo(
    () => getFuelByKey(selectedFuel)?.label ?? String(selectedFuel),
    [selectedFuel],
  );

  const hasSearch = normalizeSearchText(searchTerm).length > 0;
  const searchHasResults = filteredStations.length > 0;
  const filteredByOpenOnly =
    openOnly && searchHasResults && displayViews.length === 0;
  const showEmptyState =
    !!regionCode && !loading && !error && displayViews.length === 0;

  let emptyMessage = 'No hay gasolineras disponibles en esta comunidad.';
  let emptyActionLabel: string | null = null;
  let emptyAction: (() => void) | null = null;
  if (filteredByOpenOnly) {
    emptyMessage =
      'No hay estaciones abiertas ahora con los filtros actuales.';
    emptyActionLabel = 'Quitar filtro';
    emptyAction = clearOpenFilter;
  } else if (useLocation) {
    emptyMessage = 'No hay gasolineras en un radio de 3 km de tu ubicación.';
    emptyActionLabel = 'Ver todas las gasolineras';
    emptyAction = clearSearch;
  } else if (hasSearch) {
    emptyMessage = `No se encontraron gasolineras para «${inputValue.trim()}».`;
    emptyActionLabel = 'Limpiar búsqueda';
    emptyAction = clearSearch;
  }

  const filterAnnouncement = useMemo(() => {
    if (!hydrated || !regionCode || loading || error) return '';
    const count = displayViews.length;
    const stationNoun = count === 1 ? 'estación' : 'estaciones';
    const orderLabel =
      effectiveSort === 'precio'
        ? selectedFuelLabel
        : effectiveSort === 'distancia'
          ? 'distancia'
          : 'apertura';
    const openQualifier = openOnly
      ? count === 1
        ? ' abierta ahora'
        : ' abiertas ahora'
      : '';

    if (useLocation && hasCoordinates) {
      return count === 0
        ? openOnly
          ? 'No hay estaciones abiertas ahora a menos de 3 km de tu ubicación.'
          : 'No hay estaciones a menos de 3 km de tu ubicación.'
        : `${count} ${stationNoun}${openQualifier} a menos de 3 km de tu ubicación, ordenadas por ${orderLabel}.`;
    }

    if (hasSearch) {
      const query = searchTerm.trim();
      if (count === 0) {
        return openOnly
          ? `Sin resultados abiertos ahora para «${query}».`
          : `Sin resultados para «${query}».`;
      }
      return `Búsqueda «${query}»: ${count} ${stationNoun}${openQualifier}${openOnly ? ',' : ''} ordenadas por ${orderLabel}.`;
    }

    if (count === 0) {
      return openOnly
        ? 'No hay estaciones abiertas ahora en esta comunidad.'
        : 'No hay gasolineras disponibles en esta comunidad.';
    }

    const subject = openOnly
      ? `${count} ${stationNoun}${openQualifier},`
      : `${count} ${stationNoun} disponibles,`;
    return `${subject} ordenadas por ${orderLabel}.`;
  }, [
    hydrated,
    regionCode,
    loading,
    error,
    displayViews.length,
    useLocation,
    hasCoordinates,
    hasSearch,
    searchTerm,
    selectedFuelLabel,
    openOnly,
    effectiveSort,
  ]);

  return (
    <main id="main-content" className="relative flex flex-1 flex-col">
      {(error || locationError) && (
        <div
          className="absolute left-1/2 top-4 z-[1300] flex w-[min(92vw,560px)] -translate-x-1/2 flex-wrap items-center justify-center gap-2.5 rounded-card border border-red-200 bg-red-50 px-4 py-2.5 text-center text-[0.82rem] font-medium leading-5 text-signal-red shadow-float"
          role="alert"
        >
          <span>{error || locationError}</span>
          {error && regionCode && (
            <button
              type="button"
              className="rounded-control border border-red-200 bg-surface px-2.5 py-1 text-xs font-medium text-signal-red transition-colors hover:bg-red-100"
              onClick={handleRetry}
            >
              Reintentar
            </button>
          )}
        </div>
      )}

      <div
        className="relative flex flex-col lg:mx-auto lg:my-6 lg:w-[calc(100%-2.5rem)] lg:max-w-[1400px]"
        ref={mapRowRef}
        aria-busy={loading}
      >
        <nav
          className="fixed inset-x-0 bottom-[var(--keyboard-inset,0px)] z-[1200] flex flex-col gap-3 border-t border-line bg-surface/95 p-3 shadow-[0_-4px_16px_rgb(16_24_21/0.06)] backdrop-blur-md lg:absolute lg:bottom-auto lg:left-4 lg:right-4 lg:top-4 lg:z-[1001] lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)_minmax(0,1.1fr)_minmax(0,0.95fr)] lg:items-center lg:gap-3 lg:rounded-panel lg:border lg:border-line lg:bg-surface/95 lg:p-3 lg:shadow-float xl:left-1/2 xl:right-auto xl:w-auto xl:max-w-[calc(100%-2rem)] xl:-translate-x-1/2 xl:flex xl:flex-row xl:flex-nowrap xl:gap-3 xl:p-2"
          aria-label="Filtros de búsqueda"
          ref={headerRef}
        >
          <div className="flex items-center gap-3 lg:contents">
            <Select
              regionCode={regionCode}
              setRegionCode={handleRegionChange}
              onSelectionIntent={preloadGasStationsMap}
            />
            <LocationButton
              onClick={handleLocationClick}
              loading={locationLoading}
              disabled={!regionCode}
            />
          </div>
          <div
            className={`grid ${
              useLocation
                ? 'grid-cols-[minmax(0,1fr)_auto]'
                : 'grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]'
            } gap-3 lg:contents`}
          >
            {!useLocation && (
              <InputField
                type="text"
                placeholder="Municipio, estación o C.P."
                searchTerm={inputValue}
                onInputChange={handleInputChange}
                onClear={clearSearch}
                disabled={!regionCode}
              />
            )}
            <div className="min-w-0 lg:contents">
              <GasTypeSelector
                priceKey={selectedFuel as string}
                onChange={handleFuelChange}
              />
            </div>
            <FilterToggleButton
              open={filtersOpen}
              activeCount={activeOptionCount}
              onClick={() => setFiltersOpen((open) => !open)}
            />
          </div>
          <div
            id="filter-options-panel"
            className={`${
              filtersOpen ? 'grid' : 'hidden'
            } absolute inset-x-3 bottom-[calc(100%+0.5rem)] grid-cols-2 gap-3 rounded-panel border border-line bg-surface/95 p-3 shadow-pop backdrop-blur-md lg:contents`}
          >
            <label className="flex h-10 min-w-0 cursor-pointer select-none items-center gap-2 rounded-control bg-surface-muted px-3 text-[0.82rem] font-medium text-ink transition-colors focus-within:ring-2 focus-within:ring-accent/20 lg:text-sm">
              <input
                id="open-only-filter"
                type="checkbox"
                className="h-4 w-4 shrink-0 cursor-pointer accent-accent"
                checked={openOnly}
                onChange={(event) => setOpenOnly(event.target.checked)}
              />
              <span className="truncate">Abiertas ahora</span>
            </label>
            <select
              id="sort-select"
              className="select-chevron h-10 min-w-0 w-full appearance-none truncate rounded-control border border-transparent bg-surface-muted pe-8 ps-3 text-[0.82rem] font-medium text-ink transition-colors hover:border-line-strong focus-visible:border-accent focus-visible:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/20 lg:h-10 lg:w-full lg:text-sm xl:w-[142px]"
              aria-label="Ordenar por"
              value={effectiveSort}
              onChange={(event) => handleSortChange(event.target.value)}
            >
              <option value="precio">Precio</option>
              <option value="distancia" disabled={!hasActiveLocation}>
                Distancia
              </option>
              <option value="apertura">Abiertas primero</option>
            </select>
            {canClear && <ClearButton clearSelections={clearSelections} />}
          </div>
        </nav>

        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {filterAnnouncement}
        </p>

        {loading && (
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 z-[1010] flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full border border-line bg-surface/95 px-4 py-2 text-xs font-medium text-ink-soft shadow-float backdrop-blur-sm"
            role="status"
            aria-live="polite"
          >
            <span
              className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-line border-t-accent"
              aria-hidden="true"
            />
            Cargando gasolineras…
          </div>
        )}

        {showMap ? (
          <div className="relative">
            <MapErrorBoundary
              key={`${mapBoundaryKey}-${regionCode}`}
              onRetry={() => setMapBoundaryKey((key) => key + 1)}
            >
              <GasStationsMap
                stations={displayViews}
                centerLat={center.lat}
                centerLon={center.lon}
                showDistance={showDistance}
                fallbackZoom={fallbackZoom}
                viewKey={mapViewKey}
                averagePrice={averagePrice}
                selectedFuelKey={selectedFuel}
                focusedStation={focusedStation}
                focusNonce={focusNonce}
                cheapestStationId={cheapestStationId}
                onStationSelect={handleMarkerSelect}
                onToggleFavorite={handleToggleFavorite}
                onShareStation={handleShareStation}
                favoriteIds={favoriteIds}
                openById={openById}
              />
            </MapErrorBoundary>
            <MapLegend />
          </div>
        ) : (
          <div className="relative flex h-[54svh] min-h-[380px] w-full items-center justify-center overflow-hidden border-y border-line bg-surface-subtle px-4 py-10 sm:h-[500px] lg:h-[clamp(580px,70vh,700px)] lg:min-h-[580px] lg:rounded-panel lg:border lg:border-line">
            <div className="flex max-w-sm flex-col items-center text-center">
              <div
                className="grid h-14 w-14 place-items-center rounded-card border border-line bg-surface text-accent"
                aria-hidden="true"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-6 w-6"
                >
                  <path d="M9 20l-5.447-2.724A1 1 0 0 1 3 16.382V5.618a1 1 0 0 1 1.447-.894L9 7m0 13 6-3m-6 3V7m6 10 4.553 2.276A1 1 0 0 0 21 18.382V7.618a1 1 0 0 0-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
              </div>
              <p className="mt-5 text-xs font-medium text-ink-muted">
                Mapa interactivo
              </p>
              <h2 className="mt-1 text-lg font-semibold leading-snug tracking-[-0.02em] text-ink sm:text-xl">
                Selecciona una comunidad autónoma para ver el mapa
              </h2>
              <p className="mt-2 text-sm leading-6 text-ink-muted">
                Consulta precios, horarios y estaciones de servicio cerca de
                ti.
              </p>
              <QuickCommunities onSelect={handleRegionChange} />
            </div>
          </div>
        )}
        <StationList
          stations={displayViews}
          searchTerm={searchTerm}
          useLocation={useLocation}
          selectedFuelLabel={selectedFuelLabel}
          averagePrice={averagePrice}
          loading={loading}
          onStationClick={handleStationClick}
          onToggleFavorite={handleToggleFavorite}
          resetKey={regionCode}
          favoriteIds={favoriteIds}
          openById={openById}
          focusedStationId={focusedStation?.IDEESS ?? null}
          cheapestStationId={cheapestStationId}
          sort={effectiveSort}
          hasLocation={hasActiveLocation}
        />
        {showEmptyState && (
          <div
            className="absolute left-1/2 top-1/2 z-[1010] flex w-[min(88vw,420px)] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-3.5 rounded-panel border border-line bg-surface/95 px-6 py-5 text-center text-ink shadow-pop backdrop-blur-md"
            role="status"
          >
            <p className="text-sm font-medium leading-6 text-ink-soft">
              {emptyMessage}
            </p>
            {emptyActionLabel && emptyAction && (
              <button
                type="button"
                className="rounded-control bg-accent px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover"
                onClick={emptyAction}
              >
                {emptyActionLabel}
              </button>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
