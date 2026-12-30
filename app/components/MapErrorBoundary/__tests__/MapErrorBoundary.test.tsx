import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MapErrorBoundary } from '../index';

let shouldThrow = true;

function MaybeThrower(): React.JSX.Element {
  if (shouldThrow) {
    throw new Error('map chunk failed');
  }
  return <p>Mapa recuperado</p>;
}

describe('MapErrorBoundary', () => {
  beforeEach(() => {
    shouldThrow = true;
  });

  it('renders children when there is no error', () => {
    render(
      <MapErrorBoundary>
        <p>Mapa listo</p>
      </MapErrorBoundary>,
    );

    expect(screen.getByText('Mapa listo')).toBeInTheDocument();
  });

  it('shows a fallback and retries without losing the list', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onRetry = vi.fn(() => {
      shouldThrow = false;
    });
    const user = userEvent.setup();

    render(
      <MapErrorBoundary onRetry={onRetry}>
        <MaybeThrower />
      </MapErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'No se pudo cargar el mapa',
    );

    await user.click(
      screen.getByRole('button', { name: 'Reintentar mapa' }),
    );

    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Mapa recuperado')).toBeInTheDocument();
    consoleError.mockRestore();
  });
});
