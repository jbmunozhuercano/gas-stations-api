import { JSX } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLocationDot } from '@fortawesome/free-solid-svg-icons';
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
        <FontAwesomeIcon icon={faLocationDot} aria-hidden="true" />
      )}
      <span className={styles.label}>
        {loading ? 'Obteniendo...' : 'Cerca de mí'}
      </span>
    </button>
  );
}
