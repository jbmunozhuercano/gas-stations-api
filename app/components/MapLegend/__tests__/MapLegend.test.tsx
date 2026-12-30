import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MapLegend } from '..';

function mockDesktop(initialDesktop: boolean) {
  let matches = initialDesktop;
  const listeners: ((event: MediaQueryListEvent) => void)[] = [];

  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      get matches() {
        return query.includes('min-width: 1024px') ? matches : false;
      },
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(
        (event: string, listener: (event: MediaQueryListEvent) => void) => {
          if (event === 'change') listeners.push(listener);
        },
      ),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });

  return (next: boolean) => {
    matches = next;
    act(() => {
      for (const listener of listeners) {
        listener({ matches: next } as MediaQueryListEvent);
      }
    });
  };
}

describe('MapLegend', () => {
  it('starts closed on mobile and toggles the accessible panel', () => {
    mockDesktop(false);
    render(<MapLegend />);

    const toggle = screen.getByRole('button', { name: 'Leyenda del mapa' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-controls', 'map-legend-panel');
    expect(screen.queryByRole('list')).not.toBeInTheDocument();

    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('list')).toHaveAttribute(
      'id',
      'map-legend-panel',
    );
    expect(
      screen.getByText('Abierta · precio inferior a la media'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Abierta · precio igual a la media'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Abierta · precio superior a la media'),
    ).toBeInTheDocument();
    expect(screen.getByText('Cerrada')).toBeInTheDocument();
    expect(screen.getByText('Más barata')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(5);

    const closedItem = screen.getByText('Cerrada').closest('li');
    const closedGlyph = closedItem?.querySelector('[data-glyph="closed"]');
    expect(closedGlyph).toBeTruthy();
    expect(closedGlyph?.querySelector('svg')).toBeTruthy();

    const cheapestItem = screen.getByText('Más barata').closest('li');
    const cheapestGlyph = cheapestItem?.querySelector(
      '[data-glyph="cheapest"]',
    );
    expect(cheapestGlyph).toBeTruthy();
    expect(cheapestGlyph?.querySelector('svg')).toBeTruthy();
  });

  it('starts open on desktop and can be collapsed', () => {
    mockDesktop(true);
    render(<MapLegend />);

    const toggle = screen.getByRole('button', { name: 'Leyenda del mapa' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('list')).toBeInTheDocument();

    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('follows viewport media query changes', () => {
    const setDesktop = mockDesktop(false);
    render(<MapLegend />);

    const toggle = screen.getByRole('button', { name: 'Leyenda del mapa' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    setDesktop(true);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');

    setDesktop(false);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });
});
