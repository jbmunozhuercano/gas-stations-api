import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  cleanup,
  render,
  screen,
  fireEvent,
  within,
} from '@testing-library/react';
import { StationList } from '..';
import type { Station } from '../../../types/station';
import {
  buildOpenStatusMap,
  buildStationBases,
  getFuelViews,
} from '../../../utils/stationView';

const FIXED_NOW = new Date('2026-01-15T12:00:00Z');

beforeEach(() => {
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
});

const mockStations: Station[] = [
  {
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
  },
  {
    IDEESS: '002',
    Rótulo: 'Station B',
    Municipio: 'Barcelona',
    'C.P.': '08001',
    Horario: 'L-V: 07:00-21:00',
    Latitud: '41,3874',
    'Longitud (WGS84)': '2,1686',
    'Precio Gasolina 95 E5': '1,30',
    'Precio Gasolina 98 E5': '1,50',
    'Precio Gasoleo A': '1,25',
    'Precio Gasoleo Premium': '1,45',
  },
  {
    IDEESS: '003',
    Rótulo: 'Station C',
    Municipio: 'Valencia',
    'C.P.': '46001',
    Horario: 'L-D: 06:00-23:00',
    Latitud: '39,4699',
    'Longitud (WGS84)': '-0,3763',
    'Precio Gasolina 95 E5': '1,50',
    'Precio Gasolina 98 E5': '1,70',
    'Precio Gasoleo A': '1,40',
    'Precio Gasoleo Premium': '1,60',
  },
];

const defaultProps = {
  searchTerm: 'test',
  useLocation: false,
  selectedFuelLabel: 'Gasolina 95 E5',
  onStationClick: vi.fn(),
  onToggleFavorite: vi.fn(),
};

function renderList(overrides: {
  favorites?: string[];
  searchTerm?: string;
  useLocation?: boolean;
  loading?: boolean;
  onStationClick?: (station: Station) => void;
  onToggleFavorite?: (ideess: string) => void;
  stations?: Station[];
  priceKey?: keyof Station;
  averagePrice?: number;
  sort?: 'precio' | 'distancia' | 'apertura';
  hasLocation?: boolean;
  focusedStationId?: string | null;
  cheapestStationId?: string | null;
} = {}) {
  const {
    favorites = [],
    stations = mockStations,
    priceKey = 'Precio Gasolina 95 E5',
    averagePrice = 1.4,
    ...rest
  } = overrides;
  const baseViews = buildStationBases(stations);
  const views = getFuelViews(baseViews, priceKey);
  return render(
    <StationList
      {...defaultProps}
      stations={views}
      averagePrice={averagePrice}
      favoriteIds={new Set(favorites)}
      openById={buildOpenStatusMap(views, FIXED_NOW)}
      {...rest}
    />,
  );
}

