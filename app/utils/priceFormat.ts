export type PriceDeltaTone = 'below' | 'above';

export interface PriceDelta {
  text: string;
  tone: PriceDeltaTone;
}

export function formatPrice(value: number | string): string | null {
  const numeric =
    typeof value === 'string'
      ? value.trim()
        ? Number(value.trim().replace(',', '.'))
        : NaN
      : value;

  if (!Number.isFinite(numeric)) return null;
  return (numeric === 0 ? 0 : numeric).toFixed(2).replace('.', ',');
}

export function formatDelta(delta: number): PriceDelta | null {
  if (!Number.isFinite(delta)) return null;

  const rounded = Math.round(delta * 100) / 100;
  if (!Number.isFinite(rounded) || rounded === 0) return null;

  const amount = formatPrice(Math.abs(rounded));
  if (!amount) return null;

  return {
    text: `${rounded < 0 ? '−' : '+'}${amount} €`,
    tone: rounded < 0 ? 'below' : 'above',
  };
}

export interface TankDifference {
  text: string;
  tone: PriceDeltaTone;
}

export function formatTankDifference(
  delta: number,
  liters: number = 50,
): TankDifference | null {
  if (!Number.isFinite(delta) || !Number.isFinite(liters) || liters <= 0) {
    return null;
  }

  const roundedDelta = Math.round(delta * 100) / 100;
  if (!Number.isFinite(roundedDelta) || roundedDelta === 0) return null;

  const amount = formatPrice(Math.abs(delta) * liters);
  if (!amount) return null;

  const litersLabel = String(liters).replace('.', ',');
  return {
    text: `≈ ${amount} € ${roundedDelta < 0 ? 'menos' : 'más'} en ${litersLabel} L`,
    tone: roundedDelta < 0 ? 'below' : 'above',
  };
}
