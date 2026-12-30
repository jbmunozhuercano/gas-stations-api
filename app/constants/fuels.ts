import type { Station } from '../types/station';

export const FUEL_OPTIONS = [
  {
    key: 'Precio Gasolina 95 E5',
    label: 'Gasolina 95 E5',
    slug: 'gasolina95',
  },
  {
    key: 'Precio Gasolina 98 E5',
    label: 'Gasolina 98 E5',
    slug: 'gasolina98',
  },
  {
    key: 'Precio Gasoleo A',
    label: 'Gasóleo A',
    slug: 'gasoleo-a',
  },
  {
    key: 'Precio Gasoleo Premium',
    label: 'Gasóleo Premium',
    slug: 'gasoleo-premium',
  },
] as const satisfies readonly {
  key: keyof Station;
  label: string;
  slug: string;
}[];

export type FuelOption = (typeof FUEL_OPTIONS)[number];
export type FuelKey = FuelOption['key'];
export type FuelSlug = FuelOption['slug'];

export const DEFAULT_FUEL_KEY: FuelKey = 'Precio Gasolina 95 E5';
export const DEFAULT_FUEL_SLUG: FuelSlug = 'gasolina95';

export function isFuelKey(value: string): value is FuelKey {
  return FUEL_OPTIONS.some((fuel) => fuel.key === value);
}

export function isFuelSlug(value: string): value is FuelSlug {
  return FUEL_OPTIONS.some((fuel) => fuel.slug === value);
}

export function getFuelByKey(key: string): FuelOption | undefined {
  return FUEL_OPTIONS.find((fuel) => fuel.key === key);
}

export function getFuelBySlug(slug: string): FuelOption | undefined {
  return FUEL_OPTIONS.find((fuel) => fuel.slug === slug);
}
