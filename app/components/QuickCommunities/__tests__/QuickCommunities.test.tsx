import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QuickCommunities } from '..';
import { clearCommunitiesCache } from '../../../utils/communities';

function mockCommunities(
  communities: { IDCCAA: string; CCAA: string }[],
) {
  return vi.spyOn(global, 'fetch').mockResolvedValue({
    ok: true,
    status: 200,
    json: () => Promise.resolve(communities),
  } as Response);
}

describe('QuickCommunities', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearCommunitiesCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearCommunitiesCache();
  });

  it('resolves preferred aliases against the real catalog and selects one', async () => {
    mockCommunities([
      { IDCCAA: '01', CCAA: 'Andalucía' },
      { IDCCAA: '09', CCAA: 'Cataluña' },
      { IDCCAA: '10', CCAA: 'Comunitat Valenciana' },
      { IDCCAA: '13', CCAA: 'Comunidad de Madrid' },
      { IDCCAA: '99', CCAA: 'Otra comunidad' },
    ]);
    const onSelect = vi.fn();

    render(<QuickCommunities onSelect={onSelect} />);

    expect(
      await screen.findByRole('region', { name: 'Comunidades frecuentes' }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('button', { name: 'Andalucía' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Cataluña' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Comunitat Valenciana' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Comunidad de Madrid' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Otra comunidad' }),
    ).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: 'Comunidad de Madrid' }),
    );
    expect(onSelect).toHaveBeenCalledWith('13');
  });

  it('omits communities missing from the catalog', async () => {
    mockCommunities([
      { IDCCAA: '01', CCAA: 'Andalucía' },
      { IDCCAA: '13', CCAA: 'Comunidad de Madrid' },
    ]);

    render(<QuickCommunities onSelect={() => {}} />);

    await screen.findByRole('button', { name: 'Comunidad de Madrid' });
    expect(screen.getAllByRole('button')).toHaveLength(2);
    expect(
      screen.queryByRole('button', { name: 'Cataluña' }),
    ).not.toBeInTheDocument();
  });

  it('renders nothing when the catalog request fails', async () => {
    const fetchMock = vi
      .spyOn(global, 'fetch')
      .mockRejectedValue(new Error('network error'));

    render(<QuickCommunities onSelect={() => {}} />);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });
    await waitFor(() => {
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
      expect(
        screen.queryByRole('region', { name: 'Comunidades frecuentes' }),
      ).not.toBeInTheDocument();
    });
  });

});
