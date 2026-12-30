import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Select } from '..';
import { clearCommunitiesCache } from '../../../utils/communities';

const mockCommunities = [
  { IDCCAA: '01', CCAA: 'Andalucía' },
  { IDCCAA: '02', CCAA: 'Aragón' },
  { IDCCAA: '03', CCAA: 'Asturias' },
];

describe('Select', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearCommunitiesCache();
    vi.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockCommunities),
    } as Response);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearCommunitiesCache();
  });

  it('shows loading state and then the default option', async () => {
    render(<Select regionCode="" setRegionCode={() => {}} />);

    expect(screen.getByRole('combobox')).toBeDisabled();
    expect(screen.getByText('Cargando…')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Comunidad')).toBeInTheDocument();
    });
    expect(screen.getByRole('combobox')).toBeEnabled();
  });

  it('fetches and renders communities on mount', async () => {
    render(<Select regionCode="" setRegionCode={() => {}} />);

    await waitFor(() => {
      expect(screen.getByText('Andalucía')).toBeInTheDocument();
      expect(screen.getByText('Aragón')).toBeInTheDocument();
      expect(screen.getByText('Asturias')).toBeInTheDocument();
    });
  });

  it('calls setRegionCode when option is selected', async () => {
    const setRegionCode = vi.fn();

    render(<Select regionCode="" setRegionCode={setRegionCode} />);

    await waitFor(() => {
      expect(screen.getByText('Andalucía')).toBeInTheDocument();
    });

    const select = screen.getByRole('combobox');
    await userEvent.selectOptions(select, '01');

    expect(setRegionCode).toHaveBeenCalledWith('01');
  });

  it('has correct aria-label', () => {
    render(<Select regionCode="" setRegionCode={() => {}} />);
    expect(
      screen.getByLabelText('Selecciona una comunidad autónoma')
    ).toBeInTheDocument();
  });

  it('displays selected value', async () => {
    render(<Select regionCode="01" setRegionCode={() => {}} />);

    await waitFor(() => {
      expect(screen.getByText('Andalucía')).toBeInTheDocument();
    });

    const select = screen.getByRole('combobox');
    expect(select).toHaveValue('01');
  });

  it('shows an error state and retries loading communities', async () => {
    const fetchMock = vi
      .spyOn(global, 'fetch')
      .mockRejectedValueOnce(new Error('network error'))
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockCommunities),
      } as Response);

    render(<Select regionCode="" setRegionCode={() => {}} />);

    const retryButton = await screen.findByRole('button', {
      name: 'Reintentar carga de comunidades',
    });
    expect(screen.getByText('Error al cargar')).toBeInTheDocument();

    await userEvent.click(retryButton);

    await waitFor(() => {
      expect(screen.getByText('Andalucía')).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('calls onSelectionIntent on focus, pointer down and open keys when enabled', async () => {
    const onSelectionIntent = vi.fn();
    render(
      <Select
        regionCode=""
        setRegionCode={() => {}}
        onSelectionIntent={onSelectionIntent}
      />,
    );
    const select = screen.getByRole('combobox');
    fireEvent.focus(select);
    fireEvent.pointerDown(select);
    expect(onSelectionIntent).not.toHaveBeenCalled();

    await waitFor(() => expect(select).toBeEnabled());
    fireEvent.focus(select);
    fireEvent.pointerDown(select);
    fireEvent.keyDown(select, { key: 'ArrowDown' });
    fireEvent.keyDown(select, { key: 'Enter' });
    fireEvent.keyDown(select, { key: 'a' });

    expect(onSelectionIntent).toHaveBeenCalledTimes(4);
  });
});
