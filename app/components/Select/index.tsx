import { JSX, useEffect, useState } from 'react';
import { loadCommunities, type Community } from '../../utils/communities';

type SelectProps = {
  regionCode: string;
  setRegionCode: (regionCode: string) => void;
  onSelectionIntent?: () => void;
};

const OPEN_KEYS = new Set(['ArrowDown', 'ArrowUp', 'Enter', ' ']);

type LoadStatus = 'loading' | 'ready' | 'error';

/**
 * The Select component is a dropdown that allows the user to select a region
 * of Spain.
 */

export function Select({
  regionCode,
  setRegionCode,
  onSelectionIntent,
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

  const handleSelectionIntent = () => {
    if (status === 'ready') onSelectionIntent?.();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLSelectElement>) => {
    if (status === 'ready' && OPEN_KEYS.has(event.key)) {
      onSelectionIntent?.();
    }
  };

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
        className="select-chevron h-10 min-w-0 flex-1 appearance-none truncate rounded-control border border-transparent bg-surface-muted pe-8 ps-3 text-[0.82rem] font-medium text-ink transition-colors hover:border-line-strong focus-visible:border-accent focus-visible:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/20 disabled:cursor-not-allowed disabled:border-transparent disabled:bg-surface-muted/70 disabled:text-ink-faint lg:h-10 lg:w-full lg:flex-none lg:text-sm xl:w-[200px]"
        value={regionCode}
        onChange={(e) => setRegionCode(e.target.value)}
        onFocus={handleSelectionIntent}
        onPointerDown={handleSelectionIntent}
        onKeyDown={handleKeyDown}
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
          className="h-10 rounded-control bg-accent px-3 text-[0.82rem] font-medium text-on-accent transition-colors hover:bg-accent-hover lg:text-sm"
          onClick={() => setRetryKey((key) => key + 1)}
          aria-label="Reintentar carga de comunidades"
        >
          Reintentar
        </button>
      )}
    </>
  );
}
