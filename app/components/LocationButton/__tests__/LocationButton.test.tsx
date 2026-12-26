import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LocationButton } from '..';

describe('LocationButton', () => {
  it('calls onClick when enabled', async () => {
    const onClick = vi.fn();
    render(<LocationButton onClick={onClick} loading={false} />);

    await userEvent.click(
      screen.getByRole('button', { name: 'Buscar gasolineras cerca de mí' }),
    );
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('shows a visible loading state and disables the button', () => {
    render(<LocationButton onClick={vi.fn()} loading={true} />);

    const button = screen.getByRole('button', {
      name: 'Obteniendo ubicación...',
    });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Obteniendo...')).toBeInTheDocument();
  });
});
