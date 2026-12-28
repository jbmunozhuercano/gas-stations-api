import { describe, it, expect } from 'vitest';
import {
  clusterStations,
  getClusterDiameter,
  getClusterLabel,
} from '../mapClusters';
import { buildStationViews } from '../stationView';
import type { Station } from '../../types/station';

const baseStation: Station = {
  IDEESS: '001',
  Rótulo: 'Station A',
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

function makeViews(stations: Station[]) {
  return buildStationViews(stations, {
    priceKey: 'Precio Gasolina 95 E5',
    favorites: [],
    now: new Date('2026-01-15T12:00:00Z'),
  });
}

describe('getClusterLabel', () => {
  it('keeps counts from 1 to 99', () => {
    expect(getClusterLabel(1)).toBe('1');
    expect(getClusterLabel(42)).toBe('42');
    expect(getClusterLabel(99)).toBe('99');
  });

  it('caps counts above 99 at 99+', () => {
    expect(getClusterLabel(100)).toBe('99+');
    expect(getClusterLabel(1500)).toBe('99+');
  });
});

describe('getClusterDiameter', () => {
  it('returns a constant size for each label length', () => {
    expect(getClusterDiameter('7')).toBe(34);
    expect(getClusterDiameter('42')).toBe(34);
    expect(getClusterDiameter('99+')).toBe(40);
    expect(getClusterDiameter('1234')).toBe(46);
  });
});

describe('clusterStations', () => {
  it('groups nearby stations at low zoom', () => {
    const views = makeViews([
      baseStation,
      {
        ...baseStation,
        IDEESS: '002',
        Latitud: '40,4170',
        'Longitud (WGS84)': '-3,7040',
      },
    ]);

    const clusters = clusterStations(views, 10);

    expect(clusters).toHaveLength(1);
    expect(clusters[0].stations).toHaveLength(2);
    expect(clusters[0].id).toMatch(/^cluster:/);
    expect(clusters[0].lat).toBeGreaterThan(40.4168);
    expect(clusters[0].lat).toBeLessThan(40.417);
  });

  it('keeps distant stations in separate clusters', () => {
    const views = makeViews([
      baseStation,
      {
        ...baseStation,
        IDEESS: '002',
        Latitud: '39,4699',
        'Longitud (WGS84)': '-0,3763',
      },
    ]);

    const clusters = clusterStations(views, 10);

    expect(clusters).toHaveLength(2);
    expect(clusters.every((cluster) => cluster.stations.length === 1)).toBe(
      true,
    );
  });

  it('returns individual stations at high zoom', () => {
    const views = makeViews([
      baseStation,
      {
        ...baseStation,
        IDEESS: '002',
        Latitud: '40,4170',
        'Longitud (WGS84)': '-3,7040',
      },
    ]);

    const clusters = clusterStations(views, 15);

    expect(clusters).toHaveLength(2);
    expect(clusters.map((cluster) => cluster.id)).toEqual(['001', '002']);
  });

  it('returns individual stations when zoom is unknown', () => {
    const views = makeViews([baseStation]);

    expect(clusterStations(views, null)).toEqual([
      {
        id: '001',
        lat: 40.4168,
        lon: -3.7038,
        stations: views,
      },
    ]);
  });
});
