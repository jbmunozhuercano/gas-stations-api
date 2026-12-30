import { describe, it, expect } from 'vitest';
import {
  DEFAULT_FUEL_KEY,
  DEFAULT_FUEL_SLUG,
  FUEL_OPTIONS,
  getFuelByKey,
  getFuelBySlug,
  isFuelKey,
  isFuelSlug,
} from '../fuels';

describe('fuels catalog', () => {
  it('contains the four supported fuels with unique keys and slugs', () => {
    expect(FUEL_OPTIONS).toHaveLength(4);
    expect(FUEL_OPTIONS.map((fuel) => fuel.slug)).toEqual([
      'gasolina95',
      'gasolina98',
      'gasoleo-a',
      'gasoleo-premium',
    ]);
    expect(new Set(FUEL_OPTIONS.map((fuel) => fuel.key)).size).toBe(4);
    expect(new Set(FUEL_OPTIONS.map((fuel) => fuel.slug)).size).toBe(4);
  });

  it('exposes gasoline 95 as the default fuel', () => {
    expect(DEFAULT_FUEL_KEY).toBe('Precio Gasolina 95 E5');
    expect(DEFAULT_FUEL_SLUG).toBe('gasolina95');
  });

  it('finds fuels by key and slug', () => {
    expect(getFuelByKey('Precio Gasoleo A')?.slug).toBe('gasoleo-a');
    expect(getFuelBySlug('gasoleo-premium')?.key).toBe(
      'Precio Gasoleo Premium',
    );
    expect(getFuelByKey('unknown')).toBeUndefined();
    expect(getFuelBySlug('unknown')).toBeUndefined();
  });

  it('validates keys and slugs against the catalog', () => {
    expect(isFuelKey('Precio Gasolina 98 E5')).toBe(true);
    expect(isFuelKey('Precio Gasolina 95')).toBe(false);
    expect(isFuelSlug('gasolina98')).toBe(true);
    expect(isFuelSlug('gasolina-98')).toBe(false);
  });
});