describe('StationList favorites', () => {
  it('renders heart icon for each station', () => {
    renderList();
    const hearts = screen.getAllByRole('button', {
      name: /marcar como favorita|quitar de favoritas/i,
      hidden: true,
    });
    expect(hearts).toHaveLength(3);
  });

  it('shows outline heart for non-favorited stations', () => {
    renderList();
    const hearts = screen.getAllByRole('button', {
      name: /marcar como favorita/i,
      hidden: true,
    });
    expect(hearts).toHaveLength(3);
  });

  it('shows filled heart for favorited stations', () => {
    renderList({ favorites: ['001'] });
    const filled = screen.getAllByRole('button', {
      name: 'Quitar de favoritas',
      hidden: true,
    });
    expect(filled).toHaveLength(1);
    const outline = screen.getAllByRole('button', {
      name: 'Marcar como favorita',
      hidden: true,
    });
    expect(outline).toHaveLength(2);
  });

  it('calls onToggleFavorite with correct IDEESS on heart click', () => {
    const onToggleFavorite = vi.fn();
    renderList({ onToggleFavorite });
    const hearts = screen.getAllByRole('button', {
      name: /marcar como favorita/i,
      hidden: true,
    });
    fireEvent.click(hearts[0]);
    expect(onToggleFavorite).toHaveBeenCalledWith('002');
  });

  it('does not call onStationClick when heart is clicked', () => {
    const onStationClick = vi.fn();
    const onToggleFavorite = vi.fn();
    renderList({ onStationClick, onToggleFavorite });
    const heart = screen.getAllByRole('button', {
      name: /marcar como favorita/i,
      hidden: true,
    })[0];
    fireEvent.click(heart);
    expect(onStationClick).not.toHaveBeenCalled();
  });

  it('sorts favorited stations before non-favorited', () => {
    renderList({ favorites: ['003'] });
    const items = screen.getAllByRole('button', {
      name: /ver .* en el mapa/i,
      hidden: true,
    });
    expect(items[0]).toHaveTextContent('Station C');
    expect(items[1]).toHaveTextContent('Station B');
    expect(items[2]).toHaveTextContent('Station A');
  });

  it('sorts by price within favorited and non-favorited groups', () => {
    renderList({ favorites: ['003', '001'] });
    const items = screen.getAllByRole('button', {
      name: /ver .* en el mapa/i,
      hidden: true,
    });
    expect(items[0]).toHaveTextContent('Station A');
    expect(items[1]).toHaveTextContent('Station C');
    expect(items[2]).toHaveTextContent('Station B');
  });

  it('does not show favorites without search on mobile', () => {
    renderList({ searchTerm: '', favorites: ['001'] });
    const items = screen.queryAllByRole('button', {
      name: /ver .* en el mapa/i,
      hidden: true,
    });
    expect(items).toHaveLength(0);
  });

  it('shows count, sort fuel and average price in the list header', () => {
    renderList({ averagePrice: 1.4 });
    expect(screen.getByText('3 estaciones')).toBeInTheDocument();
    expect(
      screen.getByText('Ordenadas por Gasolina 95 E5'),
    ).toBeInTheDocument();
    expect(screen.getByText('1,40 €')).toBeInTheDocument();
  });

  it('shows price difference from the average next to each price', () => {
    renderList({ averagePrice: 1.4 });
    expect(screen.getByText('+0,05 €')).toBeInTheDocument();
    expect(screen.getByText('−0,10 €')).toBeInTheDocument();
    expect(screen.getByText('+0,10 €')).toBeInTheDocument();
  });

  it('shows the location radius badge only when using location', () => {
    renderList({ useLocation: true, searchTerm: '', averagePrice: 1.4 });
    expect(
      screen.getByText('A 3 km de tu ubicación'),
    ).toBeInTheDocument();

    cleanup();
    renderList({ useLocation: false, averagePrice: 1.4 });
    expect(
      screen.queryByText('A 3 km de tu ubicación'),
    ).not.toBeInTheDocument();
  });

  it('renders an aria-hidden skeleton while loading', () => {
    renderList({ loading: true });
    const skeleton = screen.getByTestId('station-list-skeleton');
    expect(skeleton).toHaveAttribute('aria-hidden', 'true');
    expect(
      screen.queryByRole('button', {
        name: /ver .* en el mapa/i,
        hidden: true,
      }),
    ).not.toBeInTheDocument();
  });

  it('does not render the skeleton when loading is false', () => {
    renderList({ loading: false });
    expect(
      screen.queryByTestId('station-list-skeleton'),
    ).not.toBeInTheDocument();
  });
});

describe('StationList desktop default favorites view', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query.includes('min-width: 1024px'),
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  it('shows only favorites sorted by price when there is no search', () => {
    renderList({ searchTerm: '', favorites: ['003', '001'] });
    const items = screen.getAllByRole('button', {
      name: /ver .* en el mapa/i,
      hidden: true,
    });
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Station A');
    expect(items[1]).toHaveTextContent('Station C');
  });

  it('does not render when there is no search and no favorites', () => {
    renderList({ searchTerm: '', favorites: [] });
    const items = screen.queryAllByRole('button', {
      name: /ver .* en el mapa/i,
      hidden: true,
    });
    expect(items).toHaveLength(0);
  });

  it('shows the full list with favorites first when searching', () => {
    renderList({ searchTerm: 'test', favorites: ['003'] });
    const items = screen.getAllByRole('button', {
      name: /ver .* en el mapa/i,
      hidden: true,
    });
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent('Station C');
  });
});

