import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Home from '../page';
import { clearCommunitiesCache } from '../utils/communities';
import { clearStationsCache } from '../utils/stationCache';
import { stationsByRegionUrl } from '../constants/ministryApi';
import type { Station } from '../types/station';

vi.mock('next/dynamic', () => ({
  default: () =>
    function MockMap() {
      return <div data-testid="map" />;
    },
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

describe('Home UX and reliability', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearCommunitiesCache();
    clearStationsCache();
    localStorage.clear();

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

  it('searches municipalities with spaces and ignores accents', async () => {
    mockMinistryFetch();
    render(<Home />);

    await selectAndalucia();
    await screen.findByText(/2 gasolineras\./);

    const input = screen.getByLabelText('Buscar por municipio');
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

    resolveStations?.(jsonResponse({ ListaEESSPrecio: mockStations }));
    await screen.findByText(/2 gasolineras\./);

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
    await screen.findByText(/2 gasolineras\./);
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
    await screen.findByText(/2 gasolineras\./);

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

    await waitFor(() => {
      expect(
        screen.getByText(/Mostrando gasolineras en un radio de/),
      ).toBeInTheDocument();
    });
    expect(
      await screen.findByRole('button', {
        name: 'Ver Estación A en el mapa',
        hidden: true,
      }),
    ).toBeInTheDocument();
  });
});
