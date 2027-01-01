import { JSX } from 'react';

interface LocationButtonProps {
  onClick: () => void;
  loading: boolean;
  disabled?: boolean;
}

export function LocationButton({
  onClick,
  loading,
  disabled,
}: LocationButtonProps): JSX.Element {
  return (
    <button
      type="button"
      className="flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-control bg-accent px-2.5 text-[0.82rem] font-medium text-on-accent transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 lg:h-10 lg:w-full lg:flex-none lg:gap-2 lg:px-3.5 lg:text-sm xl:w-[132px]"
      onClick={onClick}
      disabled={disabled || loading}
      aria-busy={loading}
      aria-label={
        loading ? 'Obteniendo ubicación...' : 'Buscar gasolineras cerca de mí'
      }
    >
      {loading ? (
        <span
          className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-on-accent/35 border-t-on-accent"
          aria-hidden="true"
        />
      ) : (
        <svg
          viewBox="0 0 384 512"
          fill="currentColor"
          aria-hidden="true"
          focusable="false"
          className="h-3.5 w-3.5 shrink-0 lg:h-4 lg:w-4"
        >
          <path d="M172.3 501.7C27 291 0 269.4 0 192 0 86 86 0 192 0s192 86 192 192c0 77.4-27 99-172.3 309.7a24 24 0 0 1-39.4 0zM192 272a80 80 0 1 0 0-160 80 80 0 0 0 0 160z" />
        </svg>
      )}
      <span>{loading ? 'Obteniendo...' : 'Cerca de mí'}</span>
    </button>
  );
}