describe('StationList long result limit', () => {
  const manyStations: Station[] = Array.from({ length: 65 }, (_, index) => ({
    ...mockStations[0],
    IDEESS: `S${String(index).padStart(3, '0')}`,
    Rótulo: `Station ${index}`,
    'Precio Gasolina 95 E5': `1,${String(index).padStart(2, '0')}`,
  }));

  it('renders 50 results initially and expands with Ver más', () => {
    renderList({ stations: manyStations, searchTerm: 'station' });
    expect(
      screen.getAllByRole('button', {
        name: /ver station \d+ en el mapa/i,
        hidden: true,
      }),
    ).toHaveLength(50);

    const moreButton = screen.getByRole('button', {
      name: 'Ver más gasolineras (15 restantes)',
      hidden: true,
    });
    fireEvent.click(moreButton);

    expect(
      screen.getAllByRole('button', {
        name: /ver station \d+ en el mapa/i,
        hidden: true,
      }),
    ).toHaveLength(65);
    expect(
      screen.queryByRole('button', {
        name: /ver más gasolineras/i,
        hidden: true,
      }),
    ).not.toBeInTheDocument();
  });

  it('resets the visible limit when the search changes', () => {
    const { rerender } = renderList({
      stations: manyStations,
      searchTerm: 'station',
    });
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Ver más gasolineras (15 restantes)',
        hidden: true,
      }),
    );
    expect(
      screen.getAllByRole('button', {
        name: /ver station \d+ en el mapa/i,
        hidden: true,
      }),
    ).toHaveLength(65);

    const newStations = manyStations
      .slice(0, 60)
      .map((station) => ({
        ...station,
        Rótulo: `${station.Rótulo} nuevo`,
      }));
    const baseViews = buildStationBases(newStations);
    const views = getFuelViews(baseViews, 'Precio Gasolina 95 E5');
    rerender(
      <StationList
        {...defaultProps}
        stations={views}
        searchTerm="station nuevo"
        favoriteIds={new Set()}
        openById={buildOpenStatusMap(views, FIXED_NOW)}
      />,
    );

    expect(
      screen.getAllByRole('button', {
        name: /ver station \d+ nuevo en el mapa/i,
        hidden: true,
      }),
    ).toHaveLength(50);
    expect(
      screen.getByRole('button', {
        name: 'Ver más gasolineras (10 restantes)',
        hidden: true,
      }),
    ).toBeInTheDocument();
  });
});

describe('StationList active station and cheapest badge', () => {
  it('marks only the active station ticket with aria-current and accessible label', () => {
    renderList({ focusedStationId: '002' });

    const active = screen.getByRole('button', {
      name: /ver station b en el mapa, estación activa/i,
      hidden: true,
    });
    expect(active).toHaveAttribute('aria-current', 'true');
    expect(active).toHaveTextContent('Station B');
    const activeButtons = screen
      .getAllByRole('button', { hidden: true })
      .filter((button) => button.getAttribute('aria-current') === 'true');
    expect(activeButtons).toHaveLength(1);
    const activeTicket = active.parentElement;
    expect(activeTicket?.className).toContain('border-accent/70');
    expect(activeTicket?.querySelector('[aria-hidden="true"]')).toBeTruthy();
  });

  it('does not mark any ticket when the active station is not visible', () => {
    renderList({ focusedStationId: 'missing' });

    expect(
      screen
        .getAllByRole('button', { hidden: true })
        .filter((button) => button.hasAttribute('aria-current')),
    ).toHaveLength(0);
  });

  it('shows the textual cheapest badge only on the cheapest ticket', () => {
    renderList({ cheapestStationId: '002' });

    const stationA = screen.getByRole('button', {
      name: /ver station a en el mapa/i,
      hidden: true,
    });
    const stationB = screen.getByRole('button', {
      name: /ver station b en el mapa/i,
      hidden: true,
    });
    const stationC = screen.getByRole('button', {
      name: /ver station c en el mapa/i,
      hidden: true,
    });
    expect(screen.getAllByText('Más barata')).toHaveLength(1);
    expect(within(stationA).queryByText('Más barata')).not.toBeInTheDocument();
    expect(within(stationB).getByText('Más barata')).toBeInTheDocument();
    expect(
      within(stationB).getByText('Más barata').querySelector('svg'),
    ).toBeTruthy();
    expect(within(stationC).queryByText('Más barata')).not.toBeInTheDocument();
  });

  it('combines active, cheapest and closed states without overlap', () => {
    const closedAndCheapest = mockStations.map((station) =>
      station.IDEESS === '002'
        ? { ...station, Horario: 'L-V: 02:00-04:00' }
        : station,
    );
    renderList({
      stations: closedAndCheapest,
      focusedStationId: '002',
      cheapestStationId: '002',
    });

    const active = screen.getByRole('button', {
      name: /ver station b en el mapa, estación activa/i,
      hidden: true,
    });
    expect(active).toHaveAttribute('aria-current', 'true');
    expect(within(active).getByText('Más barata')).toBeInTheDocument();
    expect(within(active).getByText('Cerrada')).toBeInTheDocument();
  });

  it('does not mark a focused favourite when favorites-only view hides it', () => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query.includes('min-width: 1024px'),
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
    renderList({
      searchTerm: '',
      favorites: ['001'],
      focusedStationId: '002',
    });

    const items = screen.getAllByRole('button', {
      name: /ver .* en el mapa/i,
      hidden: true,
    });
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent('Station A');
    expect(within(items[0]).queryByText('Station B')).not.toBeInTheDocument();
    expect(items[0]).not.toHaveAttribute('aria-current');
  });
});

