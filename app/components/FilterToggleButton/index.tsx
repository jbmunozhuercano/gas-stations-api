import { JSX } from 'react';

type FilterToggleButtonProps = {
  open: boolean;
  activeCount: number;
  onClick: () => void;
};

export function FilterToggleButton({
  open,
  activeCount,
  onClick,
}: FilterToggleButtonProps): JSX.Element {
  const label = open ? 'Ocultar filtros' : 'Mostrar filtros';

  return (
    <button
      type="button"
      className="relative flex h-10 w-10 flex-none items-center justify-center gap-1.5 rounded-control border border-line bg-surface px-0 text-sm font-medium text-ink-soft transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 sm:w-auto sm:px-3 lg:hidden"
      onClick={onClick}
      aria-expanded={open}
      aria-controls="filter-options-panel"
      aria-label={
        activeCount > 0
          ? `${label}, ${activeCount} ${activeCount === 1 ? 'activo' : 'activos'}`
          : label
      }
      title={label}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
        className="h-4 w-4 shrink-0"
      >
        <path d="M4 6h16M7 12h10M10 18h4" />
      </svg>
      <span className="hidden sm:inline">Filtros</span>
      {activeCount > 0 && (
        <span
          className="absolute -end-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[0.6rem] font-semibold leading-none text-on-accent"
          aria-hidden="true"
        >
          {activeCount}
        </span>
      )}
    </button>
  );
}
