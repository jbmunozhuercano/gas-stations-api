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

describe('shareState open filter and sort', () => {
  it('parses open=1 and valid sort values', () => {
    expect(parseShareState('?open=1&sort=apertura')).toMatchObject({
      openOnly: true,
      sort: 'apertura',
    });
    expect(parseShareState('?open=1&sort=distancia')).toMatchObject({
      openOnly: true,
      sort: 'distancia',
    });
    expect(parseShareState('?sort=precio')).toMatchObject({
      sort: 'precio',
    });
  });

  it('ignores unsupported open and sort values', () => {
    expect(parseShareState('?open=0&sort=rapido')).toMatchObject({
      openOnly: undefined,
      sort: undefined,
    });
    expect(parseShareState('?open=true&sort=PRECIO')).toMatchObject({
      openOnly: undefined,
      sort: undefined,
    });
  });

  it('serializes open=1 only when active and sort only when not precio', () => {
    expect(buildShareStateQuery({})).toBe('');
    expect(buildShareStateQuery({ openOnly: false, sort: 'precio' })).toBe('');
    expect(buildShareStateQuery({ openOnly: true })).toBe('open=1');
    expect(buildShareStateQuery({ sort: 'distancia' })).toBe('sort=distancia');
    expect(buildShareStateQuery({ sort: 'apertura' })).toBe('sort=apertura');
    expect(
      buildShareStateQuery({
        regionCode: '01',
        query: 'Madrid',
        fuelSlug: 'gasoleo-a',
        stationId: '12345',
        openOnly: true,
        sort: 'apertura',
      }),
    ).toBe(
      'ccaa=01&q=Madrid&fuel=gasoleo-a&station=12345&open=1&sort=apertura',
    );
  });

  it('builds absolute-compatible URLs preserving foreign params, hash and no coordinates', () => {
    const nextUrl = buildShareStateUrl(
      'https://example.com/mapa?foo=1&sort=distancia&open=1#zona',
      {
        regionCode: '01',
        query: 'Madrid',
        stationId: '12345',
        openOnly: true,
        sort: 'apertura',
      },
    );
    const url = new URL(nextUrl, 'https://example.com');

    expect(url.pathname).toBe('/mapa');
    expect(url.searchParams.get('foo')).toBe('1');
    expect(url.searchParams.get('ccaa')).toBe('01');
    expect(url.searchParams.get('q')).toBe('Madrid');
    expect(url.searchParams.get('station')).toBe('12345');
    expect(url.searchParams.get('open')).toBe('1');
    expect(url.searchParams.get('sort')).toBe('apertura');
    expect(url.hash).toBe('#zona');
    expect(url.searchParams.has('lat')).toBe(false);
    expect(url.searchParams.has('lon')).toBe(false);
  });

  it('removes open and sort when state resets to defaults', () => {
    const nextUrl = buildShareStateUrl(
      'https://example.com/?ccaa=01&open=1&sort=apertura&foo=1#mapa',
      { regionCode: '01', sort: 'precio' },
    );

    expect(nextUrl).toBe('/?foo=1&ccaa=01#mapa');
  });
});
