export const THEME_PREFERENCES = ['system', 'light', 'dark'] as const;

export type ThemePreference = (typeof THEME_PREFERENCES)[number];
export type ResolvedTheme = 'light' | 'dark';

export const DEFAULT_THEME_PREFERENCE: ThemePreference = 'system';

export function isThemePreference(value: unknown): value is ThemePreference {
  return (
    typeof value === 'string' &&
    (THEME_PREFERENCES as readonly string[]).includes(value)
  );
}

export function resolveTheme(
  preference: ThemePreference,
  prefersDark: boolean,
): ResolvedTheme {
  if (preference === 'system') return prefersDark ? 'dark' : 'light';
  return preference;
}

export function applyTheme(theme: ResolvedTheme, root?: HTMLElement): void {
  if (typeof document === 'undefined' && !root) return;
  const target = root ?? document.documentElement;
  target.dataset.theme = theme;
}

export const THEME_INIT_SCRIPT = `(function () {
  var prefersDark = false;
  try {
    prefersDark =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch (error) {}
  var theme = 'system';
  try {
    var raw = window.localStorage.getItem('gasStationsPreferences');
    var data = raw ? JSON.parse(raw) : null;
    if (
      data &&
      data.version === 1 &&
      (data.theme === 'light' ||
        data.theme === 'dark' ||
        data.theme === 'system')
    ) {
      theme = data.theme;
    }
  } catch (error) {}
  var resolved = theme === 'system' ? (prefersDark ? 'dark' : 'light') : theme;
  document.documentElement.dataset.theme = resolved;
})();`;
