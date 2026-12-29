import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Home from '../page';
import { clearCommunitiesCache } from '../utils/communities';
import { preloadGasStationsMap } from '../utils/mapLoader';
import {
  clearStationsCache,
  getCachedStations,
} from '../utils/stationCache';
import { stationsByRegionUrl } from '../constants/ministryApi';
import type { Station } from '../types/station';

const parseMocks = vi.hoisted(() => ({
  parseCoordinate: vi.fn((value: string) =>
    parseFloat(value.replace(',', '.')),
  ),
  parsePrice: vi.fn((value: unknown) => {
    const raw = String(value ?? '').trim().replace(',', '.');
    return raw ? parseFloat(raw) : NaN;
  }),
}));

vi.mock('../utils/parseCoordinate', () => ({
  parseCoordinate: parseMocks.parseCoordinate,
}));

vi.mock('../utils/parsePrice', () => ({
  parsePrice: parseMocks.parsePrice,
}));

vi.mock('next/dynamic', () => ({
  default: () =>
    function MockMap({
      focusedStation,
    }: {
      focusedStation?: { IDEESS?: string } | null;
    }) {
      return (
        <div
          data-testid="map"
          data-focused={focusedStation?.IDEESS ?? ''}
        />
      );
    },
}));

vi.mock('../utils/mapLoader', () => ({
  loadGasStationsMap: vi.fn(() =>
    Promise.resolve({ default: function MockMap() { return null; } }),
  ),
  preloadGasStationsMap: vi.fn(),
}));

const mockCommunities = [{ IDCCAA: '01', CCAA: 'Andalucía' }];

const mockStations: Station[] = [
  {
    IDEESS: '001',
    Rótulo: 'Estación A',
    Municipio: 'San Sebastián',
    'C.P.': '20001',
    Horario: 'L-D: 06:00-22:00',
    Latitud: '40,4168',
    'Longitud (WGS84)': '-3,7038',
    'Precio Gasolina 95 E5': '1,45',
    'Precio Gasolina 98 E5': '1,65',
    'Precio Gasoleo A': '1,35',
    'Precio Gasoleo Premium': '1,55',
  },
  {
    IDEESS: '002',
    Rótulo: 'Estación B',
    Municipio: 'Alcorcón',
    'C.P.': '28921',
    Horario: 'L-D: 06:00-22:00',
    Latitud: '40,3000',
    'Longitud (WGS84)': '-3,8000',
    'Precio Gasolina 95 E5': '1,50',
    'Precio Gasolina 98 E5': '1,70',
    'Precio Gasoleo A': '1,40',
    'Precio Gasoleo Premium': '1,60',
  },
];

function jsonResponse(data: unknown): Response {
  return {
    ok: true,
    status: 200,
    json: () => Promise.resolve(data),
  } as Response;
}

function mockMinistryFetch() {
  return vi.spyOn(global, 'fetch').mockImplementation((input) => {
    const url = String(input);
    if (url.includes('ComunidadesAutonomas')) {
      return Promise.resolve(jsonResponse(mockCommunities));
    }
    if (url === stationsByRegionUrl('01')) {
      return Promise.resolve(
        jsonResponse({ ListaEESSPrecio: mockStations }),
      );
    }
    return Promise.reject(new Error(`Unexpected URL: ${url}`));
  });
}

async function selectAndalucia() {
  const select = await screen.findByRole('combobox', {
    name: 'Selecciona una comunidad autónoma',
  });
  await waitFor(() => expect(select).toBeEnabled());
  await userEvent.selectOptions(select, '01');
}

async function waitForStationsLoaded() {
  await waitFor(() => {
    expect(getCachedStations('01')).not.toBeNull();
    expect(
      screen.queryByText('Cargando gasolineras…'),
    ).not.toBeInTheDocument();
  });
}

function readStoredPreferences(): Record<string, unknown> | null {
  const raw = localStorage.getItem('gasStationsPreferences');
  return raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
}

