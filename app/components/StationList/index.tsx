import {
  memo,
  useMemo,
  useRef,
  useState,
  useEffect,
  useCallback,
  JSX,
} from 'react';
import styles from './StationList.module.css';
import type { Station } from '../../types/station';
import type { StationView } from '../../utils/stationView';
import { splitSchedule } from '../../utils/formatSchedule';

interface StationListProps {
  stations: StationView[];
  searchTerm: string;
  useLocation: boolean;
  onStationClick: (station: Station) => void;
  onToggleFavorite: (ideess: string) => void;
  resetKey?: string;
}

const INITIAL_VISIBLE = 50;
const VISIBLE_STEP = 50;

interface StationListItemProps {
  station: Station;
  priceText: string;
  priceValue: number;
  isOpen: boolean | null;
  isFavorite: boolean;
  onStationClick: (station: Station) => void;
  onToggleFavorite: (ideess: string) => void;
}

const StationListItem = memo(function StationListItem({
  station,
  priceText,
  priceValue,
  isOpen,
  isFavorite,
  onStationClick,
  onToggleFavorite,
}: StationListItemProps): JSX.Element {
  const handleStationClick = useCallback(() => {
    onStationClick(station);
  }, [onStationClick, station]);

  const handleFavoriteClick = useCallback(() => {
    onToggleFavorite(station.IDEESS);
  }, [onToggleFavorite, station.IDEESS]);

  return (
    <div className={styles.item}>
      <button
        className={`${styles.heart} ${isFavorite ? styles.heartFilled : styles.heartOutline}`}
        onClick={handleFavoriteClick}
        aria-label={isFavorite ? 'Quitar de favoritas' : 'Marcar como favorita'}
        type="button"
      >
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 24 24"
          fill="currentColor"
          xmlns="http://www.w3.org/2000/svg"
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
        className={styles.itemMain}
        onClick={handleStationClick}
        aria-label={`Ver ${station.Rótulo} en el mapa`}
      >
        <span className={styles.name}>
          {station.Rótulo}
          {isOpen === false && <span className={styles.closed}>Cerrada</span>}
        </span>
        <span className={styles.horario}>
          {splitSchedule(station.Horario).join(' ')}
        </span>
        {Number.isFinite(priceValue) ? (
          <span className={styles.price}>{priceText}€</span>
        ) : (
          <span className={styles.noPrice}>N/D</span>
        )}
      </button>
    </div>
  );
});

export const StationList = memo(function StationList({
  stations,
  searchTerm,
  useLocation,
  onStationClick,
  onToggleFavorite,
  resetKey,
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
  }, [searchTerm, useLocation, resetKey]);

  const sortedStations = useMemo(() => {
    return [...stations].sort((a, b) => {
      if (a.isFavorite !== b.isFavorite) return a.isFavorite ? -1 : 1;

      const nanA = !Number.isFinite(a.priceValue);
      const nanB = !Number.isFinite(b.priceValue);
      if (nanA && nanB) return 0;
      if (nanA) return 1;
      if (nanB) return -1;
      return a.priceValue - b.priceValue;
    });
  }, [stations]);

  const searchActive = searchTerm.trim() !== '' || useLocation;

  const favoriteStations = useMemo(
    () => sortedStations.filter((s) => s.isFavorite),
    [sortedStations],
  );

  // Desktop default view: show favorites in the right-side list until a search is made
  const showFavoritesOnly = isDesktop && !searchActive;
  const visibleStations = searchActive ? sortedStations : favoriteStations;
  const shownStations = visibleStations.slice(0, visibleLimit);
  const remainingCount = visibleStations.length - shownStations.length;

  const isVisible =
    (searchActive && sortedStations.length > 0) ||
    (showFavoritesOnly && favoriteStations.length > 0);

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

  return (
    <>
      {isVisible && (
        <div
          ref={containerRef}
          className={styles.listContainer}
          onScroll={handleScroll}
        >
          {shownStations.map((view) => (
            <StationListItem
              key={view.station.IDEESS}
              station={view.station}
              priceText={view.priceText}
              priceValue={view.priceValue}
              isOpen={view.isOpen}
              isFavorite={view.isFavorite}
              onStationClick={onStationClick}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
          {remainingCount > 0 && (
            <button
              type="button"
              className={styles.showMoreButton}
              onClick={handleShowMore}
            >
              Ver más gasolineras ({remainingCount} restantes)
            </button>
          )}
          <div
            className={`${styles.scrollIndicator} ${canScroll ? styles.visible : ''}`}
          >
            <span className={styles.scrollArrow}>
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M12 4L12 20M12 20L6 14M12 20L18 14"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </div>
        </div>
      )}
    </>
  );
});
