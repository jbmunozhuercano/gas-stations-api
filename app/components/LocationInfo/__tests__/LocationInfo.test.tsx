import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { LocationInfo } from '..';

describe('LocationInfo', () => {
  it('uses singular for one station', () => {
    render(
      <LocationInfo
        count={1}
        useLocation={false}
        selectedFuelLabel="Gasóleo A"
        averagePrice={1.5}
      />,
    );

    expect(screen.getByText('1 gasolinera.')).toBeInTheDocument();
  });

  it('uses plural for multiple stations', () => {
    render(
      <LocationInfo
        count={3}
        useLocation={false}
        selectedFuelLabel="Gasóleo A"
        averagePrice={1.5}
      />,
    );

    expect(screen.getByText('3 gasolineras.')).toBeInTheDocument();
  });
});
