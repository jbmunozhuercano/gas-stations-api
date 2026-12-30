export function parsePrice(value: unknown): number {
  const raw = String(value ?? '').trim().replace(',', '.');
  if (!raw) return NaN;
  return parseFloat(raw);
}
