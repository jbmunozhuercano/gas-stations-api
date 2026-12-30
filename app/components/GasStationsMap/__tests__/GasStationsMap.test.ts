import { describe, expect, it } from 'vitest';
import {
  getClusterIcon,
  getMarkerAccessibleLabel,
  getMarkerIcon,
} from '..';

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

  it('caches marker variants by color, focus, cheapest and closed state', () => {
    const plain = getMarkerIcon('green');
    const cheapest = getMarkerIcon('green', { cheapest: true });
    const focusedCheapest = getMarkerIcon('green', {
      focused: true,
      cheapest: true,
    });
    const closed = getMarkerIcon('grey', { closed: true });
    const cheapestClosed = getMarkerIcon('grey', {
      cheapest: true,
      closed: true,
    });

    expect(getMarkerIcon('green', { cheapest: true })).toBe(cheapest);
    expect(
      getMarkerIcon('green', { focused: true, cheapest: true }),
    ).toBe(focusedCheapest);
    expect(getMarkerIcon('grey', { closed: true })).toBe(closed);
    expect(
      getMarkerIcon('grey', { cheapest: true, closed: true }),
    ).toBe(cheapestClosed);

    expect(cheapest).not.toBe(plain);
    expect(focusedCheapest).not.toBe(cheapest);
    expect(focusedCheapest.options.className).toBe(
      'station-marker-focused',
    );
    for (const icon of [plain, focusedCheapest, closed, cheapestClosed]) {
      expect(icon.options.iconSize).toEqual([25, 41]);
      expect(icon.options.iconAnchor).toEqual([12, 41]);
      expect(icon.options.popupAnchor).toEqual([1, -34]);
      expect(icon.options.shadowUrl).toBe('/leaflet/marker-shadow.png');
    }

    const cheapestSvg = decodeURIComponent(cheapest.options.iconUrl ?? '');
    const closedSvg = decodeURIComponent(closed.options.iconUrl ?? '');
    const combinedSvg = decodeURIComponent(
      cheapestClosed.options.iconUrl ?? '',
    );
    expect(cheapestSvg).toContain('cx="20"');
    expect(cheapestSvg).not.toContain('M10.1 9.1');
    expect(closedSvg).toContain('M10.1 9.1 14.9 13.9');
    expect(closedSvg).not.toContain('cx="20"');
    expect(combinedSvg).toContain('cx="20"');
    expect(combinedSvg).toContain('M10.1 9.1 14.9 13.9');
  });

  it('builds accessible marker labels with known status and cheapest mark', () => {
    expect(getMarkerAccessibleLabel('Estación A - Madrid', null, false)).toBe(
      'Estación A - Madrid',
    );
    expect(getMarkerAccessibleLabel('Estación A - Madrid', true, false)).toBe(
      'Estación A - Madrid · Abierta',
    );
    expect(getMarkerAccessibleLabel('Estación A - Madrid', false, true)).toBe(
      'Estación A - Madrid · Cerrada · Más barata',
    );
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
