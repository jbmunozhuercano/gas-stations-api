import type { StationView } from './stationView';
import type { StationSort } from './shareState';

function compareIdeess(a: StationView, b: StationView): number {
  if (a.station.IDEESS < b.station.IDEESS) return -1;
  if (a.station.IDEESS > b.station.IDEESS) return 1;
  return 0;
}

function compareFiniteAscending(a: number, b: number): number {
  const aFinite = Number.isFinite(a);
  const bFinite = Number.isFinite(b);
  if (aFinite && bFinite) {
    if (a < b) return -1;
    if (a > b) return 1;
    return 0;
  }
  if (aFinite) return -1;
  if (bFinite) return 1;
  return 0;
}

function comparePrice(a: StationView, b: StationView): number {
  return compareFiniteAscending(a.priceValue, b.priceValue);
}

function getOpeningRank(
  view: StationView,
  openById: ReadonlyMap<string, boolean | null>,
): number {
  const status = openById.get(view.station.IDEESS);
  if (status === true) return 0;
  if (status === false) return 2;
  return 1;
}

export function filterOpenStations(
  views: StationView[],
  openById: ReadonlyMap<string, boolean | null>,
): StationView[] {
  return views.filter(
    (view) => openById.get(view.station.IDEESS) === true,
  );
}

export function sortStationViews(
  views: StationView[],
  options: {
    sort: StationSort;
    favoriteIds: ReadonlySet<string>;
    openById: ReadonlyMap<string, boolean | null>;
    hasLocation: boolean;
  },
): StationView[] {
  const { sort, favoriteIds, openById, hasLocation } = options;
  const effectiveSort: StationSort =
    sort === 'distancia' && !hasLocation ? 'precio' : sort;

  return [...views].sort((a, b) => {
    const favoriteA = favoriteIds.has(a.station.IDEESS);
    const favoriteB = favoriteIds.has(b.station.IDEESS);
    if (favoriteA !== favoriteB) return favoriteA ? -1 : 1;

    if (effectiveSort === 'distancia') {
      const byDistance = compareFiniteAscending(
        a.station.distance ?? NaN,
        b.station.distance ?? NaN,
      );
      if (byDistance !== 0) return byDistance;
    } else if (effectiveSort === 'apertura') {
      const byOpening =
        getOpeningRank(a, openById) - getOpeningRank(b, openById);
      if (byOpening !== 0) return byOpening;
    }

    return comparePrice(a, b) || compareIdeess(a, b);
  });
}
