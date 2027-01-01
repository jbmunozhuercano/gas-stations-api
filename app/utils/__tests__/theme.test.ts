import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  applyTheme,
  isThemePreference,
  resolveTheme,
  THEME_INIT_SCRIPT,
} from '../theme';

function mockMatchMedia(prefersDark: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: prefersDark,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe('theme', () => {
  afterEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
    vi.restoreAllMocks();
  });

  it('validates theme preferences', () => {
    expect(isThemePreference('system')).toBe(true);
    expect(isThemePreference('light')).toBe(true);
    expect(isThemePreference('dark')).toBe(true);
    expect(isThemePreference('auto')).toBe(false);
    expect(isThemePreference(null)).toBe(false);
    expect(isThemePreference(1)).toBe(false);
  });

  it('resolves system preference to light or dark', () => {
    expect(resolveTheme('system', false)).toBe('light');
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });

  it('applies the resolved theme to the root element', () => {
    const root = document.createElement('div');
    applyTheme('dark', root);
    expect(root.dataset.theme).toBe('dark');

    applyTheme('light', root);
    expect(root.dataset.theme).toBe('light');
  });

  it('inline script applies stored preference before paint', () => {
    mockMatchMedia(false);
    localStorage.setItem(
      'gasStationsPreferences',
      JSON.stringify({ version: 1, theme: 'dark' }),
    );

    new Function(THEME_INIT_SCRIPT)();

    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('inline script follows system preference without stored theme', () => {
    mockMatchMedia(true);
    localStorage.setItem('gasStationsPreferences', '{broken');

    new Function(THEME_INIT_SCRIPT)();

    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
