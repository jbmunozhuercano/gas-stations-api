import { isFuelSlug, type FuelSlug } from '../constants/fuels';
import { isThemePreference, type ThemePreference } from './theme';

const STORAGE_KEY = 'gasStationsPreferences';
const PREFERENCES_VERSION = 1;
const REGION_CODE_PATTERN = /^\d{2}$/;

export interface Preferences {
  regionCode?: string;
  fuel?: FuelSlug;
  theme?: ThemePreference;
}

interface PreferencesPatch {
  regionCode?: string | null;
  fuel?: FuelSlug | null;
  theme?: ThemePreference | null;
}

interface StoredPreferences {
  version: number;
  regionCode?: unknown;
  fuel?: unknown;
  theme?: unknown;
}

function getStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readPreferences(): Preferences | null {
  const storage = getStorage();
  if (!storage) return null;

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const data = parsed as StoredPreferences;
    if (data.version !== PREFERENCES_VERSION) return null;

    const preferences: Preferences = {};
    if (
      typeof data.regionCode === 'string' &&
      REGION_CODE_PATTERN.test(data.regionCode)
    ) {
      preferences.regionCode = data.regionCode;
    }
    if (typeof data.fuel === 'string' && isFuelSlug(data.fuel)) {
      preferences.fuel = data.fuel;
    }
    if (isThemePreference(data.theme)) {
      preferences.theme = data.theme;
    }
    return preferences;
  } catch {
    return null;
  }
}

function writeStoredPreferences(preferences: Preferences): void {
  const storage = getStorage();
  if (!storage) return;

  try {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: PREFERENCES_VERSION,
        ...preferences,
      }),
    );
  } catch {
    return;
  }
}

export function writePreferences(patch: PreferencesPatch): void {
  const next = { ...(readPreferences() ?? {}) };

  if ('regionCode' in patch) {
    if (patch.regionCode === null || patch.regionCode === '') {
      delete next.regionCode;
    } else if (
      typeof patch.regionCode === 'string' &&
      REGION_CODE_PATTERN.test(patch.regionCode)
    ) {
      next.regionCode = patch.regionCode;
    }
  }

  if ('fuel' in patch) {
    if (patch.fuel === null) {
      delete next.fuel;
    } else if (patch.fuel && isFuelSlug(patch.fuel)) {
      next.fuel = patch.fuel;
    }
  }

  if ('theme' in patch) {
    if (patch.theme === null) {
      delete next.theme;
    } else if (isThemePreference(patch.theme)) {
      next.theme = patch.theme;
    }
  }

  writeStoredPreferences(next);
}

export function clearRememberedRegion(): void {
  writePreferences({ regionCode: null });
}
