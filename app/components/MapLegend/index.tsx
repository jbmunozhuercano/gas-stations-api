import { JSX, useEffect, useState } from 'react';

const PANEL_ID = 'map-legend-panel';

const LEGEND_ITEMS = [
  {
    colorClass: 'bg-signal-green',
    label: 'Abierta · precio inferior a la media',
  },
  {
    colorClass: 'bg-signal-yellow',
    label: 'Abierta · precio igual a la media',
  },
  {
    colorClass: 'bg-signal-red',
    label: 'Abierta · precio superior a la media',
  },
  {
    colorClass: 'bg-signal-grey',
    label: 'Cerrada',
  },
];

export function MapLegend(): JSX.Element {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 1024px)');
    setOpen(mediaQuery.matches);
    const handleChange = (event: MediaQueryListEvent) => {
      setOpen(event.matches);
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return (
    <div className="absolute bottom-3 left-3 z-[1005] flex flex-col-reverse items-start gap-1.5 text-[0.68rem]">
      <button
        type="button"
        className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/95 px-2.5 py-1.5 font-medium text-ink-soft shadow-float backdrop-blur-md transition-colors hover:bg-surface focus-visible:outline-offset-2 motion-reduce:transition-none"
        aria-expanded={open}
        aria-controls={PANEL_ID}
        onClick={() => setOpen((value) => !value)}
      >
        <span>Leyenda del mapa</span>
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-3 w-3 text-ink-faint"
          aria-hidden="true"
          focusable="false"
        >
          <path d={open ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} />
        </svg>
      </button>
      {open && (
        <ul
          id={PANEL_ID}
          className="flex w-[min(15rem,calc(100vw-2rem))] flex-col gap-1.5 rounded-card border border-line bg-surface/95 p-2.5 leading-4 text-ink-soft shadow-float backdrop-blur-md"
        >
          {LEGEND_ITEMS.map((item) => (
            <li key={item.label} className="flex items-start gap-2">
              <span
                className={`mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full ${item.colorClass}`}
                aria-hidden="true"
              />
              <span>{item.label}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
