import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import GasStationsMap from '..';
import type { Station } from '../../../types/station';
import type { StationView } from '../../../utils/stationView';

interface MockMarker {
  title: string;
  handlers: {
    popupopen?: () => void;
    popupclose?: () => void;
  };
  openPopup: () => void;
  closePopup: () => void;
}

const leafletMock = vi.hoisted(() => {
  const listeners = new Map<string, Set<() => void>>();
  const bounds = {
    getSouth: () => -90,
    getWest: () => -180,
    getNorth: () => 90,
    getEast: () => 180,
  };
  return {
    markers: new Map<string, MockMarker>(),
    popupUpdates: 0,
    registrationDelay: 0,
    listeners,
    map: {
      flyTo: () => {},
      fitBounds: () => {},
      setView: () => {},
      getBounds: () => bounds,
      getZoom: () => 16,
      on: (event: string, handler: () => void) => {
        const handlers = listeners.get(event) ?? new Set();
        handlers.add(handler);
        listeners.set(event, handlers);
      },
      off: (event: string, handler: () => void) => {
        listeners.get(event)?.delete(handler);
      },
    },
    emit: (event: string) => {
      for (const handler of listeners.get(event) ?? []) {
        handler();
      }
    },
  };
});

vi.mock('react-leaflet', () => {
  const MapContainer = ({ children }: { children?: ReactNode }) => (
    <div data-testid="map">{children}</div>
  );
  const TileLayer = () => null;
  const useMap = () => leafletMock.map;
  const useMapEvents = () => null;

  const Marker = forwardRef<
    MockMarker,
    {
      children?: ReactNode;
      eventHandlers?: MockMarker['handlers'];
      title?: string;
    }
  >(function MockMarker({ children, eventHandlers, title = '' }, ref) {
    const markerRef = useRef<MockMarker | null>(null);
    if (!markerRef.current) {
      const marker: MockMarker = {
        title,
        handlers: {},
        openPopup: () => marker.handlers.popupopen?.(),
        closePopup: () => marker.handlers.popupclose?.(),
      };
      markerRef.current = marker;
    }

    markerRef.current.title = title;
    markerRef.current.handlers = eventHandlers ?? {};
    const [ready, setReady] = useState(leafletMock.registrationDelay === 0);

    useEffect(() => {
      if (ready) return;
      const timeoutId = setTimeout(
        () => setReady(true),
        leafletMock.registrationDelay,
      );
      return () => clearTimeout(timeoutId);
    }, [ready]);

    useImperativeHandle(
      ref,
      () => (ready ? (markerRef.current as MockMarker) : null),
      [ready],
    );

    useEffect(() => {
      if (!ready) return;
      const marker = markerRef.current as MockMarker;
      const registeredTitle = marker.title;
      leafletMock.markers.set(registeredTitle, marker);
      return () => {
        if (leafletMock.markers.get(registeredTitle) === marker) {
          leafletMock.markers.delete(registeredTitle);
        }
      };
    }, [ready, title]);

    return (
      <div data-testid="marker" data-title={title}>
        {children}
      </div>
    );
  });

  const Popup = forwardRef<
    { update: () => void },
    {
      children?: ReactNode;
      autoPanPaddingTopLeft?: [number, number];
    }
  >(function MockPopup({ children, autoPanPaddingTopLeft }, ref) {
    const popupRef = useRef<{ update: () => void } | null>(null);
    if (!popupRef.current) {
      popupRef.current = {
        update: () => {
          leafletMock.popupUpdates += 1;
        },
      };
    }
    useImperativeHandle(ref, () => popupRef.current as { update: () => void }, []);
    return (
      <div
        data-testid="popup"
        data-auto-pan={JSON.stringify(autoPanPaddingTopLeft ?? null)}
      >
        {children}
      </div>
    );
  });

  return {
    MapContainer,
    TileLayer,
    Marker,
    Popup,
    useMap,
    useMapEvents,
  };
});

function makeStation(
  id: string,
  name: string,
  lat: number,
  lon: number,
): Station {
  return {
    IDEESS: id,
    Rótulo: name,
    Municipio: 'Madrid',
    'C.P.': '28001',
    Horario: 'L-D: 06:00-22:00',
    Latitud: String(lat).replace('.', ','),
    'Longitud (WGS84)': String(lon).replace('.', ','),
    'Precio Gasolina 95 E5': '1,45',
    'Precio Gasolina 98 E5': '1,65',
    'Precio Gasoleo A': '1,35',
    'Precio Gasoleo Premium': '1,55',
  };
}

function makeView(station: Station, lat: number, lon: number): StationView {
  return {
    station,
    lat,
    lon,
    latLng: [lat, lon],
    priceValue: 1.45,
    priceText: '1,45',
  };
}

const stationA = makeStation('001', 'Estación A', 40.4168, -3.7038);
const stationB = makeStation('002', 'Estación B', 40.42, -3.71);
const stationC = makeStation('003', 'Estación C', 40.43, -3.72);
const stations = [
  makeView(stationA, 40.4168, -3.7038),
  makeView(stationB, 40.42, -3.71),
  makeView(stationC, 40.43, -3.72),
];

