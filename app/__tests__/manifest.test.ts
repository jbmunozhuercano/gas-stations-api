import { describe, it, expect } from 'vitest';
import manifest from '../manifest';

describe('PWA manifest', () => {
  it('declares installability metadata and icons', () => {
    const result = manifest();

    expect(result.name).toBe('Precio Gasolineras España');
    expect(result.short_name).toBe('Gasolineras');
    expect(result.start_url).toBe('/');
    expect(result.display).toBe('standalone');
    expect(result.theme_color).toBe('#0f766e');
    expect(result.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          src: '/icons/icon-192.png',
          sizes: '192x192',
          type: 'image/png',
        }),
        expect.objectContaining({
          src: '/icons/icon-512.png',
          sizes: '512x512',
          purpose: 'maskable',
        }),
      ]),
    );
  });
});
