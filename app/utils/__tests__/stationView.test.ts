import { describe, it, expect } from 'vitest';
import {
  buildBaseStationViews,
  buildStationViews,
  getFuelViews,
  getOpenStatusMap,
  parsePrice,
} from '../stationView';
import type { Station } from '../../types/station';

const FIXED_NOW = new Date('2026-01-15T12:00:00Z');

const stations: Station[] = [
  {
    IDEESS: '001',
    Rótulo: 'Station A',
    Municipio: 'Madrid',
    'C.P.': '28001',
    Horario: 'L-D: 06:00-22:00',
    Latitud: '40,4168',
    'Longitud (WGS84)': '-3,7038',
    'Precio Gasolina 95 E5': '1,45',
    'Precio Gasolina 98 E5': '',
    'Precio Gasoleo A': '1,35',
    'Precio Gasoleo Premium': '1,55',
  },
  {
    IDEESS: '002',
    Rótulo: 'Station B',
    Municipio: 'Madrid',
    'C.P.': '28002',
    Horario: 'L-V: 02:00-04:00',
    Latitud: 'invalid',
    'Longitud (WGS84)': '-3,8000',
    'Precio Gasolina 95 E5': '1,50',
    'Precio Gasolina 98 E5': '1,70',
    'Precio Gasoleo A': '1,40',
    'Precio Gasoleo Premium': '1,60',
  },
];

describe('parsePrice', () => {
  it('parses Spanish comma decimals and missing values', () => {
    expect(parsePrice('1,459')).toBe(1.459);
    expect(parsePrice('')).toBeNaN();
    expect(parsePrice(undefined)).toBeNaN();
  });
});

describe('buildStationViews', () => {
  it('derives coordinates, price, open state and favorites once', () => {
    const views = buildStationViews(stations, {
      priceKey: 'Precio Gasolina 95 E5',
      favorites: ['002'],
      now: FIXED_NOW,
    });

    expect(views).toHaveLength(2);
    expect(views[0]).toMatchObject({
      lat: 40.4168,
      lon: -3.7038,
      latLng: [40.4168, -3.7038],
      priceValue: 1.45,
      priceText: '1,45',
      isOpen: true,
      isFavorite: false,
    });
    expect(views[1]).toMatchObject({
      priceValue: 1.5,
      isFavorite: true,
    });
    expect(Number.isNaN(views[1].lat)).toBe(true);
    expect(Number.isNaN(views[1].lon)).toBe(false);
  });

  it('marks stations without the selected fuel as NaN price', () => {
    const views = buildStationViews([stations[0]], {
      priceKey: 'Precio Gasolina 98 E5',
      favorites: new Set(),
      now: FIXED_NOW,
    });
    expect(Number.isNaN(views[0].priceValue)).toBe(true);
    expect(views[0].priceText).toBe('');
  });
});

describe('incremental station views', () => {
  function makeTrackedStation() {
    let coordinateReads = 0;
    const priceReads = {
      'Precio Gasolina 95 E5': 0,
      'Precio Gasoleo A': 0,
    };
    const station = {
      IDEESS: '010',
      Rótulo: 'Incremental',
      Municipio: 'Madrid',
      'C.P.': '28001',
      Horario: 'L-D: 06:00-22:00',
      'Precio Gasolina 95 E5': '1,45',
      'Precio Gasolina 98 E5': '',
      'Precio Gasoleo A': '1,35',
      'Precio Gasoleo Premium': '',
    } as Station;

    Object.defineProperty(station, 'Latitud', {
      enumerable: true,
      get() {
        coordinateReads += 1;
        return '40,4168';
      },
    });
    Object.defineProperty(station, 'Longitud (WGS84)', {
      enumerable: true,
      get() {
        coordinateReads += 1;
        return '-3,7038';
      },
    });
    Object.defineProperty(station, 'Precio Gasolina 95 E5', {
      enumerable: true,
      value: {
        toString() {
          priceReads['Precio Gasolina 95 E5'] += 1;
          return '1,45';
        },
      },
    });
    Object.defineProperty(station, 'Precio Gasoleo A', {
      enumerable: true,
      value: {
        toString() {
          priceReads['Precio Gasoleo A'] += 1;
          return '1,35';
        },
      },
    });

    return {
      station,
      priceReads,
      get coordinateReads() {
        return coordinateReads;
      },
    };
  }

  it('parses coordinates once per station across filtered arrays', () => {
    const tracked = makeTrackedStation();

    const first = buildBaseStationViews([tracked.station]);
    const second = buildBaseStationViews([tracked.station]);
    const third = buildBaseStationViews([tracked.station]);

    expect(tracked.coordinateReads).toBe(2);
    expect(first[0]).toBe(second[0]);
    expect(first[0]).toBe(third[0]);
    expect(first[0].lat).toBe(40.4168);
    expect(first[0].lon).toBe(-3.7038);
  });

  it('parses each selected fuel once and reuses it across repeated view builds', () => {
    const tracked = makeTrackedStation();
    const baseViews = buildBaseStationViews([tracked.station]);

    const gasolineFirst = getFuelViews(baseViews, {
      priceKey: 'Precio Gasolina 95 E5',
    });
    const gasolineSecond = getFuelViews(
      buildBaseStationViews([tracked.station]),
      { priceKey: 'Precio Gasolina 95 E5' },
    );
    const diesel = getFuelViews(baseViews, { priceKey: 'Precio Gasoleo A' });
    getFuelViews(baseViews, { priceKey: 'Precio Gasoleo A' });

    expect(tracked.priceReads['Precio Gasolina 95 E5']).toBe(1);
    expect(tracked.priceReads['Precio Gasoleo A']).toBe(1);
    expect(gasolineFirst[0].priceValue).toBe(1.45);
    expect(gasolineSecond[0].priceValue).toBe(1.45);
    expect(diesel[0].priceValue).toBe(1.35);
    expect(tracked.coordinateReads).toBe(2);
  });

  it('recomputes open statuses separately without rebuilding price views', () => {
    const tracked = makeTrackedStation();
    const baseViews = buildBaseStationViews([tracked.station]);
    const views = getFuelViews(baseViews, {
      priceKey: 'Precio Gasolina 95 E5',
    });

    const open = getOpenStatusMap(
      baseViews,
      new Date('2026-01-15T12:00:00Z'),
    );
    const closed = getOpenStatusMap(
      baseViews,
      new Date('2026-01-15T23:00:00Z'),
    );

    expect(open.get('010')).toBe(true);
    expect(closed.get('010')).toBe(false);
    expect(tracked.priceReads['Precio Gasolina 95 E5']).toBe(1);
    expect(tracked.coordinateReads).toBe(2);
    expect(views[0].station).toBe(tracked.station);
  });
});
