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
      className="flex h-10 w-10 flex-none items-center justify-center gap-1.5 rounded-control px-0 text-[0.82rem] font-medium text-ink-soft transition-colors hover:bg-surface-muted hover:text-ink lg:order-5 lg:h-10 lg:w-[108px] lg:gap-2 lg:px-3 lg:text-sm"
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
      <span className="hidden lg:inline">Limpiar</span>
    </button>
  );
}
