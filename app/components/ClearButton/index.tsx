import { JSX } from 'react';

type ClearButtonProps = {
  clearSelections: () => void;
};

export function ClearButton({
  clearSelections,
}: ClearButtonProps): JSX.Element {
  return (
    <button
      type="button"
      className="col-span-2 flex h-10 w-full items-center justify-center gap-2 rounded-control border border-line bg-surface px-3 text-sm font-medium text-ink-soft transition-colors hover:bg-surface-muted hover:text-ink lg:col-span-1 lg:col-start-4 lg:w-full xl:w-[108px]"
      onClick={clearSelections}
      aria-label="Limpiar todas las selecciones"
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
        <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
        <path d="M3 3v5h5" />
      </svg>
      <span>Limpiar</span>
    </button>
  );
}
