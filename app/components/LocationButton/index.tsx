import { JSX } from 'react';
import styles from './LocationButton.module.css';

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
      className={`${styles.button} ${loading ? styles.loading : ''}`}
      onClick={onClick}
      disabled={disabled || loading}
      aria-busy={loading}
      aria-label={
        loading ? 'Obteniendo ubicación...' : 'Buscar gasolineras cerca de mí'
      }
    >
      {loading ? (
        <span className={styles.spinner} aria-hidden="true" />
      ) : (
        <svg
          viewBox="0 0 384 512"
          fill="currentColor"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M172.3 501.7C27 291 0 269.4 0 192 0 86 86 0 192 0s192 86 192 192c0 77.4-27 99-172.3 309.7a24 24 0 0 1-39.4 0zM192 272a80 80 0 1 0 0-160 80 80 0 0 0 0 160z" />
        </svg>
      )}
      <span className={styles.label}>
        {loading ? 'Obteniendo...' : 'Cerca de mí'}
      </span>
    </button>
  );
}
