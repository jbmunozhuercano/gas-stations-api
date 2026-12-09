export const MINISTRY_BASE_URL =
  'https://energia.serviciosmin.gob.es/ServiciosRestCarburantes/PreciosCarburantes';

export const COMMUNITIES_URL = `${MINISTRY_BASE_URL}/Listados/ComunidadesAutonomas/`;

export function stationsByRegionUrl(regionCode: string): string {
  return `${MINISTRY_BASE_URL}/EstacionesTerrestres/FiltroCCAA/${regionCode}`;
}
