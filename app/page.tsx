'use client';
import { useState, useEffect, useMemo, useCallback, useRef, JSX } from 'react';
import dynamic from 'next/dynamic';
import styles from './page.module.css';
import { Select } from './components/Select';
import { InputField } from './components/InputField';
import { GasTypeSelector } from './components/GasTypeSelector';
import { LocationButton } from './components/LocationButton';
import { ClearButton } from './components/ClearButton';
import { LocationInfo } from './components/LocationInfo';
import { StationList } from './components/StationList';
import { useGeolocation } from './hooks/useGeolocation';
import { useDebouncedCallback } from './hooks/useDebouncedCallback';
import { useKeyboardInset } from './hooks/useKeyboardInset';
import { filterStationsByDistance } from './utils/distance';
import { getFavorites, toggleFavorite } from './utils/favorites';
import { matchesStation, normalizeSearchText } from './utils/search';
import { getCachedStations, setCachedStations } from './utils/stationCache';
import { buildStationViews, type StationView } from './utils/stationView';
import { REQUEST_TIMEOUT_MS } from './constants/network';
import { REGION_CENTERS } from './constants/regionCenters';
import { stationsByRegionUrl } from './constants/ministryApi';

import type { Station } from './types/station';

const GasStationsMap = dynamic(
  () => import('./components/GasStationsMap').then((mod) => mod.default),
  {
    ssr: false,
    loading: () => (
      <div className={styles.mapPlaceholder}>
        <span className={styles.mapPlaceholderText}>Cargando mapa…</span>
      </div>
    ),
  },
);

const STATIONS_ERROR_MESSAGE =
  'No se pudieron cargar las gasolineras. Comprueba tu conexión e inténtalo de nuevo.';
const SEARCH_DEBOUNCE_MS = 300;
const CLOCK_TICK_MS = 60_000;

