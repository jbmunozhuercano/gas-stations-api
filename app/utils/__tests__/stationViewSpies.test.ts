import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Station } from '../../types/station';
import { FUEL_OPTIONS } from '../../constants/fuels';

const parseMocks = vi.hoisted(() => ({
  parseCoordinate: vi.fn((value: string) =>
    parseFloat(value.replace(',', '.')),
  ),
  parsePrice: vi.fn((value: unknown) => {
    const raw = String(value ?? '').trim().replace(',', '.');
    return raw ? parseFloat(raw) : NaN;
  }),
}));

vi.mock('../parseCoordinate', () => ({
  parseCoordinate: parseMocks.parseCoordinate,
}));

vi.mock('../parsePrice', () => ({
  parsePrice: parseMocks.parsePrice,
}));

import {
  buildOpenStatusMap,
  buildStationBases,
  getFuelViews,
} from '../stationView';

function makeStation(ideess: string, lat: string, offset = 0): Station {
  return {
    IDEESS: ideess,
    Rótulo: `Station ${ideess}`,
    Municipio: 'Madrid',
    'C.P.': '28001',
    Horario: 'L-D: 06:00-22:00',
    Latitud: lat,
    'Longitud (WGS84)': '-3,7038',
    'Precio Gasolina 95 E5': `1,${40 + offset}`,
    'Precio Gasolina 98 E5': `1,${60 + offset}`,
    'Precio Gasoleo A': `1,${30 + offset}`,
    'Precio Gasoleo Premium': `1,${50 + offset}`,
  };
}

const stations = [
  makeStation('001', '40,4168'),
  makeStation('002', '40,5000', 5),
];

describe('station view parse spying', () => {
  beforeEach(() => {
    parseMocks.parseCoordinate.mockClear();
    parseMocks.parsePrice.mockClear();
  });

  it('parses coordinates and all fuel prices once when building bases', () => {
    const bases = buildStationBases(stations);
    buildStationBases(stations);

    expect(parseMocks.parseCoordinate).toHaveBeenCalledTimes(4);
    expect(parseMocks.parsePrice).toHaveBeenCalledTimes(8);
    expect(bases[0].prices['Precio Gasolina 95 E5']).toBe(1.4);
    expect(bases[1].prices['Precio Gasoleo A']).toBe(1.35);
  });

  it('reuses fuel view arrays across all four fuels without new parsing', () => {
    const bases = buildStationBases(stations);
    parseMocks.parseCoordinate.mockClear();
    parseMocks.parsePrice.mockClear();

    const results = FUEL_OPTIONS.map((fuel) => {
      const first = getFuelViews(bases, fuel.key);
      const second = getFuelViews(bases, fuel.key);
      expect(first).toBe(second);
      return first;
    });

    expect(results).toHaveLength(4);
    expect(results[0][0].priceValue).toBe(1.4);
    expect(results[1][0].priceValue).toBe(1.6);
    expect(results[2][0].priceValue).toBe(1.3);
    expect(results[3][0].priceValue).toBe(1.5);
    expect(parseMocks.parseCoordinate).not.toHaveBeenCalled();
    expect(parseMocks.parsePrice).not.toHaveBeenCalled();
  });

  it('does not reparse when favorites or open statuses change', () => {
    const bases = buildStationBases(stations);
    const views = getFuelViews(bases, 'Precio Gasolina 95 E5');
    parseMocks.parseCoordinate.mockClear();
    parseMocks.parsePrice.mockClear();

    const favoritesA = new Set<string>();
    const favoritesB = new Set<string>(['001']);
    const openA = buildOpenStatusMap(views, new Date('2026-01-15T12:00:00Z'));
    const openB = buildOpenStatusMap(views, new Date('2026-01-15T23:00:00Z'));
    const sameViews = getFuelViews(bases, 'Precio Gasolina 95 E5');

    expect(sameViews).toBe(views);
    expect(favoritesA.has('001')).toBe(false);
    expect(favoritesB.has('001')).toBe(true);
    expect(openA.get('001')).toBe(true);
    expect(openB.get('001')).toBe(false);
    expect(parseMocks.parseCoordinate).not.toHaveBeenCalled();
    expect(parseMocks.parsePrice).not.toHaveBeenCalled();
  });
});