describe('StationList configurable sorting', () => {
  const stationsWithDistances: Station[] = [
    { ...mockStations[0], distance: 2.4 },
    { ...mockStations[1], distance: 0.8 },
    { ...mockStations[2], distance: 1.2 },
  ];

  it('sorts by distance when location is active and keeps favorites first', () => {
    renderList({
      stations: stationsWithDistances,
      favorites: ['003'],
      sort: 'distancia',
      hasLocation: true,
    });

    const items = screen.getAllByRole('button', {
      name: /ver .* en el mapa/i,
      hidden: true,
    });
    expect(items[0]).toHaveTextContent('Station C');
    expect(items[1]).toHaveTextContent('Station B');
    expect(items[2]).toHaveTextContent('Station A');
    expect(screen.getByText('Ordenadas por Distancia')).toBeInTheDocument();
  });

  it('falls back to price when distance sort has no active location', () => {
    renderList({
      stations: stationsWithDistances,
      sort: 'distancia',
      hasLocation: false,
    });

    const items = screen.getAllByRole('button', {
      name: /ver .* en el mapa/i,
      hidden: true,
    });
    expect(items[0]).toHaveTextContent('Station B');
    expect(items[1]).toHaveTextContent('Station A');
    expect(items[2]).toHaveTextContent('Station C');
    expect(
      screen.getByText('Ordenadas por Gasolina 95 E5'),
    ).toBeInTheDocument();
  });

  it('sorts by open, unknown and closed stations with price within each group', () => {
    const stationsWithStatuses: Station[] = [
      {
        ...mockStations[0],
        Rótulo: 'Closed station',
        Horario: 'L-V: 02:00-04:00',
        'Precio Gasolina 95 E5': '1,40',
      },
      {
        ...mockStations[1],
        Rótulo: 'Unknown station',
        Horario: '',
        'Precio Gasolina 95 E5': '1,35',
      },
      {
        ...mockStations[2],
        Rótulo: 'Open station',
        Horario: 'L-D: 06:00-22:00',
        'Precio Gasolina 95 E5': '1,50',
      },
    ];

    renderList({ stations: stationsWithStatuses, sort: 'apertura' });

    const items = screen.getAllByRole('button', {
      name: /ver .* en el mapa/i,
      hidden: true,
    });
    expect(items[0]).toHaveTextContent('Open station');
    expect(items[1]).toHaveTextContent('Unknown station');
    expect(items[2]).toHaveTextContent('Closed station');
    expect(
      screen.getByText('Ordenadas por Abiertas primero'),
    ).toBeInTheDocument();
  });

  it('sorts before applying the initial 50 result limit', () => {
    const manyStations: Station[] = Array.from({ length: 55 }, (_, index) => ({
      ...mockStations[0],
      IDEESS: `S${String(index).padStart(3, '0')}`,
      Rótulo: `Station ${index}`,
      'Precio Gasolina 95 E5': `1,${String(99 - index).padStart(2, '0')}`,
      distance: index + 0.1,
    }));

    renderList({
      stations: manyStations,
      sort: 'distancia',
      hasLocation: true,
    });

    const items = screen.getAllByRole('button', {
      name: /ver station \d+ en el mapa/i,
      hidden: true,
    });
    expect(items).toHaveLength(50);
    expect(items[0]).toHaveTextContent('Station 0');
    expect(items[49]).toHaveTextContent('Station 49');
    expect(
      screen.getByRole('button', {
        name: 'Ver más gasolineras (5 restantes)',
        hidden: true,
      }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Ver más gasolineras (5 restantes)',
        hidden: true,
      }),
    );
    expect(
      screen.getAllByRole('button', {
        name: /ver station \d+ en el mapa/i,
        hidden: true,
      }),
    ).toHaveLength(55);
  });
});
