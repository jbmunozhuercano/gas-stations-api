import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FilterToggleButton } from '..';

describe('FilterToggleButton', () => {
  it('exposes expanded state, controls panel and active count', async () => {
    const onClick = vi.fn();
    render(
      <FilterToggleButton open={false} activeCount={2} onClick={onClick} />,
    );

    const button = screen.getByRole('button', {
      name: 'Mostrar filtros, 2 activos',
    });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveAttribute('aria-controls', 'filter-options-panel');
    expect(screen.getByText('2')).toHaveAttribute('aria-hidden', 'true');

    await userEvent.click(button);

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('uses singular wording for one active option and hides the badge when empty', () => {
    const { rerender } = render(
      <FilterToggleButton open activeCount={1} onClick={vi.fn()} />,
    );

    expect(
      screen.getByRole('button', { name: 'Ocultar filtros, 1 activo' }),
    ).toHaveAttribute('aria-expanded', 'true');

    rerender(<FilterToggleButton open activeCount={0} onClick={vi.fn()} />);

    expect(
      screen.getByRole('button', { name: 'Ocultar filtros' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });
});
