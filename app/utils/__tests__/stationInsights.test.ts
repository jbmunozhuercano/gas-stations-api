import { describe, expect, it } from 'vitest';
import { getCheapestStationId } from '../stationInsights';
import type { Station } from '../../types/station';
import type { StationView } from '../stationView';

function makeView(id: string, priceValue: number): StationView {
  const station: Station = {
    IDEESS: id,
    Rótulo: `Station ${id}`,
    Municipio: 'Madrid',
    'C.P.': '28001',
    Horario: 'L-D: 06:00-22:00',
    Latitud: '40,4168',
    'Longitud (WGS84)': '-3,7038',
    'Precio Gasolina 95 E5': '1,45',
    'Precio Gasolina 98 E5': '1,65',
    'Precio Gasoleo A': '1,35',
    'Precio Gasoleo Premium': '1,55',
  };
  return {
    station,
    lat: 40.4168,
    lon: -3.7038,
    latLng: [40.4168, -3.7038],
    priceValue,
    priceText: Number.isFinite(priceValue)
      ? priceValue.toFixed(2).replace('.', ',')
      : '',
  };
}

describe('getCheapestStationId', () => {
  it('returns null for empty lists and lists with fewer than two valid prices', () => {
    expect(getCheapestStationId([])).toBeNull();
    expect(getCheapestStationId([makeView('001', 1.4)])).toBeNull();
    expect(
      getCheapestStationId([
        makeView('001', 1.4),
        makeView('002', 0),
        makeView('003', Number.NaN),
        makeView('004', Number.POSITIVE_INFINITY),
      ]),
    ).toBeNull();
  });

  it('ignores zero and non-finite prices and returns the lowest valid one', () => {
    expect(
      getCheapestStationId([
        makeView('001', 1.5),
        makeView('002', 0),
        makeView('003', Number.NaN),
        makeView('004', 1.25),
        makeView('005', Number.NEGATIVE_INFINITY),
      ]),
    ).toBe('004');
  });

  it('breaks price ties by lexicographically smaller IDEESS', () => {
    expect(
      getCheapestStationId([
        makeView('009', 1.2),
        makeView('002', 1.2),
        makeView('010', 1.2),
        makeView('003', 1.5),
      ]),
    ).toBe('002');
  });

  it('recalculates when the selected fuel views change', () => {
    const gasolina = [
      makeView('001', 1.45),
      makeView('002', 1.5),
      makeView('003', 1.4),
    ];
    const gasoleo = [
      makeView('001', 1.35),
      makeView('002', 1.4),
      makeView('003', 1.45),
    ];

    expect(getCheapestStationId(gasolina)).toBe('003');
    expect(getCheapestStationId(gasoleo)).toBe('001');
  });
});
