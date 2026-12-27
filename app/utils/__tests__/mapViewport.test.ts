import { describe, it, expect } from 'vitest';
import {
  getFramingTarget,
  getMarkerColor,
  getStationsInBounds,
  isWithinBounds,
} from '../mapViewport';
import type { StationView } from '../stationView';
import type { Station } from '../../types/station';

function makeView(
  ideess: string,
  lat: number,
  lon: number,
  priceValue = 1.5,
): StationView {
  const station = {
    IDEESS: ideess,
    Rótulo: `Station ${ideess}`,
    Municipio: 'Madrid',
    'C.P.': '28001',
    Horario: 'L-D: 06:00-22:00',
    Latitud: String(lat).replace('.', ','),
    'Longitud (WGS84)': String(lon).replace('.', ','),
    'Precio Gasolina 95 E5': `${priceValue}`,
    'Precio Gasolina 98 E5': '',
    'Precio Gasoleo A': '',
    'Precio Gasoleo Premium': '',
  } as Station;

  return {
    station,
    lat,
    lon,
    latLng: [lat, lon],
    priceValue,
    priceText: String(priceValue),
    isOpen: true,
    isFavorite: false,
  };
}

const bounds = { south: 40, west: -4, north: 41, east: -3 };

describe('isWithinBounds', () => {
  it('checks coordinates inside the viewport including edges', () => {
    expect(isWithinBounds({ lat: 40.5, lon: -3.5 }, bounds)).toBe(true);
    expect(isWithinBounds({ lat: 40, lon: -4 }, bounds)).toBe(true);
    expect(isWithinBounds({ lat: 41.5, lon: -3.5 }, bounds)).toBe(false);
  });

  it('supports an optional margin in degrees', () => {
    expect(isWithinBounds({ lat: 41.01, lon: -3.5 }, bounds)).toBe(false);
    expect(isWithinBounds({ lat: 41.01, lon: -3.5 }, bounds, 0.05)).toBe(
      true,
    );
  });

  it('rejects invalid coordinates', () => {
    expect(isWithinBounds({ lat: NaN, lon: -3.5 }, bounds)).toBe(false);
  });
});

describe('getStationsInBounds', () => {
  it('returns only valid, priced stations inside the viewport', () => {
    const views = [
      makeView('1', 40.5, -3.5),
      makeView('2', 42, -3.5),
      makeView('3', 40.5, -3.5, NaN),
    ];
    const result = getStationsInBounds(views, bounds);
    expect(result.map((view) => view.station.IDEESS)).toEqual(['1']);
  });
});

describe('getMarkerColor', () => {
  it('uses grey for closed stations and price relative to average', () => {
    expect(getMarkerColor(false, 1.2, 1.5)).toBe('grey');
    expect(getMarkerColor(true, 1.2, 1.5)).toBe('green');
    expect(getMarkerColor(true, 1.5, 1.5)).toBe('yellow');
    expect(getMarkerColor(true, 1.8, 1.5)).toBe('red');
    expect(getMarkerColor(null, 1.5, 1.5)).toBe('yellow');
  });
});

describe('getFramingTarget', () => {
  it('fits bounds for multiple valid stations', () => {
    const target = getFramingTarget(
      [makeView('1', 40, -4), makeView('2', 41, -3)],
      [40.5, -3.5],
      7,
    );
    expect(target).toEqual({
      type: 'bounds',
      bounds: { south: 40, west: -4, north: 41, east: -3 },
    });
  });

  it('centers with zoom 14 for a single station', () => {
    expect(
      getFramingTarget([makeView('1', 40.4, -3.7)], [40.5, -3.5], 7),
    ).toEqual({
      type: 'center',
      latLng: [40.4, -3.7],
      zoom: 14,
    });
  });

  it('falls back to the region center when there are no valid stations', () => {
    expect(
      getFramingTarget([makeView('1', NaN, -3.7)], [40.5, -3.5], 7),
    ).toEqual({
      type: 'center',
      latLng: [40.5, -3.5],
      zoom: 7,
    });
  });
});
