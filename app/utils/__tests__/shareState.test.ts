import { describe, it, expect } from 'vitest';
import {
  buildShareStateQuery,
  buildShareStateUrl,
  getFuelKeyFromSlug,
  parseShareState,
} from '../shareState';

describe('shareState', () => {
  it('parses valid community, query and fuel parameters', () => {
    expect(
      parseShareState(
        '?ccaa=01&q=San%20Sebasti%C3%A1n&fuel=gasoleo-a&station=12345',
      ),
    ).toEqual({
      regionCode: '01',
      query: 'San Sebastián',
      fuelSlug: 'gasoleo-a',
      stationId: '12345',
    });
  });

  it('returns empty state when parameters are absent', () => {
    expect(parseShareState('')).toEqual({
      regionCode: undefined,
      query: undefined,
      fuelSlug: undefined,
      stationId: undefined,
    });
  });

  it('truncates q to 80 characters and preserves interior spaces', () => {
    const longQuery = `  ${'a'.repeat(40)}   ${'b'.repeat(60)}  `;
    const parsed = parseShareState(`?q=${encodeURIComponent(longQuery)}`);

    expect(parsed.query).toHaveLength(80);
    expect(parsed.query).toContain('   ');
  });

  it('ignores invalid community codes, fuels and empty queries', () => {
    expect(
      parseShareState('?ccaa=1&q=%20%20&fuel=gasolina-95&station=bad%20id'),
    ).toEqual({
      regionCode: undefined,
      query: undefined,
      fuelSlug: undefined,
      stationId: undefined,
    });
    expect(
      parseShareState('?ccaa=abc&fuel=unknown&station=123456789012345678901'),
    ).toEqual({
      regionCode: undefined,
      query: undefined,
      fuelSlug: undefined,
      stationId: undefined,
    });
  });

  it('builds a query omitting empty values and the default fuel', () => {
    expect(
      buildShareStateQuery({
        regionCode: '01',
        query: '  San  ',
        fuelSlug: 'gasolina95',
      }),
    ).toBe('ccaa=01&q=San');

    expect(
      buildShareStateQuery({
        regionCode: '01',
        query: 'Valencia',
        fuelSlug: 'gasoleo-premium',
        stationId: '12345',
      }),
    ).toBe('ccaa=01&q=Valencia&fuel=gasoleo-premium&station=12345');

    expect(buildShareStateQuery({})).toBe('');
  });

  it('preserves unrelated parameters and hash while replacing share params', () => {
    const nextUrl = buildShareStateUrl(
      'https://example.com/mapa?foo=1&ccaa=99&fuel=gasoleo-a#zona',
      {
        regionCode: '01',
        query: 'San Sebastián',
        fuelSlug: 'gasolina98',
        stationId: '12345',
      },
    );
    const url = new URL(nextUrl, 'https://example.com');

    expect(url.pathname).toBe('/mapa');
    expect(url.searchParams.get('foo')).toBe('1');
    expect(url.searchParams.get('ccaa')).toBe('01');
    expect(url.searchParams.get('q')).toBe('San Sebastián');
    expect(url.searchParams.get('fuel')).toBe('gasolina98');
    expect(url.searchParams.get('station')).toBe('12345');
    expect(url.hash).toBe('#zona');
    expect(url.searchParams.has('lat')).toBe(false);
    expect(url.searchParams.has('lon')).toBe(false);
  });

  it('removes share params when values are empty', () => {
    const nextUrl = buildShareStateUrl(
      'https://example.com/?ccaa=01&q=San&fuel=gasoleo-a&station=12345&foo=1#mapa',
      {},
    );

    expect(nextUrl).toBe('/?foo=1#mapa');
  });

  it('maps known fuel slugs to station price keys', () => {
    expect(getFuelKeyFromSlug('gasolina98')).toBe('Precio Gasolina 98 E5');
    expect(getFuelKeyFromSlug('gasoleo-a')).toBe('Precio Gasoleo A');
    expect(getFuelKeyFromSlug('unknown')).toBeUndefined();
  });
});
