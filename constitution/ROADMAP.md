# Roadmap

## Current State (v3.1.2 + feature 013 on branch)

Stable production SPA with:

- Direct browser fetch from the official ministry API (`energia.serviciosmin.gob.es`), with `AbortController`, 10 s timeout and 10-minute cache per community persisted in `sessionStorage` (up to 3 regions, LRU and quota-safe)
- Region and municipality/postal-code/brand filtering (accent-insensitive search) with accessible loading, empty and error/retry states, inline clear button and quick community chips
- Shareable view state via URL (`ccaa`, `q`, `fuel`, `station`, `open`, `sort`) with `replaceState`, direct station links, and versioned `localStorage` preferences for last community and fuel
- GPS geolocation, 3 km nearby-station filtering and distance sorting, plus configurable price/distance/open-first ordering when location is active
- Opening hours detection in `Europe/Madrid`, including schedules crossing midnight, with open-now filtering and an open-only empty state
- Favorite stations persisted in `localStorage`, shown in the list and map popup, sorted first
- Desktop favorites-only panel when no search/location filter is active
- Lazy-loaded Leaflet map (`ssr: false`, mounted only after community selection) with shared idempotent loader and intent-based preload, local marker assets, OpenStreetMap attribution, accessible marker titles
- Viewport-based marker rendering, `fitBounds` framing, focused-marker halo and focus/popup handling
- On-demand popup card rendering: only the open Leaflet popup mounts `StationCard`, refreshing geometry after the deferred mount and retrying focused-marker opening until the marker is available at focus zoom
- Accessible map legend (collapsible on mobile) with four semantic colors plus closed `×` and cheapest-star symbols, circular clusters with `99+` label, and protagonist fuel price with average delta and estimated 50 L tank savings in popup
- Active station ticket synced between map and list, deterministic cheapest-station badge/text in list and popup, and non-color marker cues for closed and cheapest stations
- Map error boundary with retry fallback that keeps the station list usable
- Share station from the map popup via Web Share API with clipboard fallback and accessible confirmation
- Polite screen-reader announcements for filter, search, location, fuel, open-filter and order changes
- Installable PWA manifest with generated application icons
- Skeleton placeholders for the station list while loading, with no duplicate live-region announcements
- 50-station initial list limit with accessible «Ver más», CSS animations only (`prefers-reduced-motion` respected)
- Inline SVG icons; no `motion`, FontAwesome or lodash dependencies
- Mobile filter bar aware of the virtual keyboard via `visualViewport`, with secondary filters in a collapsible panel and the `Filtros` toggle on the bottom row
- Selectable light/dark/system theme persisted in `localStorage`, with anti-flash init script, accessible Header selector, runtime semantic tokens, dark map tiles and dark-safe alerts/popups
- Responsive layout (mobile, tablet, desktop) with balanced desktop filter-grid columns and a single-row bar from `xl`
- Incremental station views: cached base coordinates/all-fuel prices and per-fuel views; favorites and open statuses derived separately
- Vitest + React Testing Library suite (301 tests) with coverage tooling

Delivered SDD features:

- `001-favorite-gas-station` — implemented in v2.5.0 and extended (popup heart, desktop panel)
- `002-ux-reliability` — implemented and merged in v2.6.0
- `003-rendering-performance` — implemented, merged via PR #39 and released in v2.6.1
- `004-tailwind-redesign` — implemented, merged via PR #43 on `main`
- `005-search-url-preferences` — implemented, merged via PR #43 on `main`
- `006-visual-polish-map-list` — implemented, merged via PR #43 on `main`
- `007-persistent-cache-render` — implemented, merged via PR #43 on `main`
- `008-share-open-savings` — implemented, merged via PR #43 on `main`
- `009-lazy-map-popups` — implemented, merged via PR #43 on `main`
- `010-map-list-clarity` — implemented, merged via PR #43 on `main`
- `012-mobile-popup-card` — implemented, merged via PR #45 on `main` (scrollbar follow-up merged via PR #47)

Pending SDD features:

- `011-route-planning` — specified, pending implementation (target v3.2.0)
- `013-dark-mode` — implemented on `feat/013-dark-mode`, pending merge

## Phase 1: Quality & Reliability

- [ ] Increase test coverage to 80%+
- [x] Unit and component test suite for utilities and key components (Vitest + RTL)
- [ ] Add E2E tests for critical user flows
- [x] Implement error boundary for map component
- [x] Loading, empty and error-with-retry states for data fetching and map placeholder
- [x] Add loading skeletons for better UX during data fetch

## Phase 2: Enhanced Filtering

- [ ] Filter by fuel type price range
- [x] Filter nearby stations within 3 km from GPS location and sort by distance
- [x] Filter open-now stations and choose price/distance/open-first ordering
- [x] Save preferred fuel type in localStorage
- [x] Remember last selected region

## Phase 3: Offline & Performance

- [ ] Service worker for offline map tiles
- [x] Persist API responses in sessionStorage (3 communities, 10-min TTL, LRU and quota-safe)
- [x] Incremental station list rendering with 50-item limit / «Ver más»
- [x] Optimize bundle size and lazy-load Leaflet map (dynamic import, local assets)
- [x] Render only viewport markers (including lazy focus handling)
- [x] Mount popup card content on demand while the Leaflet popup is open

## Phase 4: Accessibility & i18n

- [ ] Full WCAG 2.2 AA compliance audit
- [ ] Keyboard navigation for map markers
- [x] Screen reader announcements for filter changes
- [ ] English language support
- [x] Accessible list/card controls, marker labels/titles and reduced-motion support
- [x] Mobile keyboard-aware filter bar
- [x] Selectable light/dark/system theme with persistent anti-flash preference and dark map tiles

## Phase 5: Advanced Features

- [ ] Price history charts (if API supports historical data)
- [x] Favorite stations persisted in localStorage
- [x] Share view via URL (community, query and fuel)
- [x] Share station via URL (direct link to a specific station)
- [x] Share focused station from the map popup with native share/clipboard fallback
- [x] PWA manifest for installability

## Follow-ups (from 009)

- [x] Revisar el recorte vertical del popup en móvil cuando la tarjeta supera la altura del mapa (resuelto por `012-mobile-popup-card`, verificado a `390×844` y `390×667`)

## Follow-ups (from 010)

- [ ] Validar la simbología de cerrada/más barata con usuarios con daltonismo o baja visión
- [ ] Evaluar si la insignia `Más barata` debe aparecer también en el título de la pestaña o en un resumen de resultados
- [ ] Revisar la altura de la quinta fila de la leyenda en pantallas móviles pequeñas

## Follow-ups (from 003)

- [x] Avoid rebuilding all `StationView` values when only favorites, fuel or the clock change (strict AC-2; resolved by `007-persistent-cache-render`)
- [ ] Verify far-station focus/popup and physical-device keyboard behavior
- [x] Resolve pre-existing overlap of Leaflet zoom controls with the desktop list header (resolved by `004-tailwind-redesign`; verified at 1440×1000)

## Principles

- Ship small, ship often
- Each feature must be spec'd before implementation
- No breaking changes without version bump
- Tests before merge
- Browser fetches government API directly (geo-block; no server proxy)