describe('Home UX and reliability', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearCommunitiesCache();
    clearStationsCache();
    localStorage.clear();
    sessionStorage.clear();
    window.history.replaceState(null, '', '/');

    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    global.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };

    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: vi.fn(),
      },
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearCommunitiesCache();
    clearStationsCache();
    sessionStorage.clear();
    window.history.replaceState(null, '', '/');
  });

  it('does not mount the map until a community is selected', async () => {
    mockMinistryFetch();
    render(<Home />);

    expect(screen.queryByTestId('map')).not.toBeInTheDocument();
    expect(
      screen.getByText(
        'Selecciona una comunidad autónoma para ver el mapa',
      ),
    ).toBeInTheDocument();

    await selectAndalucia();

    expect(await screen.findByTestId('map')).toBeInTheDocument();
  });

  it('preloads the map chunk on community selector intent and selection', async () => {
    mockMinistryFetch();
    render(<Home />);

    const select = await screen.findByRole('combobox', {
      name: 'Selecciona una comunidad autónoma',
    });
    await waitFor(() => expect(select).toBeEnabled());
    expect(vi.mocked(preloadGasStationsMap)).not.toHaveBeenCalled();

    fireEvent.pointerDown(select);
    expect(vi.mocked(preloadGasStationsMap)).toHaveBeenCalledTimes(1);

    fireEvent.change(select, { target: { value: '01' } });
    expect(vi.mocked(preloadGasStationsMap)).toHaveBeenCalledTimes(2);
  });

  it('persists fetched stations in sessionStorage', async () => {
    mockMinistryFetch();
    render(<Home />);

    await selectAndalucia();
    await waitForStationsLoaded();

    const persisted = JSON.parse(
      sessionStorage.getItem('gasStationsCache:v1:01') ?? 'null',
    ) as {
      version: number;
      regionCode: string;
      stations: Station[];
    } | null;
    expect(persisted).toMatchObject({
      version: 1,
      regionCode: '01',
      stations: mockStations,
    });
  });

  it('restores persisted stations without a station fetch or loading state', async () => {
    clearStationsCache();
    sessionStorage.setItem(
      'gasStationsCache:v1:01',
      JSON.stringify({
        version: 1,
        regionCode: '01',
        stations: mockStations,
        expiresAt: Date.now() + 10 * 60 * 1000,
        lastAccessedAt: Date.now(),
      }),
    );
    localStorage.setItem(
      'gasStationsPreferences',
      JSON.stringify({ version: 1, regionCode: '01' }),
    );
    const fetchMock = mockMinistryFetch();
    render(<Home />);

    expect(await screen.findByTestId('map')).toBeInTheDocument();
    await waitForStationsLoaded();

    expect(
      screen.queryByText('Cargando gasolineras…'),
    ).not.toBeInTheDocument();
    expect(
      fetchMock.mock.calls.filter(([input]) =>
        String(input).includes('FiltroCCAA'),
      ),
    ).toHaveLength(0);
  });

  it('focuses and preserves a station shared through the URL', async () => {
    window.history.replaceState(null, '', '/?ccaa=01&station=002');
    mockMinistryFetch();
    render(<Home />);

    await waitForStationsLoaded();
    await waitFor(() => {
      expect(screen.getByTestId('map')).toHaveAttribute('data-focused', '002');
    });
    expect(window.location.search).toContain('station=002');
  });

  it('announces filter and fuel changes through a polite live region', async () => {
    mockMinistryFetch();
    render(<Home />);
    await selectAndalucia();
    await waitForStationsLoaded();

    const initialAnnouncement = await screen.findByText(
      '2 estaciones disponibles, ordenadas por Gasolina 95 E5.',
    );
    expect(initialAnnouncement).toHaveAttribute('aria-live', 'polite');
    expect(initialAnnouncement).toHaveAttribute('aria-atomic', 'true');

    const fuelSelect = screen.getByLabelText('Selecciona tipo de combustible');
    await userEvent.selectOptions(fuelSelect, 'Precio Gasolina 98 E5');

    expect(
      await screen.findByText(
        '2 estaciones disponibles, ordenadas por Gasolina 98 E5.',
      ),
    ).toBeInTheDocument();
  });

  it('keeps loading stations when sessionStorage writes fail', async () => {
    const originalSetItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      key: string,
      value: string,
    ) {
      if (this === sessionStorage) {
        throw new DOMException('Quota exceeded', 'QuotaExceededError');
      }
      return originalSetItem.call(this, key, value);
    });
    mockMinistryFetch();
    render(<Home />);

    await selectAndalucia();
    await waitForStationsLoaded();

    expect(await screen.findByTestId('map')).toBeInTheDocument();
    expect(getCachedStations('01')).toEqual(mockStations);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('searches municipalities with spaces and ignores accents', async () => {
    mockMinistryFetch();
    render(<Home />);

    await selectAndalucia();
    await waitForStationsLoaded();

    const input = screen.getByLabelText(
      'Buscar por municipio, estación o código postal',
    );
    await userEvent.type(input, 'san sebastian');
    expect(input).toHaveValue('san sebastian');

    expect(
      await screen.findByRole('button', {
        name: 'Ver Estación A en el mapa',
        hidden: true,
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', {
        name: 'Ver Estación B en el mapa',
        hidden: true,
      }),
    ).not.toBeInTheDocument();
  });

  it('shows loading and lets the user retry after a fetch error', async () => {
    let resolveStations: ((value: Response) => void) | undefined;
    const stationsPromise = new Promise<Response>((resolve) => {
      resolveStations = resolve;
    });
    let stationAttempts = 0;

    vi.spyOn(global, 'fetch').mockImplementation((input) => {
      const url = String(input);
      if (url.includes('ComunidadesAutonomas')) {
        return Promise.resolve(jsonResponse(mockCommunities));
      }
      stationAttempts += 1;
      if (stationAttempts === 1) return stationsPromise;
      if (stationAttempts === 2) {
        return Promise.reject(new Error('Fallo de red'));
      }
      return Promise.resolve(jsonResponse({ ListaEESSPrecio: mockStations }));
    });

    render(<Home />);
    await selectAndalucia();

    expect(
      await screen.findByText('Cargando gasolineras…'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('station-list-skeleton')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    expect(screen.getAllByRole('status')).toHaveLength(1);

    resolveStations?.(jsonResponse({ ListaEESSPrecio: mockStations }));
    await waitForStationsLoaded();
    expect(
      screen.queryByTestId('station-list-skeleton'),
    ).not.toBeInTheDocument();

    // Force a new request by clearing the in-memory cache and selecting again.
    clearStationsCache();
    const clearButton = screen.getByRole('button', {
      name: 'Limpiar todas las selecciones',
    });
    await userEvent.click(clearButton);
    await selectAndalucia();

    expect(
      await screen.findByText(
        'No se pudieron cargar las gasolineras. Comprueba tu conexión e inténtalo de nuevo.',
      ),
    ).toBeInTheDocument();

    const retry = screen.getByRole('button', { name: 'Reintentar' });
    await userEvent.click(retry);

    await waitFor(() => {
      expect(stationAttempts).toBe(3);
    });
    await waitForStationsLoaded();
    expect(
      screen.queryByTestId('station-list-skeleton'),
    ).not.toBeInTheDocument();
  });

  it('keeps the location button available after a geolocation error and retries', async () => {
    mockMinistryFetch();
    const getCurrentPosition = vi.mocked(
      navigator.geolocation.getCurrentPosition,
    );
    getCurrentPosition.mockImplementation((_success, error) => {
      error?.({
        code: 1,
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
        message: 'Denied',
      });
    });

    render(<Home />);
    await selectAndalucia();
    await waitForStationsLoaded();

    const locationButton = screen.getByRole('button', {
      name: 'Buscar gasolineras cerca de mí',
    });
    await userEvent.click(locationButton);

    expect(
      await screen.findByText('Ubicación denegada por el usuario'),
    ).toBeInTheDocument();
    expect(locationButton).toBeEnabled();

    getCurrentPosition.mockImplementation((success) => {
      success({
        coords: {
          latitude: 40.4168,
          longitude: -3.7038,
          accuracy: 10,
          altitude: null,
          altitudeAccuracy: null,
          heading: null,
          speed: null,
        },
        timestamp: Date.now(),
        toJSON: () => ({}),
      } as GeolocationPosition);
    });

    await userEvent.click(locationButton);

    expect(
      await screen.findByText('A 3 km de tu ubicación'),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('button', {
        name: 'Ver Estación A en el mapa',
        hidden: true,
      }),
    ).toBeInTheDocument();
  });

  it('clears only the search from the input while keeping community, fuel and stations', async () => {
    const fetchMock = mockMinistryFetch();
    render(<Home />);

    await selectAndalucia();
    await waitForStationsLoaded();

    const fuelSelect = screen.getByLabelText(
      'Selecciona tipo de combustible',
    );
    await userEvent.selectOptions(fuelSelect, 'Precio Gasoleo A');

    const input = screen.getByLabelText(
      'Buscar por municipio, estación o código postal',
    );
    await userEvent.type(input, 'san sebastian');

    await waitFor(() => {
      expect(
        screen.queryByRole('button', {
          name: 'Ver Estación B en el mapa',
          hidden: true,
        }),
      ).not.toBeInTheDocument();
    });

    await userEvent.click(
      screen.getByRole('button', { name: 'Limpiar búsqueda' }),
    );

    expect(input).toHaveValue('');
    expect(fuelSelect).toHaveValue('Precio Gasoleo A');
    expect(
      screen.getByLabelText('Selecciona una comunidad autónoma'),
    ).toHaveValue('01');
    await userEvent.type(input, 'estacion');
    expect(await screen.findByText('2 estaciones')).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.filter(([input]) =>
        String(input).includes('FiltroCCAA'),
      ),
    ).toHaveLength(1);
  });

  it('hydrates a shared URL with community, query and fuel', async () => {
    window.history.replaceState(
      null,
      '',
      '/?ccaa=01&q=san&fuel=gasoleo-a',
    );
    mockMinistryFetch();
    render(<Home />);

    expect(await screen.findByTestId('map')).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.getByLabelText('Selecciona una comunidad autónoma'),
      ).toHaveValue('01');
    });
    expect(
      screen.getByLabelText('Selecciona tipo de combustible'),
    ).toHaveValue('Precio Gasoleo A');
    expect(
      screen.getByLabelText(
        'Buscar por municipio, estación o código postal',
      ),
    ).toHaveValue('san');

    expect(
      await screen.findByRole('button', {
        name: 'Ver Estación A en el mapa',
        hidden: true,
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', {
        name: 'Ver Estación B en el mapa',
        hidden: true,
      }),
    ).not.toBeInTheDocument();
  });

  it('gives URL values precedence over saved preferences', async () => {
    localStorage.setItem(
      'gasStationsPreferences',
      JSON.stringify({
        version: 1,
        regionCode: '01',
        fuel: 'gasoleo-a',
      }),
    );
    window.history.replaceState(
      null,
      '',
      '/?ccaa=01&q=Alcorc%C3%B3n&fuel=gasolina98',
    );
    mockMinistryFetch();
    render(<Home />);

    expect(await screen.findByTestId('map')).toBeInTheDocument();
    expect(
      screen.getByLabelText('Selecciona tipo de combustible'),
    ).toHaveValue('Precio Gasolina 98 E5');
    expect(
      screen.getByLabelText(
        'Buscar por municipio, estación o código postal',
      ),
    ).toHaveValue('Alcorcón');
    expect(
      await screen.findByRole('button', {
        name: 'Ver Estación B en el mapa',
        hidden: true,
      }),
    ).toBeInTheDocument();
  });

  it('ignores an unknown community in the URL without fetching its stations', async () => {
    window.history.replaceState(null, '', '/?ccaa=99&fuel=invalid&q=x');
    const fetchMock = mockMinistryFetch();
    render(<Home />);

    await waitFor(() => {
      expect(
        screen.getByLabelText('Selecciona una comunidad autónoma'),
      ).toBeEnabled();
    });

    expect(
      fetchMock.mock.calls.some(([input]) =>
        String(input).includes('FiltroCCAA'),
      ),
    ).toBe(false);
    expect(
      screen.getByText(
        'Selecciona una comunidad autónoma para ver el mapa',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText('Selecciona tipo de combustible'),
    ).toHaveValue('Precio Gasolina 95 E5');
  });

  it('updates the URL with replaceState while preserving foreign params and hash', async () => {
    window.history.replaceState(null, '', '/mapa?foo=1#zona');
    const replaceSpy = vi.spyOn(window.history, 'replaceState');
    const pushSpy = vi.spyOn(window.history, 'pushState');
    mockMinistryFetch();
    render(<Home />);

    await waitFor(() => expect(replaceSpy).toHaveBeenCalled());
    await selectAndalucia();
    await waitForStationsLoaded();

    await userEvent.selectOptions(
      screen.getByLabelText('Selecciona tipo de combustible'),
      'Precio Gasoleo A',
    );
    await userEvent.type(
      screen.getByLabelText(
        'Buscar por municipio, estación o código postal',
      ),
      'san',
    );

    await waitFor(
      () => {
        const lastUrl = replaceSpy.mock.calls.at(-1)?.[2];
        const url = new URL(String(lastUrl), 'http://localhost');
        expect(url.pathname).toBe('/mapa');
        expect(url.searchParams.get('foo')).toBe('1');
        expect(url.searchParams.get('ccaa')).toBe('01');
        expect(url.searchParams.get('fuel')).toBe('gasoleo-a');
        expect(url.searchParams.get('q')).toBe('san');
        expect(url.hash).toBe('#zona');
        expect(url.searchParams.has('lat')).toBe(false);
        expect(url.searchParams.has('lon')).toBe(false);
      },
      { timeout: 2000 },
    );
    expect(pushSpy).not.toHaveBeenCalled();
  });

  it('restores saved preferences and clears only the remembered region', async () => {
    localStorage.setItem(
      'gasStationsPreferences',
      JSON.stringify({
        version: 1,
        regionCode: '01',
        fuel: 'gasoleo-a',
      }),
    );
    mockMinistryFetch();
    render(<Home />);

    expect(await screen.findByTestId('map')).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.getByLabelText('Selecciona una comunidad autónoma'),
      ).toHaveValue('01');
    });
    expect(
      screen.getByLabelText('Selecciona tipo de combustible'),
    ).toHaveValue('Precio Gasoleo A');
    await waitForStationsLoaded();

    await userEvent.click(
      screen.getByRole('button', { name: 'Limpiar todas las selecciones' }),
    );

    await waitFor(() => {
      const stored = readStoredPreferences();
      expect(stored?.regionCode).toBeUndefined();
      expect(stored?.fuel).toBe('gasoleo-a');
    });
    expect(
      screen.getByLabelText('Selecciona una comunidad autónoma'),
    ).toHaveValue('');
    expect(
      screen.getByLabelText('Selecciona tipo de combustible'),
    ).toHaveValue('Precio Gasoleo A');
  });

  it('shows quick communities in the initial state and loads the selected one', async () => {
    mockMinistryFetch();
    render(<Home />);

    const quickRegion = await screen.findByRole('region', {
      name: 'Comunidades frecuentes',
    });
    const quickChip = within(quickRegion).getByRole('button', {
      name: 'Andalucía',
    });
    await userEvent.click(quickChip);

    expect(await screen.findByTestId('map')).toBeInTheDocument();
    await waitForStationsLoaded();
    expect(
      screen.queryByRole('region', { name: 'Comunidades frecuentes' }),
    ).not.toBeInTheDocument();
    expect(readStoredPreferences()?.regionCode).toBe('01');
  });

  it('shows the station count once in the list header without the removed toast', async () => {
    mockMinistryFetch();
    render(<Home />);

    await selectAndalucia();
    await waitForStationsLoaded();
    await userEvent.type(
      screen.getByLabelText('Buscar por municipio, estación o código postal'),
      'estacion',
    );

    expect(await screen.findByText('2 estaciones')).toBeInTheDocument();
    expect(screen.getAllByText('2 estaciones')).toHaveLength(1);
    expect(screen.queryByText(/Encontradas:/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Precio medio para/)).not.toBeInTheDocument();
  });

  it('does not reparse coordinates or prices on the 60 second clock tick', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const freshStations = mockStations.map((station) => ({ ...station }));
      vi.spyOn(global, 'fetch').mockImplementation((input) => {
        const url = String(input);
        if (url.includes('ComunidadesAutonomas')) {
          return Promise.resolve(jsonResponse(mockCommunities));
        }
        if (url === stationsByRegionUrl('01')) {
          return Promise.resolve(
            jsonResponse({ ListaEESSPrecio: freshStations }),
          );
        }
        return Promise.reject(new Error(`Unexpected URL: ${url}`));
      });
      render(<Home />);
      const select = await screen.findByRole('combobox', {
        name: 'Selecciona una comunidad autónoma',
      });
      await waitFor(() => expect(select).toBeEnabled());
      fireEvent.change(select, { target: { value: '01' } });
      await waitForStationsLoaded();

      expect(parseMocks.parseCoordinate).toHaveBeenCalledTimes(4);
      expect(parseMocks.parsePrice).toHaveBeenCalledTimes(8);
      parseMocks.parseCoordinate.mockClear();
      parseMocks.parsePrice.mockClear();

      await act(async () => {
        vi.advanceTimersByTime(60_000);
      });

      expect(parseMocks.parseCoordinate).not.toHaveBeenCalled();
      expect(parseMocks.parsePrice).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
});
