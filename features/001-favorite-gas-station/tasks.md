# Tasks: Favorite Gas Station

> Estado: completado en v2.5.0; ampliado posteriormente con el corazón en el popup y el límite de lista de 003.

## Task 1: Create favorites utility module

**Files:** `app/utils/favorites.ts` (new), `app/utils/__tests__/favorites.test.ts` (new)

- [x] Implement `getFavorites(): string[]` with SSR guard and JSON/array/string validation
- [x] Implement `toggleFavorite(ideess: string): string[]`
- [x] Implement `isFavorite(ideess: string): boolean`
- [x] Handle corrupted localStorage JSON gracefully
- [x] Write unit tests for all three functions and invalid storage

**Acceptance:** Tests pass; all validation branches covered.

---

## Task 2: Add favorites state to page.tsx

**Files:** `app/page.tsx`

- [x] Import `getFavorites`, `toggleFavorite` from `app/utils/favorites`
- [x] Add `favorites` state with `useState<string[]>`, initialized from `getFavorites()` on mount
- [x] Create stable `handleToggleFavorite` callback that calls `toggleFavorite` and updates state
- [x] Pass `favorites`/`isFavorite` data and `onToggleFavorite` to `StationList` and map/`StationCard`

**Acceptance:** Favorites state updates on toggle and popup card stays in sync.

---

## Task 3: Update StationList to accept favorites props

**Files:** `app/components/StationList/index.tsx`

- [x] Accept `onToggleFavorite` and `StationView[]` (favorites via `isFavorite` boolean from 003)
- [x] Sort favorites first, then by `priceValue` within each group
- [x] Render accessible heart button in each station item
- [x] Desktop without search shows favorites-only panel; with search/location or mobile shows filtered list favorites-first
- [x] Heart click does not trigger station focus; labels toggle between "Marcar como favorita" and "Quitar de favoritas"

**Acceptance:** Favorites appear first, heart toggles, click does not trigger station focus.

---

## Task 4: Style the heart icon and popup heart

**Files:** `app/components/StationList/StationList.module.css`, `app/components/StationCard/index.tsx`, `app/components/StationCard/StationCard.module.css`

- [x] Add `.heart` styles: 28px list / 26px card, cursor pointer, flex-shrink 0, transition transform
- [x] Add `.heartFilled`: color `var(--color-3)`, solid fill
- [x] Add `.heartOutline`: color `var(--color-4)`, opacity 0.75
- [x] Add hover scale 1.15; popup card preserves vertical transform
- [x] Add heart to `StationCard` popup when `onToggleFavorite` is provided

**Acceptance:** Heart matches DESIGN.md aesthetic; hover feedback visible in list and popup.

---

## Task 5: Write integration tests

**Files:** `app/components/StationList/__tests__/StationList.test.tsx`, `app/components/StationCard/__tests__/StationCard.test.tsx`

- [x] Test: heart icon renders for each station
- [x] Test: clicking heart calls `onToggleFavorite` with correct IDEESS
- [x] Test: favorited stations appear before non-favorited in rendered list
- [x] Test: heart click does not trigger `onStationClick`
- [x] Test: corrupted storage, non-array/non-string entries
- [x] Test: popup heart optional, filled/outline and toggle callback

**Acceptance:** All tests pass.
