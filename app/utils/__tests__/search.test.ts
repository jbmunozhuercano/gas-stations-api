import { describe, it, expect } from 'vitest';
import { normalizeSearchText, matchesStation } from '../search';
import type { Station } from '../../types/station';

const station: Station = {
  IDEESS: '001',
  Rótulo: 'Estación de Servicio Alcorcón',
  Municipio: 'Alcorcón',
  'C.P.': '28921',
  Horario: 'L-D: 06:00-22:00',
  Latitud: '40,3',
  'Longitud (WGS84)': '-3,8',
  'Precio Gasolina 95 E5': '1,50',
  'Precio Gasolina 98 E5': '1,70',
  'Precio Gasoleo A': '1,40',
  'Precio Gasoleo Premium': '1,60',
};

describe('normalizeSearchText', () => {
  it('lowercases, removes diacritics and trims', () => {
    expect(normalizeSearchText('  San Sebastián  ')).toBe('san sebastian');
    expect(normalizeSearchText('L’Hospitalet')).toBe('l’hospitalet');
    expect(normalizeSearchText('España')).toBe('espana');
    expect(normalizeSearchText(null)).toBe('');
  });
});

describe('matchesStation', () => {
  it('matches municipality ignoring accents and case', () => {
    expect(matchesStation(station, normalizeSearchText('ALCORCON'))).toBe(true);
  });

  it('matches by postal code', () => {
    expect(matchesStation(station, '28921')).toBe(true);
  });

  it('matches by rótulo', () => {
    expect(matchesStation(station, normalizeSearchText('servicio'))).toBe(true);
    expect(matchesStation(station, normalizeSearchText('estacion'))).toBe(true);
  });

  it('returns false when nothing matches', () => {
    expect(matchesStation(station, 'madrid')).toBe(false);
  });

  it('returns true for an empty term', () => {
    expect(matchesStation(station, '')).toBe(true);
  });
});
