import type { Station } from '../types/station';

export function normalizeSearchText(text: string | null | undefined): string {
  return (text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function includesNormalized(
  text: string | null | undefined,
  normalizedTerm: string,
): boolean {
  return normalizeSearchText(text).includes(normalizedTerm);
}

export function matchesStation(
  station: Station,
  normalizedTerm: string,
): boolean {
  if (!normalizedTerm) return true;

  return (
    includesNormalized(station.Municipio, normalizedTerm) ||
    includesNormalized(station.Rótulo, normalizedTerm) ||
    includesNormalized(station['C.P.'], normalizedTerm)
  );
}

/**
 * Filters stations by search term, prioritizing municipality matches over
 * postal code and station name matches. This avoids "ghost" results such as a
 * station named "... ALICANTE" located in a different municipality.
 */
export function filterStationsBySearch(
  stations: Station[],
  searchTerm: string,
): Station[] {
  const normalizedTerm = normalizeSearchText(searchTerm);
  if (!normalizedTerm) return stations;

  const municipalityMatches = stations.filter((station) =>
    includesNormalized(station.Municipio, normalizedTerm),
  );
  if (municipalityMatches.length > 0) return municipalityMatches;

  const postalCodeMatches = stations.filter((station) =>
    includesNormalized(station['C.P.'], normalizedTerm),
  );
  if (postalCodeMatches.length > 0) return postalCodeMatches;

  return stations.filter((station) =>
    includesNormalized(station.Rótulo, normalizedTerm),
  );
}
