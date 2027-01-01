import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StationCard } from '..';
import type { Station } from '../../../types/station';

const mockStation: Station = {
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

describe('StationCard', () => {
  it('renders station name and prices', () => {
    render(<StationCard station={mockStation} />);
    expect(screen.getByText('Station A')).toBeDefined();
    expect(screen.getByText('Madrid')).toBeDefined();
    expect(screen.getByText('1,45€')).toBeDefined();
  });

  it('shows municipality and postal code together', () => {
    render(<StationCard station={mockStation} />);

    expect(screen.getByText('Madrid')).toBeInTheDocument();
    expect(screen.getByText('C.P.')).toBeInTheDocument();
    expect(screen.getByText(/28001/)).toBeInTheDocument();
  });

  it('does not render heart when onToggleFavorite is not provided', () => {
    render(<StationCard station={mockStation} />);
    const buttons = screen.queryAllByRole('button');
    expect(buttons).toHaveLength(0);
  });

  it('renders heart icon when onToggleFavorite is provided', () => {
    render(
      <StationCard
        station={mockStation}
        onToggleFavorite={vi.fn()}
      />,
    );
    const heart = screen.getByRole('button', { name: 'Marcar como favorita' });
    expect(heart).toBeDefined();
  });

  it('renders filled heart when isFavorite is true', () => {
    render(
      <StationCard
        station={mockStation}
        isFavorite
        onToggleFavorite={vi.fn()}
      />,
    );
    const heart = screen.getByRole('button', { name: 'Quitar de favoritas' });
    expect(heart).toBeDefined();
  });

  it('calls onToggleFavorite with correct IDEESS on heart click', () => {
    const onToggleFavorite = vi.fn();
    render(
      <StationCard
        station={mockStation}
        onToggleFavorite={onToggleFavorite}
      />,
    );
    const heart = screen.getByRole('button', { name: 'Marcar como favorita' });
    fireEvent.click(heart);
    expect(onToggleFavorite).toHaveBeenCalledWith('001');
  });

  it('shows closed status when station is closed', () => {
    const closedStation: Station = {
      ...mockStation,
      Horario: 'L-V: 02:00-04:00',
    };
    render(<StationCard station={closedStation} />);
    expect(screen.getByText('Cerrada')).toBeDefined();
  });

  it('shows the cheapest badge with a non-color star and text', () => {
    render(<StationCard station={mockStation} isCheapest />);
    const badge = screen.getByText('Más barata');
    expect(badge).toBeInTheDocument();
    expect(badge.querySelector('svg')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
  });

  it('omits the cheapest badge by default', () => {
    render(<StationCard station={mockStation} />);
    expect(screen.queryByText('Más barata')).not.toBeInTheDocument();
  });

  it('shows cheapest and closed badges together', () => {
    const closedStation: Station = {
      ...mockStation,
      Horario: 'L-V: 02:00-04:00',
    };
    render(<StationCard station={closedStation} isCheapest />);
    expect(screen.getByText('Más barata')).toBeInTheDocument();
    expect(screen.getByText('Cerrada')).toBeInTheDocument();
  });
});

describe('StationCard schedule and Google Maps link', () => {
  it('renders schedule lines and accented fuel labels', () => {
    const station: Station = {
      ...mockStation,
      Horario: 'L-V: 07:00-21:00; S: 09:00-14:00',
    };
    render(<StationCard station={station} />);

    expect(screen.getByText(/L-V: 07:00-21:00/)).toBeInTheDocument();
    expect(screen.getByText(/S: 09:00-14:00/)).toBeInTheDocument();
    expect(screen.getByText('Gasóleo A')).toBeInTheDocument();
    expect(screen.getByText('Gasóleo Prem.')).toBeInTheDocument();
  });

  it('shows the highlighted fuel as the main price and omits it from the detail grid', () => {
    render(
      <StationCard
        station={mockStation}
        highlightFuelKey="Precio Gasolina 95 E5"
        averagePrice={1.5}
      />,
    );

    expect(screen.getAllByText('Gasolina 95')).toHaveLength(1);
    expect(screen.getByText('1,45€')).toBeInTheDocument();
    expect(screen.getByText('−0,05 €')).toHaveClass('text-signal-green');
    expect(
      screen.getByTitle('Diferencia con la media (1,50 €)'),
    ).toBeInTheDocument();
  });

  it('shows N/D without a delta when the highlighted fuel has no price', () => {
    const stationWithoutHighlightedPrice: Station = {
      ...mockStation,
      'Precio Gasolina 95 E5': '',
    };
    render(
      <StationCard
        station={stationWithoutHighlightedPrice}
        highlightFuelKey="Precio Gasolina 95 E5"
        averagePrice={1.5}
      />,
    );

    expect(screen.getByText('N/D')).toBeInTheDocument();
    expect(screen.queryByText('−0,05 €')).not.toBeInTheDocument();
    expect(screen.queryByText('+0,05 €')).not.toBeInTheDocument();
  });

  it('omits the delta when the highlighted price matches the average', () => {
    render(
      <StationCard
        station={mockStation}
        highlightFuelKey="Precio Gasolina 95 E5"
        averagePrice={1.45}
      />,
    );

    expect(screen.queryByText('+0,00 €')).not.toBeInTheDocument();
    expect(screen.queryByText('−0,00 €')).not.toBeInTheDocument();
  });

  it('keeps the Google Maps link enabled when the station is closed', () => {
    const closedStation: Station = {
      ...mockStation,
      Horario: 'L-V: 02:00-04:00',
    };
    render(<StationCard station={closedStation} />);

    const link = screen.getByRole('link', {
      name: 'Abrir Station A en Google Maps',
    });
    expect(link).toHaveAttribute(
      'href',
      'https://www.google.es/maps/place/40.4168,-3.7038',
    );
    expect(link).not.toHaveAttribute('aria-disabled');
    expect(link).not.toHaveAttribute('tabindex', '-1');
  });
});

describe('StationCard tank savings', () => {
  it('shows estimated savings below the average for 50 litres', () => {
    render(
      <StationCard
        station={mockStation}
        highlightFuelKey="Precio Gasolina 95 E5"
        averagePrice={1.5}
      />,
    );

    const savings = screen.getByText('≈ 2,50 € menos en 50 L');
    expect(savings).toHaveClass('text-signal-green');
  });

  it('shows estimated extra cost above the average for 50 litres', () => {
    render(
      <StationCard
        station={mockStation}
        highlightFuelKey="Precio Gasolina 95 E5"
        averagePrice={1.4}
      />,
    );

    const savings = screen.getByText('≈ 2,50 € más en 50 L');
    expect(savings).toHaveClass('text-signal-red');
  });

  it('omits the savings line when there is no average or the delta is zero', () => {
    const { rerender } = render(
      <StationCard
        station={mockStation}
        highlightFuelKey="Precio Gasolina 95 E5"
      />,
    );
    expect(screen.queryByText(/en 50 L/)).not.toBeInTheDocument();

    rerender(
      <StationCard
        station={mockStation}
        highlightFuelKey="Precio Gasolina 95 E5"
        averagePrice={1.45}
      />,
    );
    expect(screen.queryByText(/en 50 L/)).not.toBeInTheDocument();
  });
});

describe('StationCard share action', () => {
  it('does not render a share button without onShare', () => {
    render(<StationCard station={mockStation} />);
    expect(
      screen.queryByRole('button', { name: /compartir/i }),
    ).not.toBeInTheDocument();
  });

  it('shares the station and announces when the link is copied', async () => {
    const onShare = vi.fn().mockResolvedValue('copied');
    const onParentClick = vi.fn();
    render(
      <div onClick={onParentClick}>
        <StationCard station={mockStation} onShare={onShare} />
      </div>,
    );

    const button = screen.getByRole('button', {
      name: 'Compartir estación Station A',
    });
    expect(button).toHaveClass('h-8');

    await userEvent.click(button);

    expect(onShare).toHaveBeenCalledWith(mockStation);
    expect(onParentClick).not.toHaveBeenCalled();
    expect(await screen.findByText('Enlace copiado')).toBeInTheDocument();
  });

  it('announces when the native share flow succeeds', async () => {
    const onShare = vi.fn().mockResolvedValue('shared');
    render(<StationCard station={mockStation} onShare={onShare} />);

    await userEvent.click(
      screen.getByRole('button', {
        name: 'Compartir estación Station A',
      }),
    );

    expect(await screen.findByText('Enlace compartido')).toBeInTheDocument();
  });

  it('stays silent when the user cancels sharing', async () => {
    const onShare = vi.fn().mockResolvedValue('cancelled');
    render(<StationCard station={mockStation} onShare={onShare} />);

    await userEvent.click(
      screen.getByRole('button', {
        name: 'Compartir estación Station A',
      }),
    );

    await waitFor(() => expect(onShare).toHaveBeenCalled());
    expect(screen.queryByText('Enlace copiado')).not.toBeInTheDocument();
    expect(screen.queryByText('Enlace compartido')).not.toBeInTheDocument();
    expect(
      screen.queryByText('No se pudo compartir el enlace'),
    ).not.toBeInTheDocument();
  });

  it('shows an accessible error when sharing and copying fail', async () => {
    const onShare = vi.fn().mockResolvedValue('error');
    render(<StationCard station={mockStation} onShare={onShare} />);

    await userEvent.click(
      screen.getByRole('button', {
        name: 'Compartir estación Station A',
      }),
    );

    expect(
      await screen.findByText('No se pudo compartir el enlace'),
    ).toBeInTheDocument();
  });
});
