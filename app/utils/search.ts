import type { Station } from '../types/station';

export function normalizeSearchText(text: string | null | undefined): string {
  return (text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function matchesStation(
  station: Station,
  normalizedTerm: string,
): boolean {
  if (!normalizedTerm) return true;

  return (
    normalizeSearchText(station.Municipio).includes(normalizedTerm) ||
    normalizeSearchText(station.Rótulo).includes(normalizedTerm) ||
    normalizeSearchText(station['C.P.']).includes(normalizedTerm)
  );
}
