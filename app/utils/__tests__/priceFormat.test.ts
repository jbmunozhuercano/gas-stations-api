import { describe, expect, it } from 'vitest';
import { formatDelta, formatPrice } from '../priceFormat';

describe('formatPrice', () => {
  it('formats numbers with a comma decimal separator and two decimals', () => {
    expect(formatPrice(1.45)).toBe('1,45');
    expect(formatPrice(2)).toBe('2,00');
  });

  it('parses prices that already use a comma decimal separator', () => {
    expect(formatPrice('1,45')).toBe('1,45');
    expect(formatPrice('1.5')).toBe('1,50');
  });

  it('returns null for missing or non-finite values', () => {
    expect(formatPrice('')).toBeNull();
    expect(formatPrice('N/D')).toBeNull();
    expect(formatPrice(Number.NaN)).toBeNull();
    expect(formatPrice(Number.POSITIVE_INFINITY)).toBeNull();
  });
});

describe('formatDelta', () => {
  it('formats positive deltas with a plus sign and above tone', () => {
    expect(formatDelta(0.05)).toEqual({ text: '+0,05 €', tone: 'above' });
  });

  it('formats negative deltas with a minus sign and below tone', () => {
    expect(formatDelta(-0.1)).toEqual({ text: '−0,10 €', tone: 'below' });
  });

  it('rounds to two decimals', () => {
    expect(formatDelta(0.126)).toEqual({ text: '+0,13 €', tone: 'above' });
    expect(formatDelta(-0.126)).toEqual({ text: '−0,13 €', tone: 'below' });
  });

  it('returns null for zero, non-finite and values that round to zero', () => {
    expect(formatDelta(0)).toBeNull();
    expect(formatDelta(-0)).toBeNull();
    expect(formatDelta(0.001)).toBeNull();
    expect(formatDelta(Number.NaN)).toBeNull();
    expect(formatDelta(Number.NEGATIVE_INFINITY)).toBeNull();
  });
});
