import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeSelector } from '..';

function mockSystemTheme(initialDark: boolean) {
  let prefersDark = initialDark;
  const listeners: ((event: MediaQueryListEvent) => void)[] = [];

  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      get matches() {
        return query.includes('prefers-color-scheme: dark') ? prefersDark : false;
      },
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(
        (event: string, listener: (event: MediaQueryListEvent) => void) => {
          if (event === 'change') listeners.push(listener);
        },
      ),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });

  return (next: boolean) => {
    prefersDark = next;
    act(() => {
      for (const listener of listeners) {
        listener({ matches: next } as MediaQueryListEvent);
      }
    });
  };
}

describe('ThemeSelector', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  afterEach(() => {
    delete document.documentElement.dataset.theme;
    vi.restoreAllMocks();
  });

  it('uses system preference by default and follows live changes', async () => {
    const setSystemDark = mockSystemTheme(false);
    render(<ThemeSelector />);

    const select = screen.getByRole('combobox', { name: 'Tema' });
    expect(select).toHaveValue('system');
    await waitFor(() =>
      expect(document.documentElement.dataset.theme).toBe('light'),
    );

    setSystemDark(true);
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('restores the stored preference on mount', async () => {
    mockSystemTheme(false);
    localStorage.setItem(
      'gasStationsPreferences',
      JSON.stringify({ version: 1, theme: 'dark', regionCode: '01' }),
    );
    render(<ThemeSelector />);

    const select = screen.getByRole('combobox', { name: 'Tema' });
    await waitFor(() => expect(select).toHaveValue('dark'));
    await waitFor(() =>
      expect(document.documentElement.dataset.theme).toBe('dark'),
    );
  });

  it('persists the selected theme without losing other preferences', async () => {
    mockSystemTheme(false);
    localStorage.setItem(
      'gasStationsPreferences',
      JSON.stringify({ version: 1, regionCode: '01', fuel: 'gasoleo-a' }),
    );
    render(<ThemeSelector />);

    const select = screen.getByRole('combobox', { name: 'Tema' });
    await waitFor(() => expect(select).toHaveValue('system'));
    await userEvent.selectOptions(select, 'dark');

    expect(select).toHaveValue('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(
      JSON.parse(localStorage.getItem('gasStationsPreferences') ?? '{}'),
    ).toEqual({
      version: 1,
      regionCode: '01',
      fuel: 'gasoleo-a',
      theme: 'dark',
    });
  });
});
