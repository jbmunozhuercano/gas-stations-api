import {
  memo,
  useMemo,
  useRef,
  useState,
  useEffect,
  useCallback,
  JSX,
} from 'react';
import type { Station } from '../../types/station';
import type { LegacyStationView, StationView } from '../../utils/stationView';
import { splitSchedule } from '../../utils/formatSchedule';
import { formatDelta, formatPrice } from '../../utils/priceFormat';
import { sortStationViews } from '../../utils/stationSort';
import type { StationSort } from '../../utils/shareState';

interface StationListProps {
  stations: StationView[];
  searchTerm: string;
  useLocation: boolean;
  selectedFuelLabel: string;
  averagePrice: number;
  loading?: boolean;
  onStationClick: (station: Station) => void;
  onToggleFavorite: (ideess: string) => void;
  resetKey?: string;
  favoriteIds?: ReadonlySet<string>;
  openById?: ReadonlyMap<string, boolean | null>;
  focusedStationId?: string | null;
  cheapestStationId?: string | null;
  sort?: StationSort;
  hasLocation?: boolean;
}

const INITIAL_VISIBLE = 50;
const VISIBLE_STEP = 50;

interface StationListItemProps {
  station: Station;
  priceText: string;
  priceValue: number;
  averagePrice: number;
  isOpen: boolean | null;
  isFavorite: boolean;
  isFocused: boolean;
  isCheapest: boolean;
  onStationClick: (station: Station) => void;
  onToggleFavorite: (ideess: string) => void;
}

const StationListItem = memo(function StationListItem({
  station,
  priceText,
  priceValue,
  averagePrice,
  isOpen,
  isFavorite,
  isFocused,
  isCheapest,
  onStationClick,
  onToggleFavorite,
}: StationListItemProps): JSX.Element {
  const delta =
    Number.isFinite(priceValue) && Number.isFinite(averagePrice)
      ? formatDelta(priceValue - averagePrice)
      : null;
  const handleStationClick = useCallback(() => {
    onStationClick(station);
  }, [onStationClick, station]);

  const handleFavoriteClick = useCallback(() => {
    onToggleFavorite(station.IDEESS);
  }, [onToggleFavorite, station.IDEESS]);

  return (
    <div
      className={`relative flex shrink-0 items-stretch gap-2.5 rounded-card border p-3 transition-colors [contain-intrinsic-size:auto_62px] [content-visibility:auto] motion-safe:animate-[item-in_0.2s_ease-out_both] ${
        isFocused
          ? 'border-accent/70 bg-accent-soft/40 shadow-card hover:border-accent hover:bg-accent-soft/50'
          : 'border-line bg-surface hover:border-line-strong hover:bg-surface-subtle'
      }`}
    >
      {isFocused && (
        <span
          aria-hidden="true"
          className="absolute inset-y-2 left-1.5 w-1 rounded-full bg-accent"
        />
      )}
      <button
        className={`grid h-8 w-8 shrink-0 place-items-center self-center rounded-control border transition-colors ${
          isFavorite
            ? 'border-danger-line bg-danger-soft text-signal-red hover:bg-danger-soft-hover'
            : 'border-transparent bg-transparent text-ink-faint hover:bg-surface-muted hover:text-ink-soft'
        }`}
        onClick={handleFavoriteClick}
        aria-label={isFavorite ? 'Quitar de favoritas' : 'Marcar como favorita'}
        type="button"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="currentColor"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          focusable="false"
        >
          {isFavorite ? (
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          ) : (
            <path d="M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3zm-4.4 15.55l-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05z" />
          )}
        </svg>
      </button>
      <button
        type="button"
        className="flex min-w-0 flex-1 items-center gap-3 border-0 bg-transparent p-0 text-left text-ink focus-visible:outline-offset-2"
        onClick={handleStationClick}
        aria-current={isFocused ? 'true' : undefined}
        aria-label={
          isFocused
            ? `Ver ${station.Rótulo} en el mapa, estación activa`
            : `Ver ${station.Rótulo} en el mapa`
        }
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold leading-snug text-ink">
            {station.Rótulo}
          </span>
          {(isCheapest || isOpen === false) && (
            <span className="mt-1 flex flex-wrap items-center gap-1">
              {isCheapest && (
                <span className="inline-flex items-center gap-1 rounded-md bg-accent-soft px-1.5 py-0.5 text-[0.62rem] font-semibold text-accent">
                  <svg
                    width="9"
                    height="9"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path d="m12 2.5 2.85 5.78 6.38.93-4.62 4.5 1.09 6.35L12 17l-5.7 3.06 1.09-6.35-4.62-4.5 6.38-.93z" />
                  </svg>
                  Más barata
                </span>
              )}
              {isOpen === false && (
                <span className="inline-flex items-center rounded-md bg-danger-soft px-1.5 py-0.5 text-[0.62rem] font-medium text-signal-red">
                  Cerrada
                </span>
              )}
            </span>
          )}
          <span className="mt-0.5 block truncate font-mono text-[0.68rem] leading-4 text-ink-muted">
            {splitSchedule(station.Horario).join(' ')}
          </span>
        </span>
        {Number.isFinite(priceValue) ? (
          <span className="flex shrink-0 flex-col items-end gap-0.5">
            <span className="font-mono text-sm font-semibold tabular-nums tracking-[-0.02em] text-ink">
              {priceText}€
            </span>
            {delta && (
              <span
                className={`font-mono text-[0.62rem] font-medium leading-none tabular-nums ${
                  delta.tone === 'below'
                    ? 'text-signal-green'
                    : 'text-signal-red'
                }`}
                title={`Diferencia con la media (${formatPrice(averagePrice)} €)`}
              >
                {delta.text}
              </span>
            )}
          </span>
        ) : (
          <span className="shrink-0 font-mono text-[0.68rem] text-ink-muted">
            N/D
          </span>
        )}
      </button>
    </div>
  );
});

