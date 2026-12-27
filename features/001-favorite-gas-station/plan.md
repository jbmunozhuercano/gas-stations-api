# Plan: Favorite Gas Station

## Status

Implemented in v2.5.0; current code also includes the popup heart, desktop favorites-only default panel, and 003's `StationView`/memo/limit improvements.

## Architecture

### Storage Layer

Utility module `app/utils/favorites.ts`:

```ts
const STORAGE_KEY = 'favoriteStations';

export function getFavorites(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string');
  } catch {
    return [];
  }
}

export function toggleFavorite(ideess: string): string[] {
  const current = getFavorites();
  const next = current.includes(ideess)
    ? current.filter((id) => id !== ideess)
    : [...current, ideess];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function isFavorite(ideess: string): boolean {
  return getFavorites().includes(ideess);
}
```

### State Management

Favorites state lives in `app/page.tsx` via `useState<string[]>([])`, loaded from `localStorage` on mount (`useEffect` → `setFavorites(getFavorites())`). The state is passed to `StationList` and the map (`GasStationsMap` → popup `StationCard`). Feature 003 derives `isFavorite` as a boolean per `StationView` using a `Set`.

```
page.tsx
  ├── favorites: string[]            (state)
  ├── onToggleFavorite: (id) => void (stable useCallback)
  ├── StationList(stations=StationView[], onToggleFavorite)
  └── GasStationsMap(stations=StationView[], onToggleFavorite)
        └── StationCard(isFavorite, onToggleFavorite) en Popup
```

### Sorting Logic

In `StationList/index.tsx`, `sortedStations` uses `StationView.priceValue` already parsed and `isFavorite` boolean:

```ts
const sortedStations = useMemo(() => {
  return [...stations].sort((a, b) => {
    if (a.isFavorite !== b.isFavorite) return a.isFavorite ? -1 : 1;
    const nanA = !Number.isFinite(a.priceValue);
    const nanB = !Number.isFinite(b.priceValue);
    if (nanA && nanB) return 0;
    if (nanA) return 1;
    if (nanB) return -1;
    return a.priceValue - b.priceValue;
  });
}, [stations]);
```

On desktop (`min-width: 1024px`) with no active search/location, the list renders only favorites. With an active search/location, or on mobile, it renders the filtered list with favorites first. Feature 003 caps the rendered list at 50 with «Ver más».

### Heart Icon

Inline SVG heart icon (no dependency) in both `StationList` items and `StationCard` popup (when `onToggleFavorite` is provided):
- Outline: `fill="currentColor"` with outline path; color `var(--color-4)`, opacity `0.75`
- Filled: `fill="currentColor"` with solid path; color `var(--color-3)` (terracotta)

### Event Handling

Heart buttons are sibling controls (`type="button"`), not nested inside the main station button. The list heart handler calls `onToggleFavorite(station.IDEESS)` without triggering `onStationClick`; the popup heart calls `e.stopPropagation()` before toggling.

## Files to Modify

| File | Change |
|---|---|
| `app/utils/favorites.ts` + `__tests__/favorites.test.ts` | localStorage read/write/toggle with validation |
| `app/page.tsx` | Favorites state, stable toggle callback, pass to list/map |
| `app/components/StationList/index.tsx` + CSS + tests | Heart button, favorites-first sort/desktop behavior, accessible labels |
| `app/components/StationCard/index.tsx` + CSS + tests | Heart in popup, optional `isFavorite`/`onToggleFavorite` |
| `app/components/GasStationsMap/index.tsx` | Pass favorite boolean/callback to popup card (later memoized in 003) |
| `app/utils/stationView.ts` (003) | `isFavorite` boolean using `Set` |

## Design Tokens

- Heart size: 28×28 px list, 26×26 px popup card
- Heart gap from station name: 0.5em (list flex gap)
- Filled color: `var(--color-3)` (terracotta)
- Outline color: `var(--color-4)` at 0.75 opacity
- Hover: scale 1.15 transition; popup card adjusts translateY to preserve vertical centering

## Testing Strategy

- Unit test `favorites.ts` — get/toggle/isFavorite, corrupted/non-array JSON, filtering non-string entries.
- Component tests `StationList` — heart renders, click calls `onToggleFavorite` with correct IDEESS, click does not call `onStationClick`, favorites-first order, desktop favorites-only default, long-list limit.
- Component tests `StationCard` — heart only when `onToggleFavorite` provided, filled/outline state, callback with correct IDEESS.
- Integration/manual verification — persistence across reload and favorite sorting in browser.
