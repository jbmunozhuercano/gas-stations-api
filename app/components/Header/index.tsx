import { JSX } from 'react';
import { ThemeSelector } from '../ThemeSelector';

/**
 * The Header component displays the title of the app and the date of the last
 * update.
 *
 * @returns {JSX.Element} The Header component.
 */

export function Header(): JSX.Element {
  const today = new Date(Date.now()).toLocaleDateString('es-ES', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <header className="relative z-30 border-b border-line bg-surface">
      <div className="mx-auto flex w-full max-w-[1400px] items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="grid h-9 w-9 shrink-0 place-items-center rounded-control bg-accent text-on-accent"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
            >
              <path d="M4 21V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v17H4Z" />
              <path d="M4 17h10M7 7h4v4H7z" />
              <path d="M14 9h2.5a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0v-6l-2.5-2.5" />
            </svg>
          </div>
          <div className="min-w-0">
            <h1 className="text-[1.15rem] font-semibold leading-snug tracking-[-0.025em] text-ink sm:text-[1.35rem]">
              Precios de combustible{' '}
              <span className="font-normal text-ink-muted">en España</span>
            </h1>
            <p className="mt-0.5 hidden text-xs text-ink-muted sm:block">
              Estaciones de servicio · Datos oficiales
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <p className="hidden shrink-0 items-center gap-2 rounded-full border border-line bg-surface-subtle px-3 py-1.5 text-xs text-ink-soft sm:flex">
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-signal-green"
              aria-hidden="true"
            />
            <span className="text-ink-muted">Actualizado</span>
            <time
              dateTime={new Date().toISOString().split('T')[0]}
              suppressHydrationWarning
              className="font-medium tabular-nums text-ink"
            >
              {today}
            </time>
          </p>
          <ThemeSelector />
        </div>
      </div>
    </header>
  );
}