function StationListSkeleton(): JSX.Element {
  return (
    <div
      data-testid="station-list-skeleton"
      aria-hidden="true"
      className="flex flex-col gap-2.5 px-4 pb-[calc(var(--nav-h,84px)_+_1.25rem)] pt-4 sm:px-6 lg:absolute lg:right-4 lg:top-[calc(var(--nav-h,60px)_+_1.5rem)] lg:z-[1000] lg:max-h-[calc(100%_-_var(--nav-h,60px)_-_3rem)] lg:w-[348px] lg:gap-2 lg:overflow-y-auto lg:rounded-panel lg:border lg:border-line lg:bg-surface/95 lg:p-3 lg:pb-3 lg:shadow-pop lg:backdrop-blur-md lg:[scrollbar-width:none]"
    >
      <div className="flex items-center justify-between gap-3 border-b border-line pb-2.5 lg:sticky lg:top-0 lg:z-10 lg:-mx-3 lg:-mt-3 lg:rounded-t-panel lg:bg-surface/95 lg:px-3 lg:pb-2.5 lg:pt-3 lg:backdrop-blur-md">
        <div className="h-3.5 w-20 rounded-full bg-surface-muted motion-safe:animate-pulse" />
        <div className="flex flex-col items-end gap-1.5">
          <div className="h-2.5 w-28 rounded-full bg-surface-muted motion-safe:animate-pulse" />
          <div className="h-2 w-16 rounded-full bg-surface-muted motion-safe:animate-pulse" />
        </div>
      </div>
      {Array.from({ length: 4 }, (_, index) => (
        <div
          key={index}
          className="flex shrink-0 items-stretch gap-2.5 rounded-card border border-line bg-surface p-3"
        >
          <div className="h-8 w-8 shrink-0 self-center rounded-full bg-surface-muted motion-safe:animate-pulse" />
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <div className="h-3 w-3/5 rounded-full bg-surface-muted motion-safe:animate-pulse" />
              <div className="h-2 w-2/5 rounded-full bg-surface-muted motion-safe:animate-pulse" />
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <div className="h-3 w-12 rounded-full bg-surface-muted motion-safe:animate-pulse" />
              <div className="h-2 w-8 rounded-full bg-surface-muted motion-safe:animate-pulse" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export const StationList = memo(function StationList({
  stations,
  searchTerm,
  useLocation,
  selectedFuelLabel,
  averagePrice,
  loading = false,
  onStationClick,
  onToggleFavorite,
  resetKey,
  favoriteIds,
  openById,
  focusedStationId,
  cheapestStationId,
  sort = 'precio',
  hasLocation,
}: StationListProps): JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const [canScroll, setCanScroll] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(INITIAL_VISIBLE);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    setIsDesktop(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    setVisibleLimit(INITIAL_VISIBLE);
  }, [searchTerm, useLocation, resetKey, sort]);

  const effectiveFavoriteIds = useMemo<ReadonlySet<string>>(() => {
    if (favoriteIds) return favoriteIds;
    const ids = new Set<string>();
    for (const view of stations) {
      if ((view as LegacyStationView).isFavorite) {
        ids.add(view.station.IDEESS);
      }
    }
    return ids;
  }, [favoriteIds, stations]);

  const effectiveOpenById = useMemo<
    ReadonlyMap<string, boolean | null>
  >(() => {
    if (openById) return openById;
    const statuses = new Map<string, boolean | null>();
    for (const view of stations) {
      statuses.set(
        view.station.IDEESS,
        (view as LegacyStationView).isOpen ?? null,
      );
    }
    return statuses;
  }, [openById, stations]);

  const isFavoriteView = useCallback(
    (view: StationView) => effectiveFavoriteIds.has(view.station.IDEESS),
    [effectiveFavoriteIds],
  );

  const distanceSortAvailable = hasLocation ?? useLocation;
  const effectiveSort: StationSort =
    sort === 'distancia' && !distanceSortAvailable ? 'precio' : sort;

  const sortedStations = useMemo(
    () =>
      sortStationViews(stations, {
        sort: effectiveSort,
        favoriteIds: effectiveFavoriteIds,
        openById: effectiveOpenById,
        hasLocation: distanceSortAvailable,
      }),
    [
      stations,
      effectiveSort,
      effectiveFavoriteIds,
      effectiveOpenById,
      distanceSortAvailable,
    ],
  );

  const searchActive = searchTerm.trim() !== '' || useLocation;

  const favoriteStations = useMemo(
    () => sortedStations.filter((s) => isFavoriteView(s)),
    [sortedStations, isFavoriteView],
  );

  // Desktop default view: show favorites in the right-side list until a search is made
  const showFavoritesOnly = isDesktop && !searchActive;
  const visibleStations = searchActive ? sortedStations : favoriteStations;
  const shownStations = visibleStations.slice(0, visibleLimit);
  const remainingCount = visibleStations.length - shownStations.length;

  const isVisible =
    (searchActive && sortedStations.length > 0) ||
    (showFavoritesOnly && favoriteStations.length > 0);

  const itemCount = visibleStations.length;
  const countLabel = showFavoritesOnly
    ? `${itemCount} ${itemCount === 1 ? 'favorita' : 'favoritas'}`
    : `${itemCount} ${itemCount === 1 ? 'estación' : 'estaciones'}`;
  const averageLabel =
    Number.isFinite(averagePrice) && averagePrice > 0
      ? formatPrice(averagePrice)
      : null;

  const checkScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    setCanScroll(el.scrollHeight > el.clientHeight);
  }, []);

  useEffect(() => {
    checkScroll();
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(checkScroll);
    observer.observe(el);
    return () => observer.disconnect();
  }, [shownStations.length, checkScroll]);

  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 10;
    setCanScroll(!atBottom);
  }, []);

  const handleShowMore = useCallback(() => {
    setVisibleLimit((limit) => limit + VISIBLE_STEP);
  }, []);

  if (loading) return <StationListSkeleton />;

  return (
    <>
      {isVisible && (
        <div
          ref={containerRef}
          className="flex flex-col gap-2.5 px-4 pb-[calc(var(--nav-h,84px)_+_1.25rem)] pt-4 sm:px-6 lg:absolute lg:right-4 lg:top-[calc(var(--nav-h,60px)_+_1.5rem)] lg:z-[1000] lg:max-h-[calc(100%_-_var(--nav-h,60px)_-_3rem)] lg:w-[348px] lg:gap-2 lg:overflow-y-auto lg:rounded-panel lg:border lg:border-line lg:bg-surface/95 lg:p-3 lg:pb-3 lg:shadow-pop lg:backdrop-blur-md lg:[scrollbar-width:none] motion-safe:animate-[list-in_0.25s_ease-out_both]"
          onScroll={handleScroll}
        >
          <div className="flex items-center justify-between gap-3 border-b border-line pb-2.5 lg:sticky lg:top-0 lg:z-10 lg:-mx-3 lg:-mt-3 lg:rounded-t-panel lg:bg-surface/95 lg:px-3 lg:pb-2.5 lg:pt-3 lg:backdrop-blur-md">
            <span className="flex min-w-0 flex-col items-start gap-1">
              <span className="shrink-0 text-[0.72rem] font-semibold tracking-[-0.01em] text-ink">
                {countLabel}
              </span>
              {useLocation && (
                <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[0.62rem] font-medium leading-4 text-accent">
                  A 3 km de tu ubicación
                </span>
              )}
            </span>
            <span className="flex min-w-0 flex-col items-end text-right">
              <span className="flex min-w-0 items-center gap-1 text-[0.66rem] font-medium text-ink-soft">
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="h-3 w-3 shrink-0 text-ink-faint"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M4 7h16M4 12h10M4 17h6" />
                </svg>
                <span className="truncate">
                  Ordenadas por{' '}
                  {effectiveSort === 'precio'
                    ? selectedFuelLabel
                    : effectiveSort === 'distancia'
                      ? 'Distancia'
                      : 'Abiertas primero'}
                </span>
              </span>
              {averageLabel && (
                <span className="text-[0.62rem] leading-4 text-ink-muted">
                  Media{' '}
                  <span className="font-mono tabular-nums">
                    {averageLabel} €
                  </span>
                </span>
              )}
            </span>
          </div>
          {shownStations.map((view) => (
            <StationListItem
              key={view.station.IDEESS}
              station={view.station}
              priceText={view.priceText}
              priceValue={view.priceValue}
              averagePrice={averagePrice}
              isOpen={
                openById
                  ? (openById.get(view.station.IDEESS) ?? null)
                  : ((view as LegacyStationView).isOpen ?? null)
              }
              isFavorite={isFavoriteView(view)}
              isFocused={focusedStationId === view.station.IDEESS}
              isCheapest={cheapestStationId === view.station.IDEESS}
              onStationClick={onStationClick}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
          {remainingCount > 0 && (
            <button
              type="button"
              className="w-full rounded-control border border-line bg-surface px-3 py-2.5 text-xs font-medium text-ink-soft transition-colors hover:border-line-strong hover:bg-surface-subtle hover:text-ink"
              onClick={handleShowMore}
            >
              {`Ver más gasolineras (${remainingCount} restantes)`}
            </button>
          )}
          {canScroll && (
            <div className="pointer-events-none sticky -bottom-1 z-10 hidden w-full justify-center bg-gradient-to-t from-surface via-surface/90 to-transparent py-2 text-ink-faint lg:flex">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  d="M12 4L12 20M12 20L6 14M12 20L18 14"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          )}
        </div>
      )}
    </>
  );
});
