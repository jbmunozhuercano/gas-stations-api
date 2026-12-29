import { describe, expect, it } from 'vitest';
import {
  formatDelta,
  formatPrice,
  formatTankDifference,
} from '../priceFormat';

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

describe('formatTankDifference', () => {
  it('formats savings below the average in euros with Spanish decimals', () => {
    expect(formatTankDifference(-0.05)).toEqual({
      text: '≈ 2,50 € menos en 50 L',
      tone: 'below',
    });
    expect(formatTankDifference(-0.1)).toEqual({
      text: '≈ 5,00 € menos en 50 L',
      tone: 'below',
    });
  });

  it('formats extra cost above the average', () => {
    expect(formatTankDifference(0.05)).toEqual({
      text: '≈ 2,50 € más en 50 L',
      tone: 'above',
    });
  });

  it('rounds the estimated amount to two decimals', () => {
    expect(formatTankDifference(0.126)).toEqual({
      text: '≈ 6,30 € más en 50 L',
      tone: 'above',
    });
  });

  it('supports a custom tank size', () => {
    expect(formatTankDifference(-0.05, 40)).toEqual({
      text: '≈ 2,00 € menos en 40 L',
      tone: 'below',
    });
  });

  it('returns null for zero, rounding to zero and non-finite values', () => {
    expect(formatTankDifference(0)).toBeNull();
    expect(formatTankDifference(-0)).toBeNull();
    expect(formatTankDifference(0.001)).toBeNull();
    expect(formatTankDifference(Number.NaN)).toBeNull();
    expect(formatTankDifference(Number.POSITIVE_INFINITY)).toBeNull();
  });
});
