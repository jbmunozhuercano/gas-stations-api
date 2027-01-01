'use client';

import { JSX, useEffect, useState, type ChangeEvent } from 'react';
import { readPreferences, writePreferences } from '../../utils/preferences';
import {
  applyTheme,
  isThemePreference,
  resolveTheme,
  THEME_PREFERENCES,
  type ThemePreference,
} from '../../utils/theme';

const THEME_LABELS: Record<ThemePreference, string> = {
  system: 'Sistema',
  light: 'Claro',
  dark: 'Oscuro',
};

function ThemeIcon({
  preference,
}: {
  preference: ThemePreference;
}): JSX.Element {
  if (preference === 'light') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-4 w-4 shrink-0"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42" />
      </svg>
    );
  }

  if (preference === 'dark') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-4 w-4 shrink-0"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 8.5 8.5 0 1 0 20.5 14.5Z" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 shrink-0"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </svg>
  );
}

export function ThemeSelector(): JSX.Element {
  const [preference, setPreference] = useState<ThemePreference>('system');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setPreference(readPreferences()?.theme ?? 'system');
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;

    if (typeof window.matchMedia !== 'function') {
      applyTheme(resolveTheme(preference, false));
      return;
    }

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () =>
      applyTheme(resolveTheme(preference, media.matches));

    apply();
    if (preference !== 'system') return;

    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', apply);
      return () => media.removeEventListener('change', apply);
    }

    media.addListener(apply);
    return () => media.removeListener(apply);
  }, [preference, ready]);

  const handleChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const next = event.target.value;
    if (!isThemePreference(next)) return;
    setPreference(next);
    writePreferences({ theme: next });
  };

  const label = THEME_LABELS[preference];

  return (
    <span
      className="relative inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-control border border-line bg-surface-subtle text-ink-soft transition-colors hover:border-line-strong hover:text-ink focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/30 lg:h-10 lg:w-auto lg:justify-start lg:gap-1.5 lg:px-2.5"
      title={`Tema: ${label}`}
    >
      <ThemeIcon preference={preference} />
      <span className="hidden text-xs font-medium lg:inline">{label}</span>
      <svg
        viewBox="0 0 12 8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="hidden h-2.5 w-2.5 shrink-0 text-ink-muted lg:block"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M1 1.5 6 6.5l5-5" />
      </svg>
      <select
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        aria-label="Tema"
        value={preference}
        onChange={handleChange}
      >
        {THEME_PREFERENCES.map((option) => (
          <option key={option} value={option}>
            {THEME_LABELS[option]}
          </option>
        ))}
      </select>
    </span>
  );
}