const FUEL_TYPES: { key: keyof Station; label: string }[] = [
  { key: 'Precio Gasolina 95 E5', label: 'Gasolina 95 E5' },
  { key: 'Precio Gasolina 98 E5', label: 'Gasolina 98 E5' },
  { key: 'Precio Gasoleo A', label: 'Gasóleo A' },
  { key: 'Precio Gasoleo Premium', label: 'Gasóleo Premium' },
];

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
  const [selectedFuel, setSelectedFuel] = useState<keyof Station>(
    FUEL_TYPES[0].key,
  );
  const [referenceNow, setReferenceNow] = useState(() => new Date());
  const mapRowRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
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
    const term = normalizeSearchText(searchTerm);
    if (!term) return stations;
    return stations.filter((s) => matchesStation(s, term));
  }, [stations, searchTerm, useLocation, latitude, longitude, regionCode]);

  const stationViews = useMemo(
    () =>
      buildStationViews(filteredStations, {
        priceKey: selectedFuel,
        favorites,
        now: referenceNow,
      }),
    [filteredStations, selectedFuel, favorites, referenceNow],
  );

  const handleStationClick = useCallback((station: Station) => {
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

  const handleRegionChange = useCallback(
    (code: string) => {
      debouncedFilter.cancel();
      const cached = code ? getCachedStations(code) : null;
      setRegionCode(code);
      setStations(cached ?? []);
      setLoading(Boolean(code) && !cached);
      setError('');
      setUseLocation(false);
      setLocationRequested(false);
      setInputValue('');
      setSearchTerm('');
      setFocusedStation(null);
      clearError();
    },
    [debouncedFilter, clearError],
  );

  const handleRetry = useCallback(() => {
    if (!regionCode) return;
    setError('');
    setLoading(true);
    setRetryToken((n) => n + 1);
  }, [regionCode]);

  const handleLocationClick = useCallback(() => {
    if (!regionCode) return;
    debouncedFilter.cancel();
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
    setInputValue('');
    setSearchTerm('');
    setUseLocation(false);
    setLocationRequested(false);
    setFocusedStation(null);
    setError('');
    clearError();
  }, [debouncedFilter, clearError]);

  const clearSelections = useCallback(() => {
    debouncedFilter.cancel();
    setRegionCode('');
    setStations([]);
    setLoading(false);
    setInputValue('');
    setSearchTerm('');
    setUseLocation(false);
    setLocationRequested(false);
    setFocusedStation(null);
    setError('');
    clearError();
  }, [clearError, debouncedFilter]);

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
      setSelectedFuel(key as keyof Station);
      clearError();
    },
    [clearError],
  );

  const hasCoordinates = latitude !== null && longitude !== null;

  const center = useMemo<{ lat: number; lon: number }>(() => {
    if (useLocation && hasCoordinates) {
      return { lat: latitude, lon: longitude };
    }

    let sumLat = 0;
    let sumLon = 0;
    let count = 0;
    for (const view of stationViews) {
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
  }, [useLocation, hasCoordinates, latitude, longitude, stationViews, regionCode]);

  const fallbackZoom = useMemo(() => {
    if (useLocation && hasCoordinates) return 12;
    if (searchTerm) return 10;
    if (regionCode && REGION_CENTERS[regionCode]) return 7;
    return 6;
  }, [useLocation, hasCoordinates, searchTerm, regionCode]);

  const mapViewKey = useMemo(() => {
    const sample =
      filteredStations.length > 0
        ? `${filteredStations.length}:${filteredStations[0].IDEESS}:${filteredStations[filteredStations.length - 1].IDEESS}`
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
    filteredStations,
  ]);

  const showDistance = !!(useLocation && hasCoordinates);
  const showMap = Boolean(regionCode);

  const averagePrice = useMemo(
    () => getAveragePrice(stationViews),
    [stationViews],
  );

  const selectedFuelLabel = useMemo(
    () => FUEL_TYPES.find((f) => f.key === selectedFuel)?.label,
    [selectedFuel],
  );

  const hasSearch = normalizeSearchText(searchTerm).length > 0;
  const showEmptyState =
    !!regionCode && !loading && !error && filteredStations.length === 0;

  let emptyMessage = 'No hay gasolineras disponibles en esta comunidad.';
  let emptyActionLabel: string | null = null;
  if (useLocation) {
    emptyMessage = 'No hay gasolineras en un radio de 3 km de tu ubicación.';
    emptyActionLabel = 'Ver todas las gasolineras';
  } else if (hasSearch) {
    emptyMessage = `No se encontraron gasolineras para «${inputValue.trim()}».`;
    emptyActionLabel = 'Limpiar búsqueda';
  }

  return (
    <main id="main-content">
      {(error || locationError) && (
        <div className={styles.error} role="alert">
          <span>{error || locationError}</span>
          {error && regionCode && (
            <button
              type="button"
              className={styles.retryButton}
              onClick={handleRetry}
            >
              Reintentar
            </button>
          )}
        </div>
      )}

      <div className={styles.mapRow} ref={mapRowRef} aria-busy={loading}>
        <nav
          className={styles.listHeader}
          aria-label="Filtros de búsqueda"
          ref={headerRef}
        >
          <Select regionCode={regionCode} setRegionCode={handleRegionChange} />
          <LocationButton
            onClick={handleLocationClick}
            loading={locationLoading}
            disabled={!regionCode}
          />
          {!useLocation && (
            <InputField
              type="text"
              placeholder="Introduce el municipio"
              searchTerm={inputValue}
              onInputChange={handleInputChange}
              disabled={!regionCode}
            />
          )}
          <GasTypeSelector
            priceKey={selectedFuel as string}
            onChange={handleFuelChange}
          />
          <ClearButton clearSelections={clearSelections} />
        </nav>

        {loading && (
          <div className={styles.loading} role="status" aria-live="polite">
            <span className={styles.loadingDot} aria-hidden="true" />
            Cargando gasolineras…
          </div>
        )}

        {showMap ? (
          <GasStationsMap
            stations={stationViews}
            centerLat={center.lat}
            centerLon={center.lon}
            showDistance={showDistance}
            fallbackZoom={fallbackZoom}
            viewKey={mapViewKey}
            averagePrice={averagePrice}
            focusedStation={focusedStation}
            focusNonce={focusNonce}
            onToggleFavorite={handleToggleFavorite}
          />
        ) : (
          <div className={styles.mapPlaceholder}>
            <span className={styles.mapPlaceholderText}>
              Selecciona una comunidad autónoma para ver el mapa
            </span>
          </div>
        )}
        <StationList
          stations={stationViews}
          searchTerm={searchTerm}
          useLocation={useLocation}
          onStationClick={handleStationClick}
          onToggleFavorite={handleToggleFavorite}
          resetKey={regionCode}
        />
        {showEmptyState && (
          <div className={styles.emptyState} role="status">
            <p>{emptyMessage}</p>
            {emptyActionLabel && (
              <button
                type="button"
                className={styles.emptyAction}
                onClick={clearSearch}
              >
                {emptyActionLabel}
              </button>
            )}
          </div>
        )}
        {!loading && filteredStations.length > 0 && (
          <LocationInfo
            count={filteredStations.length}
            useLocation={useLocation}
            selectedFuelLabel={selectedFuelLabel}
            averagePrice={averagePrice}
          />
        )}
      </div>
    </main>
  );
}
