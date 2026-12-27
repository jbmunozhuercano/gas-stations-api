import { JSX } from 'react';
import styles from './ClearButton.module.css';

type ClearButtonProps = {
  clearSelections: () => void;
};

export function ClearButton({
  clearSelections,
}: ClearButtonProps): JSX.Element {
  return (
    <button
      className={styles.button}
      onClick={clearSelections}
      aria-label="Limpiar todas las selecciones"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M3 21h18" />
        <path d="M5.5 14.5 13 7l5 5-7.5 7.5H8.5L5.5 16.5z" />
        <path d="M11 9.5 16 14.5" />
      </svg>
      <span className={styles.label}>Limpiar</span>
    </button>
  );
}
