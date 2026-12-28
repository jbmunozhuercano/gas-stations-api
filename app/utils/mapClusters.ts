import type { StationView } from './stationView';

export interface StationCluster {
  id: string;
  lat: number;
  lon: number;
  stations: StationView[];
}

const CLUSTER_CELL_SIZE = 56;
const MIN_CLUSTER_ZOOM = 15;
const TILE_SIZE = 256;

export function getClusterLabel(count: number): string {
  return count > 99 ? '99+' : String(count);
}

export function getClusterDiameter(label: string): number {
  if (label.length >= 4) return 46;
  if (label.length === 3) return 40;
  return 34;
}

function projectToPixels(
  lat: number,
  lon: number,
  zoom: number,
): { x: number; y: number } {
  const scale = TILE_SIZE * 2 ** zoom;
  const latRad = (lat * Math.PI) / 180;
  const x = ((lon + 180) / 360) * scale;
  const y =
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) *
    scale;
  return { x, y };
}

function toSingleCluster(view: StationView): StationCluster {
  return {
    id: view.station.IDEESS,
    lat: view.lat,
    lon: view.lon,
    stations: [view],
  };
}

export function clusterStations(
  views: StationView[],
  zoom: number | null,
  cellSize: number = CLUSTER_CELL_SIZE,
): StationCluster[] {
  if (zoom === null || zoom >= MIN_CLUSTER_ZOOM || views.length <= 1) {
    return views.map(toSingleCluster);
  }

  const singles: StationCluster[] = [];
  const groups = new Map<string, StationView[]>();

  for (const view of views) {
    if (!Number.isFinite(view.lat) || !Number.isFinite(view.lon)) {
      singles.push(toSingleCluster(view));
      continue;
    }

    const { x, y } = projectToPixels(view.lat, view.lon, zoom);
    const cellX = Math.floor(x / cellSize);
    const cellY = Math.floor(y / cellSize);
    const key = `${zoom}:${cellX}:${cellY}`;
    const group = groups.get(key);
    if (group) {
      group.push(view);
    } else {
      groups.set(key, [view]);
    }
  }

  const clusters = Array.from(groups.entries(), ([key, group]) => {
    if (group.length === 1) return toSingleCluster(group[0]);

    let latSum = 0;
    let lonSum = 0;
    for (const view of group) {
      latSum += view.lat;
      lonSum += view.lon;
    }

    return {
      id: `cluster:${key}`,
      lat: latSum / group.length,
      lon: lonSum / group.length,
      stations: group,
    };
  });

  return [...singles, ...clusters];
}
