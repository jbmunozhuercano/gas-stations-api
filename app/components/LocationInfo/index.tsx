import { useEffect, useState } from 'react';

export function LocationInfo({
  count,
  useLocation,
  selectedFuelLabel,
  averagePrice,
}: {
  count: number;
  useLocation: boolean;
  selectedFuelLabel?: string;
  averagePrice: number;
}) {
  const [visible, setVisible] = useState(true);
  const stationLabel = count === 1 ? 'gasolinera' : 'gasolineras';

  useEffect(() => {
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 5000);
    return () => clearTimeout(timer);
  }, [count, useLocation, selectedFuelLabel, averagePrice]);

  if (!visible) return null;

  return (
    <div
      className="fixed bottom-[calc(var(--nav-h,84px)_+_0.75rem)] left-1/2 z-[1100] w-[min(92vw,560px)] -translate-x-1/2 rounded-card border border-line bg-surface/95 px-4 py-3 text-center text-xs text-ink-soft shadow-float backdrop-blur-md lg:absolute lg:bottom-4 lg:z-[1001] lg:w-auto lg:max-w-[calc(100%-2rem)]"
      role="status"
      aria-live="polite"
    >
      {useLocation && (
        <p className="mb-1 text-[0.7rem] text-ink-muted">
          Mostrando gasolineras en un radio de{' '}
          <span className="font-medium text-accent">3 km</span> de tu ubicación
          actual.
        </p>
      )}
      <p className="text-[0.78rem] leading-5">
        Encontradas:{' '}
        <span className="font-mono font-medium text-ink">
          {count} {stationLabel}.
        </span>
      </p>
      <p className="text-[0.78rem] leading-5">
        Precio medio para{' '}
        <span className="font-medium text-ink">{selectedFuelLabel}</span> es de{' '}
        <span className="font-mono font-medium text-accent">
          {averagePrice.toFixed(2).replace('.', ',')} €
        </span>
      </p>
    </div>
  );
}