function renderMap(overrides: Partial<Parameters<typeof GasStationsMap>[0]> = {}) {
  const onToggleFavorite = vi.fn();
  const onShareStation = vi.fn().mockResolvedValue('copied');
  const view = render(
    <GasStationsMap
      stations={stations}
      centerLat={40.42}
      centerLon={-3.71}
      showDistance={false}
      fallbackZoom={12}
      viewKey="test"
      averagePrice={1.5}
      selectedFuelKey="Precio Gasolina 95 E5"
      focusedStation={null}
      focusNonce={0}
      onToggleFavorite={onToggleFavorite}
      onShareStation={onShareStation}
      {...overrides}
    />,
  );
  return { ...view, onToggleFavorite, onShareStation };
}

function getMarker(name: string): MockMarker {
  const marker = leafletMock.markers.get(`${name} - Madrid`);
  if (!marker) throw new Error(`Marker not registered: ${name}`);
  return marker;
}

describe('GasStationsMap popup lifecycle', () => {
  beforeEach(() => {
    leafletMock.markers.clear();
    leafletMock.listeners.clear();
    leafletMock.popupUpdates = 0;
    leafletMock.registrationDelay = 0;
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
  });

  it('does not mount StationCard content until a popup opens', async () => {
    renderMap();
    await waitFor(() => expect(leafletMock.markers.size).toBe(3));

    expect(
      screen.queryAllByRole('heading', { level: 4 }),
    ).toHaveLength(0);
    expect(
      screen.queryAllByRole('button', { name: /Compartir estación/ }),
    ).toHaveLength(0);
    expect(screen.queryAllByRole('link')).toHaveLength(0);
    expect(
      screen
        .getAllByTestId('popup')
        .every(
          (popup) => popup.getAttribute('data-auto-pan') === '[16,16]',
        ),
    ).toBe(true);
  });

  it('mounts only the open popup card, updates geometry, and unmounts on close', async () => {
    renderMap();
    await waitFor(() => expect(leafletMock.markers.size).toBe(3));

    const updatesBeforeOpen = leafletMock.popupUpdates;

    act(() => {
      getMarker('Estación A').openPopup();
    });

    expect(screen.getAllByRole('heading', { level: 4 })).toHaveLength(1);
    expect(
      screen.getByRole('heading', { level: 4, name: 'Estación A' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Compartir estación Estación A' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Marcar como favorita' }),
    ).toBeInTheDocument();
    expect(leafletMock.popupUpdates).toBe(updatesBeforeOpen + 1);

    act(() => {
      getMarker('Estación A').closePopup();
    });

    expect(
      screen.queryAllByRole('heading', { level: 4 }),
    ).toHaveLength(0);
    expect(screen.queryAllByRole('button')).toHaveLength(0);

    act(() => {
      getMarker('Estación B').openPopup();
    });

    expect(screen.getAllByRole('heading', { level: 4 })).toHaveLength(1);
    expect(
      screen.getByRole('heading', { level: 4, name: 'Estación B' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { level: 4, name: 'Estación A' }),
    ).not.toBeInTheDocument();
  });

  it('remounts closed popup content with the latest props when reopened', async () => {
    const { rerender, onToggleFavorite, onShareStation } = renderMap();
    await waitFor(() => expect(leafletMock.markers.size).toBe(3));

    act(() => {
      getMarker('Estación A').openPopup();
    });
    expect(
      screen.getByRole('button', { name: 'Marcar como favorita' }),
    ).toBeInTheDocument();

    act(() => {
      getMarker('Estación A').closePopup();
    });
    expect(
      screen.queryAllByRole('heading', { level: 4 }),
    ).toHaveLength(0);

    rerender(
      <GasStationsMap
        stations={stations}
        centerLat={40.42}
        centerLon={-3.71}
        showDistance={false}
        fallbackZoom={12}
        viewKey="test"
        averagePrice={1.5}
        selectedFuelKey="Precio Gasolina 95 E5"
        focusedStation={null}
        focusNonce={0}
        onToggleFavorite={onToggleFavorite}
        onShareStation={onShareStation}
        favoriteIds={new Set(['001'])}
      />,
    );

    act(() => {
      getMarker('Estación A').openPopup();
    });

    expect(
      screen.getByRole('button', { name: 'Quitar de favoritas' }),
    ).toBeInTheDocument();
  });

  it('opens the focused station popup programmatically and mounts its card', async () => {
    renderMap({ focusedStation: stationA, focusNonce: 1 });
    await waitFor(() => expect(leafletMock.markers.has('Estación A - Madrid')).toBe(true));

    expect(
      screen.queryAllByRole('heading', { level: 4 }),
    ).toHaveLength(0);

    act(() => {
      leafletMock.emit('moveend');
    });

    expect(screen.getAllByRole('heading', { level: 4 })).toHaveLength(1);
    expect(
      screen.getByRole('heading', { level: 4, name: 'Estación A' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Compartir estación Estación A' }),
    ).toBeInTheDocument();
  });

  it('retries opening the focused popup when the marker registers later', async () => {
    leafletMock.registrationDelay = 750;
    renderMap({ focusedStation: stationA, focusNonce: 1 });

    expect(
      screen.queryAllByRole('heading', { level: 4 }),
    ).toHaveLength(0);

    await waitFor(
      () =>
        expect(
          screen.getByRole('heading', { level: 4, name: 'Estación A' }),
        ).toBeInTheDocument(),
      { timeout: 2500 },
    );
  });
});
