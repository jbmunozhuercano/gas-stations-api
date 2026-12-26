import { JSX, useEffect, useState } from 'react';
import styles from './Select.module.css';
import { loadCommunities, type Community } from '../../utils/communities';

type SelectProps = {
  regionCode: string;
  setRegionCode: (regionCode: string) => void;
};

type LoadStatus = 'loading' | 'ready' | 'error';

/**
 * The Select component is a dropdown that allows the user to select a region
 * of Spain.
 */

export function Select({
  regionCode,
  setRegionCode,
}: SelectProps): JSX.Element {
  const [communities, setCommunities] = useState<Community[]>([]);
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');

    loadCommunities()
      .then((data) => {
        if (cancelled) return;
        setCommunities(data);
        setStatus('ready');
      })
      .catch(() => {
        if (cancelled) return;
        setCommunities([]);
        setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [retryKey]);

  const placeholder =
    status === 'loading'
      ? 'Cargando…'
      : status === 'error'
        ? 'Error al cargar'
        : 'Comunidad';

  return (
    <>
      <select
        id="region-select"
        className={styles.select}
        value={regionCode}
        onChange={(e) => setRegionCode(e.target.value)}
        aria-label="Selecciona una comunidad autónoma"
        aria-busy={status === 'loading'}
        disabled={status !== 'ready'}
      >
        <option value="">{placeholder}</option>
        {status === 'ready' &&
          communities.map((community) => (
            <option key={community.IDCCAA} value={community.IDCCAA}>
              {community.CCAA}
            </option>
          ))}
      </select>
      {status === 'error' && (
        <button
          type="button"
          className={styles.retry}
          onClick={() => setRetryKey((key) => key + 1)}
          aria-label="Reintentar carga de comunidades"
        >
          Reintentar
        </button>
      )}
    </>
  );
}
