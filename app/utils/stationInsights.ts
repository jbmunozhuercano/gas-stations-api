import type { StationView } from './stationView';

export function getCheapestStationId(views: StationView[]): string | null {
  let cheapest: StationView | null = null;
  let validCount = 0;

  for (const view of views) {
    if (!Number.isFinite(view.priceValue) || view.priceValue <= 0) continue;
    validCount += 1;
    if (!cheapest) {
      cheapest = view;
      continue;
    }
    if (
      view.priceValue < cheapest.priceValue ||
      (view.priceValue === cheapest.priceValue &&
        view.station.IDEESS < cheapest.station.IDEESS)
    ) {
      cheapest = view;
    }
  }

  return validCount >= 2 && cheapest ? cheapest.station.IDEESS : null;
}
