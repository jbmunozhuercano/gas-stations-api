import { describe, expect, it } from 'vitest';
import { getClusterIcon, getMarkerIcon } from '..';

describe('map icons', () => {
  it('returns cached focused and non-focused marker icons per color', () => {
    const regular = getMarkerIcon('green');
    const focused = getMarkerIcon('green', true);

    expect(regular.options.className).toBeUndefined();
    expect(focused.options.className).toBe('station-marker-focused');
    expect(getMarkerIcon('green')).toBe(regular);
    expect(getMarkerIcon('green', true)).toBe(focused);
    expect(focused).not.toBe(regular);
  });

  it('builds square cached cluster icons with compact labels', () => {
    const hundred = getClusterIcon(100);
    const more = getClusterIcon(150);
    const fifty = getClusterIcon(50);

    expect(hundred.options.iconSize).toEqual([40, 40]);
    expect(hundred.options.iconAnchor).toEqual([20, 20]);
    expect(hundred.options.html).toContain('99+');
    expect(more).toBe(hundred);
    expect(fifty.options.iconSize).toEqual([34, 34]);
    expect(fifty.options.iconAnchor).toEqual([17, 17]);
  });
});
