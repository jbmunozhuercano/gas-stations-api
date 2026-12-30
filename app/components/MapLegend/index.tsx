import { JSX, useEffect, useState } from 'react';

const PANEL_ID = 'map-legend-panel';

const LEGEND_ITEMS = [
  {
    colorClass: 'bg-signal-green',
    glyph: 'dot',
    label: 'Abierta · precio inferior a la media',
  },
  {
    colorClass: 'bg-signal-yellow',
    glyph: 'dot',
    label: 'Abierta · precio igual a la media',
  },
  {
    colorClass: 'bg-signal-red',
    glyph: 'dot',
    label: 'Abierta · precio superior a la media',
  },
  {
    colorClass: 'bg-signal-grey',
    glyph: 'closed',
    label: 'Cerrada',
  },
  {
    colorClass: 'bg-ink',
    glyph: 'cheapest',
    label: 'Más barata',
  },
] as const;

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
                className="mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center"
                aria-hidden="true"
                data-glyph={item.glyph}
              >
                {item.glyph === 'dot' && (
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${item.colorClass}`}
                  />
                )}
                {item.glyph === 'closed' && (
                  <span
                    className={`grid h-3.5 w-3.5 place-items-center rounded-full ${item.colorClass}`}
                  >
                    <svg
                      width="8"
                      height="8"
                      viewBox="0 0 8 8"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <circle cx="4" cy="4" r="4" fill="#ffffff" />
                      <path
                        d="M2.4 2.4 5.6 5.6M5.6 2.4 2.4 5.6"
                        fill="none"
                        stroke="#47515a"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                )}
                {item.glyph === 'cheapest' && (
                  <span
                    className={`grid h-3.5 w-3.5 place-items-center rounded-full ${item.colorClass}`}
                  >
                    <svg
                      width="10"
                      height="10"
                      viewBox="0 0 24 24"
                      fill="#ffffff"
                      aria-hidden="true"
                      focusable="false"
                      className="h-2.5 w-2.5"
                    >
                      <path
                        d="m12 2.5 2.85 5.78 6.38.93-4.62 4.5 1.09 6.35L12 17l-5.7 3.06 1.09-6.35-4.62-4.5 6.38-.93z"
                        transform="translate(0 0.72)"
                      />
                    </svg>
                  </span>
                )}
              </span>
              <span>{item.label}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
