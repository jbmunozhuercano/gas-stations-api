import {
  DEFAULT_FUEL_SLUG,
  getFuelBySlug,
  isFuelSlug,
  type FuelKey,
  type FuelSlug,
} from '../constants/fuels';

export type StationSort = 'precio' | 'distancia' | 'apertura';

export interface ShareState {
  regionCode?: string;
  query?: string;
  fuelSlug?: FuelSlug;
  stationId?: string;
  openOnly?: boolean;
  sort?: StationSort;
}

const MAX_QUERY_LENGTH = 80;
const REGION_CODE_PATTERN = /^\d{2}$/;
const MAX_STATION_ID_LENGTH = 20;
const STATION_ID_PATTERN = /^[A-Za-z0-9_-]+$/;
const SHARE_KEYS = ['ccaa', 'q', 'fuel', 'station', 'open', 'sort'] as const;
const STATION_SORTS: readonly StationSort[] = [
  'precio',
  'distancia',
  'apertura',
];

export function isStationSort(value: unknown): value is StationSort {
  return (
    typeof value === 'string' &&
    STATION_SORTS.includes(value as StationSort)
  );
}

function normalizeQuery(value: string): string | undefined {
  const trimmed = value.trim().slice(0, MAX_QUERY_LENGTH);
  return trimmed.length > 0 ? trimmed : undefined;
}

function normalizeRegionCode(value: string | null): string | undefined {
  if (!value) return undefined;
  return REGION_CODE_PATTERN.test(value) ? value : undefined;
}

function normalizeStationId(value: string | null): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (
    trimmed.length === 0 ||
    trimmed.length > MAX_STATION_ID_LENGTH ||
    !STATION_ID_PATTERN.test(trimmed)
  ) {
    return undefined;
  }
  return trimmed;
}

function normalizeSort(value: string | null): StationSort | undefined {
  return isStationSort(value) ? value : undefined;
}

export function parseShareState(search: string): ShareState {
  const params = new URLSearchParams(
    search.startsWith('?') ? search.slice(1) : search,
  );
  const regionCode = normalizeRegionCode(params.get('ccaa'));
  const rawQuery = params.get('q');
  const query = rawQuery === null ? undefined : normalizeQuery(rawQuery);
  const rawFuel = params.get('fuel');
  const fuelSlug = rawFuel && isFuelSlug(rawFuel) ? rawFuel : undefined;
  const stationId = normalizeStationId(params.get('station'));
  const openOnly = params.get('open') === '1' ? true : undefined;
  const sort = normalizeSort(params.get('sort'));

  return { regionCode, query, fuelSlug, stationId, openOnly, sort };
}

export function buildShareStateQuery(state: ShareState): string {
  const params = new URLSearchParams();

  const regionCode = normalizeRegionCode(state.regionCode ?? null);
  if (regionCode) params.set('ccaa', regionCode);

  const query = state.query ? normalizeQuery(state.query) : undefined;
  if (query) params.set('q', query);

  const fuelSlug =
    state.fuelSlug && isFuelSlug(state.fuelSlug)
      ? state.fuelSlug
      : undefined;
  if (fuelSlug && fuelSlug !== DEFAULT_FUEL_SLUG) {
    params.set('fuel', fuelSlug);
  }

  const stationId = state.stationId
    ? normalizeStationId(state.stationId)
    : undefined;
  if (stationId) params.set('station', stationId);

  if (state.openOnly === true) params.set('open', '1');

  const sort = normalizeSort(state.sort ?? null);
  if (sort && sort !== 'precio') params.set('sort', sort);

  return params.toString();
}

export function buildShareStateUrl(
  currentUrl: string,
  state: ShareState,
): string {
  const url = new URL(currentUrl, 'http://localhost');
  for (const key of SHARE_KEYS) {
    url.searchParams.delete(key);
  }

  const nextParams = new URLSearchParams(buildShareStateQuery(state));
  nextParams.forEach((value, key) => {
    url.searchParams.set(key, value);
  });

  return `${url.pathname}${url.search}${url.hash}`;
}

export function getFuelKeyFromSlug(slug: string): FuelKey | undefined {
  return getFuelBySlug(slug)?.key;
}
