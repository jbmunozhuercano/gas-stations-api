import { describe, it, expect } from 'vitest';
import { buildStationViews, parsePrice } from '../stationView';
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
