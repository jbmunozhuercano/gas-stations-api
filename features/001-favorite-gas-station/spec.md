# Spec: Favorite Gas Station

## Status

Implemented in v2.5.0 and extended since then. Current implementation also shows the heart in the map popup `StationCard`, shows favorites-only by default in the desktop list when there is no active search, and applies the 003 list limit (50 + «Ver más»). See «Implementation Notes» below.

## Goal

Allow users to mark gas stations as favorites via a clickable heart icon. Favorited stations appear at the top of the station list regardless of price sorting, giving users quick access to their most-used stations.

## Non-Goals

- No account system or cloud sync — favorites are device-local only
- No limit on number of favorites
- No favorite-based filtering (user can still filter by region/municipality)
- No favorite indicators on the map marker icons themselves (the popup card has a heart button, but marker colors remain driven only by price/open status)

## User Story

As a driver, I want to save my frequently visited gas stations so I can quickly find them at the top of the list without searching each time.

## Requirements

### REQ-001: Heart Icon Toggle

When viewing the station list, each station item SHALL display a clickable heart icon. Clicking the heart toggles the station between favorited (filled heart) and unfavorited (outline heart) state. The map popup's `StationCard` SHALL also render a heart when `onToggleFavorite` is provided.

### REQ-002: Persistent Storage

Favorites SHALL be persisted in `localStorage` under the key `favoriteStations` as a `string[]` of station `IDEESS` values. Favorites survive page refreshes and browser restarts. Corrupted or non-array JSON SHALL degrade to an empty list, and non-string entries SHALL be filtered out.

### REQ-003: Sort Order Priority

Favorited stations SHALL appear at the top of the station list, grouped together, before non-favorited stations. Within each group (favorited / non-favorited), the existing price-sort logic applies. On desktop without an active search, the list shows only favorite stations by default; when a search/location filter is active (or on mobile), the filtered list appears with favorites first.

### REQ-004: Visual Feedback

- Favorited heart: filled, terracotta color (`var(--color-3)`)
- Unfavorited heart: outline, muted color (`var(--color-4)` at 0.75 opacity)
- Heart size: 28×28 px in the list, 26×26 px in the popup card; hover scales 1.15
- Heart icon SHALL have `aria-label` indicating toggle action (e.g., "Marcar como favorita" / "Quitar de favoritas")
- Heart click SHALL NOT propagate to the station item click (no map scroll on heart click)

### REQ-005: Independence from Filters

Favorites persist across region changes. When a user selects a region, favorited stations within that region appear at the top. Favorited stations from other regions are not shown (region filter still applies).

## Acceptance Criteria

1. Heart icon is visible on each station in the list (and in the popup card when enabled)
2. Clicking heart toggles favorite state immediately
3. Favorited stations move to top of list
4. Refreshing the page preserves favorites
5. Heart click does not trigger station map focus
6. Screen readers announce favorite toggle state
7. Corrupted/non-array/non-string `localStorage` data is handled safely

## Implementation Notes

- `app/utils/favorites.ts` validates parsed storage as an array of strings.
- `app/utils/stationView.ts` computes `isFavorite` with a `Set` once per page derivation, so components receive a boolean.
- `app/components/StationList/index.tsx` uses a memoized `StationListItem` with separate native buttons for the main action and the heart.
- `app/components/StationCard/index.tsx` accepts optional `isFavorite` and `onToggleFavorite` for the map popup.
- `app/components/GasStationsMap/index.tsx` passes favorite state/callback to the popup card; marker icons are not affected.
- List limit/cap and reduced-motion CSS were added in feature 003.

## Open Questions

- Should the heart appear in the `StationCard` popup too, or only in the list? **Resolved:** yes, it is shown in the popup card when `onToggleFavorite` is passed (implemented after v1).
