import {
  JSX,
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import type { Station } from '../../types/station';
import { isStationOpen } from '../../utils/stationHours';
import { splitSchedule } from '../../utils/formatSchedule';
import {
  formatDelta,
  formatPrice,
  formatTankDifference,
} from '../../utils/priceFormat';
import type { ShareResult } from '../../utils/shareUrl';
import { parsePrice } from '../../utils/stationView';

interface StationCardProps {
  station: Station;
  showDistance?: boolean;
  isFavorite?: boolean;
  isOpen?: boolean | null;
  isCheapest?: boolean;
  highlightFuelKey?: keyof Station;
  averagePrice?: number;
  onToggleFavorite?: (ideess: string) => void;
  onShare?: (station: Station) => Promise<ShareResult>;
}

type FuelPriceKey =
  | 'Precio Gasoleo A'
  | 'Precio Gasoleo Premium'
  | 'Precio Gasolina 95 E5'
  | 'Precio Gasolina 98 E5';

const fuelRows: { key: FuelPriceKey; label: string }[] = [
  { key: 'Precio Gasoleo A', label: 'Gasóleo A' },
  { key: 'Precio Gasoleo Premium', label: 'Gasóleo Prem.' },
  { key: 'Precio Gasolina 95 E5', label: 'Gasolina 95' },
  { key: 'Precio Gasolina 98 E5', label: 'Gasolina 98' },
];

const detailRowClass = 'grid grid-cols-[38%_62%] border-b border-line';
const dtClass = 'py-1.5 pr-2 text-xs text-ink-muted max-lg:py-1';
const ddClass =
  'py-1.5 pl-2 text-right text-xs font-medium tabular-nums text-ink max-lg:py-1';

/**
 * Generates a gas station card component with all the elements.
 */

export const StationCard = memo(function StationCard({
  station,
  showDistance = false,
  isFavorite = false,
  isOpen,
  isCheapest = false,
  highlightFuelKey,
  averagePrice,
  onToggleFavorite,
  onShare,
}: StationCardProps): JSX.Element {
  const [shareStatus, setShareStatus] = useState<
    'idle' | 'shared' | 'copied' | 'error'
  >('idle');
  const shareTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (shareTimerRef.current) clearTimeout(shareTimerRef.current);
    };
  }, []);

  const handleShare = useCallback(async () => {
    if (!onShare) return;
    let result: ShareResult;
    try {
      result = await onShare(station);
    } catch {
      result = 'error';
    }
    if (result === 'cancelled') return;
    setShareStatus(result === 'shared' || result === 'copied' ? result : 'error');
    if (shareTimerRef.current) clearTimeout(shareTimerRef.current);
    shareTimerRef.current = setTimeout(() => {
      shareTimerRef.current = null;
      setShareStatus('idle');
    }, 3000);
  }, [onShare, station]);
  const stationIsOpen =
    isOpen === undefined ? isStationOpen(station.Horario) : isOpen;
  const scheduleLines = splitSchedule(station.Horario);
  const highlightedFuel =
    fuelRows.find(({ key }) => key === highlightFuelKey) ??
    fuelRows.find(({ key }) => Boolean(station[key])) ??
    fuelRows.find(({ key }) => key === 'Precio Gasolina 95 E5') ??
    fuelRows[0];
  const detailFuelRows = fuelRows.filter(
    ({ key }) => key !== highlightedFuel.key,
  );
  const highlightedPrice = formatPrice(station[highlightedFuel.key]);
  const highlightedPriceValue = parsePrice(station[highlightedFuel.key]);
  const averagePriceText =
    averagePrice !== undefined ? formatPrice(averagePrice) : null;
  const highlightedDelta =
    averagePrice !== undefined &&
    Number.isFinite(averagePrice) &&
    Number.isFinite(highlightedPriceValue)
      ? formatDelta(highlightedPriceValue - averagePrice)
      : null;
  const tankDifference =
    Number.isFinite(highlightedPriceValue) &&
    averagePrice !== undefined &&
    Number.isFinite(averagePrice)
      ? formatTankDifference(highlightedPriceValue - averagePrice)
      : null;
  const shareMessage =
    shareStatus === 'copied'
      ? 'Enlace copiado'
      : shareStatus === 'shared'
        ? 'Enlace compartido'
        : shareStatus === 'error'
          ? 'No se pudo compartir el enlace'
          : null;

  return (
    <div className="flex w-full flex-col text-ink">
      <div className="flex items-start justify-between gap-3 border-b border-line pb-2.5 max-lg:pb-2">
        <div className="min-w-0">
          <p className="text-[0.68rem] font-medium text-ink-muted max-lg:hidden">
            Estación de servicio
          </p>
          <h4 className="mt-0.5 break-words text-[0.98rem] font-semibold leading-snug tracking-[-0.01em] text-ink">
            {station.Rótulo}
          </h4>
          {(isCheapest || stationIsOpen === false) && (
            <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {isCheapest && (
                <span className="inline-flex items-center gap-1 rounded-md bg-accent-soft px-1.5 py-0.5 text-[0.65rem] font-semibold text-accent">
                  <svg
                    width="10"
                    height="10"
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
              {stationIsOpen === false && (
                <span className="inline-flex items-center rounded-md bg-danger-soft px-1.5 py-0.5 text-[0.65rem] font-medium text-signal-red">
                  Cerrada
                </span>
              )}
            </span>
          )}
        </div>
        {(onShare || onToggleFavorite) && (
          <div className="flex shrink-0 items-center gap-1.5">
            {onShare && (
              <button
                type="button"
                className="inline-flex h-8 items-center justify-center gap-1 rounded-control border border-line bg-surface px-2 text-[0.68rem] font-medium text-ink-soft transition-colors hover:bg-surface-muted hover:text-ink"
                onClick={(e) => {
                  e.stopPropagation();
                  void handleShare();
                }}
                aria-label={`Compartir estación ${station.Rótulo}`}
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  focusable="false"
                >
                  <circle cx="18" cy="5" r="3" />
                  <circle cx="6" cy="12" r="3" />
                  <circle cx="18" cy="19" r="3" />
                  <path d="m8.6 10.7 6.8-4.2M8.6 13.3l6.8 4.2" />
                </svg>
                Compartir
              </button>
            )}
            {onToggleFavorite && (
              <button
                className={`grid h-8 w-8 shrink-0 place-items-center rounded-control border transition-colors ${
                  isFavorite
                    ? 'border-danger-line bg-danger-soft text-signal-red hover:bg-danger-soft-hover'
                    : 'border-line bg-surface text-ink-faint hover:bg-surface-muted hover:text-ink-soft'
                }`}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFavorite(station.IDEESS);
                }}
                aria-label={
                  isFavorite ? 'Quitar de favoritas' : 'Marcar como favorita'
                }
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
            )}
          </div>
        )}
      </div>

      <div className="mt-3 rounded-card border border-line bg-surface-subtle px-3 py-2.5 max-lg:mt-2 max-lg:px-2.5 max-lg:py-2">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[0.65rem] font-medium text-ink-muted">
              {highlightedFuel.label}
            </p>
            <p
              className={`pt-0.5 font-mono text-2xl font-semibold leading-none tracking-[-0.03em] tabular-nums ${
                highlightedPrice ? 'text-ink' : 'text-ink-muted'
              }`}
            >
              {highlightedPrice ? `${highlightedPrice}€` : 'N/D'}
            </p>
          </div>
          {highlightedDelta && (
            <span
              className={`shrink-0 font-mono text-xs font-semibold tabular-nums ${
                highlightedDelta.tone === 'below'
                  ? 'text-signal-green'
                  : 'text-signal-red'
              }`}
              title={`Diferencia con la media (${averagePriceText} €)`}
            >
              {highlightedDelta.text}
            </span>
          )}
        </div>
        {tankDifference && (
          <p
            className={`pt-1.5 text-right text-[0.68rem] font-medium max-lg:pt-1 ${
              tankDifference.tone === 'below'
                ? 'text-signal-green'
                : 'text-signal-red'
            }`}
          >
            {tankDifference.text}
          </p>
        )}
      </div>
      {onShare && (
        <div className="min-h-4">
          <span
            role="status"
            aria-live="polite"
            className={`block text-right text-[0.65rem] font-medium ${
              shareStatus === 'error' ? 'text-signal-red' : 'text-ink-muted'
            }`}
          >
            {shareMessage ?? ''}
          </span>
        </div>
      )}

      <dl className="mt-2 max-lg:mt-1.5">
        <div className={detailRowClass}>
          <dt className={dtClass}>Municipio</dt>
          <dd className={ddClass}>
            <span>{station.Municipio}</span>
            <span className="text-ink-muted">
              {' · '}
              <span className="sr-only">C.P. </span>
              {station['C.P.']}
            </span>
          </dd>
        </div>

        <div className={detailRowClass}>
          <dt className={dtClass}>Horario</dt>
          <dd className={ddClass}>
            {scheduleLines.map((line, index) => (
              <span key={`${line}-${index}`}>
                {index > 0 && <br />}
                {line}
              </span>
            ))}
          </dd>
        </div>

        {detailFuelRows.map(({ key, label }) => {
          const priceText = formatPrice(station[key]);
          return (
            <div key={key} className={detailRowClass}>
              <dt className={dtClass}>{label}</dt>
              <dd className={ddClass}>
                {priceText ? `${priceText}€` : 'N/D'}
              </dd>
            </div>
          );
        })}

        {showDistance && station.distance && (
          <div className={detailRowClass}>
            <dt className={dtClass}>Distancia</dt>
            <dd className={ddClass}>
              {station.distance.toString().replace('.', ',')} km
            </dd>
          </div>
        )}
      </dl>
      <a
        className="station-card-link mt-3 flex items-center justify-center gap-1.5 rounded-control border border-line bg-surface-muted px-3 py-2 text-xs font-semibold text-ink transition-colors hover:border-line-strong hover:bg-line/50 focus-visible:outline-offset-2 max-lg:mt-2"
        href={`https://www.google.es/maps/place/${station.Latitud.replace(
          ',',
          '.'
        )},${station['Longitud (WGS84)'].replace(',', '.')}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Abrir ${station.Rótulo} en Google Maps`}
      >
        <span>Google Maps</span>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-3.5 w-3.5 text-ink-muted"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M7 17 17 7M8 7h9v9" />
        </svg>
      </a>
    </div>
  );
});
