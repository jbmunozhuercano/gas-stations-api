import { describe, expect, it } from 'vitest';
import {
  buildStationBases,
  getFuelViews,
  type StationView,
} from '../stationView';
import { filterOpenStations, sortStationViews } from '../stationSort';
import type { Station } from '../../types/station';

function makeStation(
  id: string,
  price: string,
  extra: Partial<Station> = {},
): Station {
  return {
    IDEESS: id,
    Rótulo: `Station ${id}`,
    Municipio: 'Madrid',
    'C.P.': '28001',
    Horario: '24h',
    Latitud: '40,4168',
    'Longitud (WGS84)': '-3,7038',
    'Precio Gasolina 95 E5': price,
    'Precio Gasolina 98 E5': '',
    'Precio Gasoleo A': '',
    'Precio Gasoleo Premium': '',
    ...extra,
  };
}

function makeViews(stations: Station[]): StationView[] {
  return getFuelViews(buildStationBases(stations), 'Precio Gasolina 95 E5');
}

const openById = new Map<string, boolean | null>([
  ['001', true],
  ['002', null],
  ['003', false],
]);

describe('filterOpenStations', () => {
  it('keeps only stations whose status is explicitly open', () => {
    const views = makeViews([
      makeStation('001', '1,45'),
      makeStation('002', '1,40'),
      makeStation('003', '1,30'),
      makeStation('004', '1,35'),
    ]);

    expect(
      filterOpenStations(views, openById).map((view) => view.station.IDEESS),
    ).toEqual(['001']);
  });
});

describe('sortStationViews', () => {
  it('sorts by price with favorites first and keeps unknown prices last', () => {
    const views = makeViews([
      makeStation('003', '1,30'),
      makeStation('002', '1,45'),
      makeStation('001', '1,45'),
      makeStation('004', ''),
    ]);

    const sorted = sortStationViews(views, {
      sort: 'precio',
      favoriteIds: new Set(['003']),
      openById,
      hasLocation: false,
    });

    expect(sorted.map((view) => view.station.IDEESS)).toEqual([
      '003',
      '001',
      '002',
      '004',
    ]);
  });

  it('breaks price ties deterministically by IDEESS', () => {
    const views = makeViews([
      makeStation('B', '1,45'),
      makeStation('A', '1,45'),
      makeStation('C', '1,45'),
    ]);

    const sorted = sortStationViews(views, {
      sort: 'precio',
      favoriteIds: new Set(),
      openById: new Map(),
      hasLocation: false,
    });

    expect(sorted.map((view) => view.station.IDEESS)).toEqual([
      'A',
      'B',
      'C',
    ]);
  });

  it('sorts by distance with favorites first, non-finite last and price/IDEESS ties', () => {
    const views = makeViews([
      makeStation('001', '1,50', { distance: 2 }),
      makeStation('002', '1,30', { distance: 1 }),
      makeStation('003', '1,45', { distance: 1 }),
      makeStation('004', '1,20', { distance: 3 }),
      makeStation('005', '1,10'),
    ]);

    const sorted = sortStationViews(views, {
      sort: 'distancia',
      favoriteIds: new Set(['004']),
      openById,
      hasLocation: true,
    });

    expect(sorted.map((view) => view.station.IDEESS)).toEqual([
      '004',
      '002',
      '003',
      '001',
      '005',
    ]);
  });

  it('falls back to price order when distance sort has no active location', () => {
    const views = makeViews([
      makeStation('001', '1,50', { distance: 1 }),
      makeStation('002', '1,30', { distance: 3 }),
      makeStation('003', '1,45', { distance: 2 }),
    ]);

    const sorted = sortStationViews(views, {
      sort: 'distancia',
      favoriteIds: new Set(),
      openById,
      hasLocation: false,
    });

    expect(sorted.map((view) => view.station.IDEESS)).toEqual([
      '002',
      '003',
      '001',
    ]);
  });

  it('sorts by opening rank (open, unknown, closed) then price, with favorites first', () => {
    const views = makeViews([
      makeStation('001', '1,40'),
      makeStation('002', '1,30'),
      makeStation('003', '1,20'),
    ]);

    const sorted = sortStationViews(views, {
      sort: 'apertura',
      favoriteIds: new Set(),
      openById,
      hasLocation: false,
    });

    expect(sorted.map((view) => view.station.IDEESS)).toEqual([
      '001',
      '002',
      '003',
    ]);

    const withFavorite = sortStationViews(views, {
      sort: 'apertura',
      favoriteIds: new Set(['003']),
      openById,
      hasLocation: false,
    });
    expect(withFavorite.map((view) => view.station.IDEESS)).toEqual([
      '003',
      '001',
      '002',
    ]);
  });

  it('does not mutate the input array', () => {
    const views = makeViews([
      makeStation('002', '1,30'),
      makeStation('001', '1,40'),
    ]);
    const original = [...views];

    sortStationViews(views, {
      sort: 'precio',
      favoriteIds: new Set(),
      openById,
      hasLocation: false,
    });

    expect(views).toEqual(original);
  });
});
