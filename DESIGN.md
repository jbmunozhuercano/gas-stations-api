# Design System

## Overview

A light-first, map-first design for comparing Spanish fuel prices with a selectable dark theme. The interface pairs a calm neutral canvas with a single teal accent, generous rounded surfaces and compact mono data labels. It is intentionally data-dense, but keeps the map, station list and selected-station popup clearly separated through spacing, subtle borders and soft elevation.

All styling is Tailwind CSS v4 with CSS-first tokens in `app/globals.css`. Components use utility classes directly in JSX; there are no CSS Modules or `tailwind.config.js` files.

## Colors

Light and dark palettes live in `app/globals.css` as runtime CSS variables (`--app-*`): the light values sit in `:root` and the dark values override them in `:root[data-theme='dark']`. `@theme inline` maps them to Tailwind utilities (`bg-surface`, `text-ink`, `border-line`, `bg-accent`, `text-signal-green`, etc.) so components switch theme without paired `dark:` classes.

### Surfaces & Ink

- **Canvas** (`canvas` `#f6f7f6`): page background.
- **Surface** (`surface` `#ffffff`): cards, controls, map overlays and popups.
- **Surface Muted** (`surface-muted` `#eef1ef`): placeholders, map background, hover fills.
- **Surface Subtle** (`surface-subtle` `#f9faf9`): popup price block and subtle hover surfaces.
- **Line** (`line` `#e3e8e5`): default borders and dividers.
- **Line Strong** (`line-strong` `#c9d2cd`): hover borders and stronger separation.
- **Ink** (`ink` `#101815`): primary text.
- **Ink Soft** (`ink-soft` `#3f4c46`): secondary copy and controls.
- **Ink Muted** (`ink-muted` `#526071`): captions, metadata and inactive text.
- **Ink Faint** (`ink-faint` `#788591`): decorative icons and lowest-emphasis UI.

### Accents & Signals

- **Accent** (`accent` `#0f766e`): primary actions, focus rings, active controls, selected marker halo and clusters.
- **Accent Hover** (`accent-hover` `#115e59`): hover state for accent surfaces.
- **Accent Soft** (`accent-soft` `#e6f4f1`): location-radius badge and soft accent fills.
- **On Accent** (`on-accent` `#ffffff`): text and icons on accent fills, chosen for AA contrast in both themes.
- **Signal Green** (`signal-green` `#15803d`): open/cheaper-than-average marker and negative price delta.
- **Signal Yellow** (`signal-yellow` `#b45309`): open/equal-to-average marker.
- **Signal Red** (`signal-red` `#b91c1c`): open/more-expensive-than-average marker, error text, closed badge and positive price delta.
- **Signal Grey** (`signal-grey` `#788591`): closed-station marker.
- **Danger Soft / Hover / Line** (`#fef2f2` / `#fee2e2` / `#fecaca`): error alerts, closed badges and favourite active fills.

### Dark Palette

Activated by `data-theme="dark"` on `<html>`, with `color-scheme: dark` so native controls and scrollbars match:

- **Canvas / Surface / Muted / Subtle**: `#0b1210` / `#111a17` / `#1a2722` / `#0f1815`
- **Line / Line Strong**: `#253630` / `#3b5149`
- **Ink / Ink Soft / Ink Muted / Ink Faint**: `#eef5f1` / `#c1d0c9` / `#94a69e` / `#7a8d85`
- **Accent / Hover / Soft / On Accent**: `#2dd4bf` / `#5eead4` / `#123a35` / `#052e2b`
- **Signal Green / Yellow / Red / Grey**: `#4ade80` / `#fbbf24` / `#f87171` / `#94a3b8`
- **Danger Soft / Hover / Line**: `#33171a` / `#432025` / `#6b2a30`

## Typography

Fonts are loaded with `next/font` in `app/layout.tsx` and exposed as `--font-geist` and `--font-geist-mono`:

- **Display / Sans**: Geist (`font-sans`) — headings, station names, controls and body copy.
- **Mono**: Geist Mono (`font-mono`) — prices, deltas, schedules, counts and compact metadata.

Type scale (base `1rem = 16px`):

- **Header title**: `1.15rem` mobile, `1.35rem` from `sm`, semibold, tight tracking.
- **Section heading**: `1.125rem` mobile, `1.25rem` from `sm`.
- **Station name**: `0.875rem` in list items, `0.98rem` in popup cards, semibold.
- **Body / helper**: `0.75rem`–`0.875rem` with relaxed line height.
- **Data / captions**: `0.62rem`–`0.72rem` mono; prices use `tabular-nums`.
- **Popup protagonist price**: `1.5rem` mono, semibold.

## Radius & Elevation

Tokens:

- **Control** (`rounded-control`): `10px` — buttons, inputs, selects, icon buttons.
- **Card** (`rounded-card`): `14px` — list items, popup wrapper, alert and info cards.
- **Panel** (`rounded-panel`): `18px` — map frame, filter bar, desktop station panel.
- **Pills / circles**: `rounded-full` — legend button, status badges, marker pins and clusters.

Shadows:

- `shadow-card`: subtle resting shadow for small surfaces.
- `shadow-float`: floating filter bar, legend and desktop list panel.
- `shadow-pop`: map popup, empty state and higher-elevation overlays.
- `shadow-bar`: fixed mobile filter bar.
- All shadows resolve from runtime `--app-shadow-*` tokens and darken in the dark palette.

## Components

### Header

Surface background with a bottom hairline. Left: teal rounded-square fuel-pump icon, `Precios de combustible en España` title with muted secondary words, and a hidden-on-mobile subtitle. Right: theme selector and a pill with a green status dot and today's date (`Actualizado`).

### Theme Selector

- Header control backed by a native `<select aria-label="Tema">` with `Sistema`, `Claro` and `Oscuro` options. The native select overlays a styled control so it remains keyboard and screen-reader accessible.
- Mobile shows a compact `36×36` icon button (sun, moon or monitor) with a `title`; from `lg` it shows the active label and a chevron.
- `Sistema` follows `prefers-color-scheme` live; `Claro` and `Oscuro` override it. The choice persists in `gasStationsPreferences.theme` without losing community or fuel.
- A small inline script in `app/layout.tsx` sets `data-theme` before first paint to avoid a wrong-theme flash; `<html>` uses `suppressHydrationWarning`.
- Native `<option>` elements set `surface` background and `ink` text so dropdown menus stay readable in both themes.

### Map Frame & Placeholder

- Map: `h-[54svh] min-h-[380px]` on mobile, `500px` from `sm`, `clamp(580px, 70vh, 700px)` with `min-h-[580px]` from `lg`; rounded bordered frame on desktop.
- Before selecting a community: muted surface with centered map illustration, `Mapa interactivo` eyebrow, instruction heading and `QuickCommunities` chips for frequent regions.
- Map wrapper is `relative` so the legend can overlay it as a sibling of `GasStationsMap`.
- In the dark theme only `.leaflet-tile-pane` is filtered (`invert`, `hue-rotate`, reduced brightness/contrast/saturation); markers, clusters, popups, legend and controls keep the app palette. Attribution uses `color-mix` for theme-aware contrast.

### Filter Bar

- Mobile/tablet (`<lg`): fixed at the bottom above `--keyboard-inset`, full width, surface/95 blur, top border and soft shadow. Primary controls use balanced grid rows with `gap-3`: community + `Cerca de mí` in the first row; search, fuel and the `Filtros` toggle in the second (fuel expands when location is active and search is hidden).
- Secondary filters (`Abiertas ahora`, `Ordenar por`, `Limpiar`) live in a collapsible panel above the bar on mobile/tablet. The `Filtros` toggle exposes `aria-expanded`/`aria-controls`, shows an active-option badge, and the panel is hidden by default. `Limpiar` only renders when there is a selection to clear.
- Desktop (`lg`): full-width rounded panel over the top of the map row using four proportional columns (`1fr`, `0.85fr`, `1.1fr`, `0.95fr`) with `gap-3` so the search field stays balanced with the other controls; primary controls occupy the first row, secondary filters sit in the second, and `Limpiar` aligns under fuel. From `xl`, the bar becomes a single-row centered floating pill with `w-auto` and `flex-nowrap`.
- Controls use `rounded-control`, hairline borders and compact mono/sans labels. Selects use the `select-chevron` utility with a light and dark chevron variant; `Cerca de mí` is the primary teal action and `Limpiar` is a ghost button.
- Controls remain disabled until a community is selected. The bar height is exposed as `--nav-h` so the station list and map overlays avoid it at every breakpoint.
- The bar includes the `Abiertas ahora` native checkbox and the `Ordenar por` select (`Precio`, `Distancia`, `Abiertas primero`). `Distancia` is disabled without an active location.

### Shared State, Preferences & Quick Communities

- Shareable URL state uses `ccaa`, `q`, `fuel`, `station`, `open` and `sort` with `replaceState`; never serializes coordinates. `open=1` is written only while the open-only filter is active, and `sort` is omitted for the default `precio` order. Without active coordinates, `sort=distancia` falls back to `precio`.
- Sharing a station from the map popup builds an absolute canonical URL with the current view state, preserving unrelated query parameters and the hash.
- URL values take precedence over versioned `localStorage` preferences (`gasStationsPreferences`) for community and fuel; the same object stores the optional `theme` preference.
- Quick community chips resolve against the real region catalog and disappear once a community is active or while loading.

### Station List & Tickets

- Mobile: flows below the map; bottom padding includes `--nav-h`.
- Desktop: absolutely positioned overlay on the map's right edge (`lg:right-4`, `lg:top-[calc(var(--nav-h)+1.5rem)]`), `348px` wide, surface/95 blur, panel radius, border and `shadow-pop`; internal scroll with hidden scrollbar.
- List header: station count, selected fuel ordering label and average price; when location filtering is active, shows a compact accent-soft badge `A 3 km de tu ubicación` without repeating count/media in a second live region.
- Ticket: white card, hairline border, `rounded-card`, hover border/surface change; favourite heart button on the left; station name and schedule; right-aligned mono price and delta (`−` green / `+` red) or muted `N/D`.
- Active ticket: the station synced from the list or map gets an accent left bar, accent border and `accent-soft` surface, `aria-current="true"` and an accessible-name suffix (`estación activa`). If the active station is hidden by filters or the initial 50-item limit, no other ticket is marked. Selecting from the map updates the ticket without scrolling the list; selecting from the list keeps the existing focus and scroll flow.
- Cheapest ticket: when at least two valid prices are visible, the cheapest station gets an accent-soft textual badge with a star icon and `Más barata`; it can sit beside the `Cerrada` badge. The badge recalculates with fuel, search, location, open-only filter, or community changes.
- Search/location results are sorted by favourites first, then by the selected mode: price ascending, distance ascending (only with active coordinates), or open/unknown/closed status with price as tiebreaker. Ties resolve deterministically by `IDEESS`. Initial list limit is 50 with a full-width `Ver más` button.
- The list header reflects the effective order (`Gasolina 95 E5`, `Distancia` or `Abiertas primero`). With the `Abiertas ahora` filter active, closed and unknown stations are removed from the list and map; an open-only empty state offers `Quitar filtro` without clearing community or search.
- When no search or location filter is active, the desktop panel shows favourites only (or stays hidden when empty).

### Loading Skeletons

- While `loading` is true, `StationList` renders a `data-testid="station-list-skeleton"` container with `aria-hidden="true"`.
- The skeleton mirrors the real list placement (mobile document flow, desktop right overlay), with placeholder header bars and four ticket-shaped rows (heart, two text lines, price block).
- Placeholders use `bg-surface-muted` with `motion-safe:animate-pulse`; reduced motion disables the pulse.
- The page's existing `Cargando gasolineras…` overlay remains the only `role="status"` and announces loading.

### Map Legend

- `MapLegend` sits over the bottom-left of the map (`z-[1005]`) using a `flex flex-col-reverse` stack: the toggle stays anchored at the map corner and the panel opens above it.
- Toggle: pill button with border, surface/95 blur, `shadow-float`, `aria-expanded` and `aria-controls="map-legend-panel"`.
- Open by default on desktop (`matchMedia('(min-width: 1024px)')`) and closed on mobile; reacts to media-query changes.
- Panel: five entries with the four semantic color dots (`signal-green`, `signal-yellow`, `signal-red`, `signal-grey`) plus the non-color glyphs, with full text labels:
  - `Abierta · precio inferior a la media`
  - `Abierta · precio igual a la media`
  - `Abierta · precio superior a la media`
  - `Cerrada` with the `×` glyph used on closed markers
  - `Más barata` with the star used on the cheapest-station marker badge
- Geometry keeps the legend clear of zoom controls (top-left), OpenStreetMap attribution (bottom-right), desktop list panel (right) and mobile fixed filter bar (bottom).

### Map Markers, Focus Halo & Clusters

- Markers use local SVGs colored by `getMarkerColor`: green below average, yellow equal, red above, grey closed. Closed markers also render a white-circle `×` glyph inside the pin; the cheapest station renders a star badge at the pin's top-right. Both cues coexist with the semantic color and with each other.
- Marker icons are cached by color/focus/cheapest/closed combination and keep the `25×41` size, anchors and shadow. Their accessible `title`/`alt` includes `· Abierta`/`· Cerrada` when known and `· Más barata` when applicable.
- The selected station marker renders with a cached focused icon and class `station-marker-focused`, plus a higher Leaflet `zIndexOffset`. Focus, cheapest and closed states can combine without replacing the halo or star.
- Halo styling is scoped to `.leaflet-marker-icon.station-marker-focused` (never the shadow): white inner drop shadow plus an accent outer glow. The `marker-focus` pulse animates the glow for 1.8s; `prefers-reduced-motion: reduce` disables the animation while retaining the static glow.
- Clusters are true circles: `aspect-ratio: 1`, equal icon size/anchor and flex-centered mono label. Labels use `99+` above 99; diameter grows with label length (`34px`, `40px`, `46px`). Icons are cached by label/size, hover scales `1.06`, and clicking keeps `fitBounds` with `maxZoom: 16`.

### Map Popup & Protagonist Price

- Popup: white rounded card, hairline border, `shadow-pop`, 290px wrapper / 256px content; close button is a 24px circular surface button overlapping the top-right corner.
- Popup renders `StationCard`: station name as heading, optional `Más barata` and `Cerrada` badges, a 32px `Compartir` button with the station name in its accessible label, favourite button and `Google Maps` action. Opening a marker popup also activates its ticket in the list. Share feedback appears in a `role="status"` / `aria-live="polite"` line (`Enlace compartido`, `Enlace copiado` or an accessible error) without moving focus or shifting layout.
- Mobile/tablet (`< lg`): wrapper width is `min(320px, calc(100vw - 64px))`, content width is automatic with a `12px` margin, and content height is capped to `clamp(220px, calc(54svh - 72px), 430px)` with internal vertical scroll as a fallback for long schedules. On touch (`pointer: coarse`) the native scrollbar is hidden so it never overlays values while swipe scrolling remains active; on fine pointers a stable gutter reserves scrollbar space and keeps content clear. The `48px` left auto-pan padding keeps the popup clear of Leaflet zoom controls. The decorative `Estación de servicio` eyebrow is hidden and paddings/row heights are compacted; all fuel prices, hours, municipality, postal code and actions remain available.
- Leaflet's `.leaflet-popup-content p` margin (`1.3em`) is reset to `0`; popup spacing is owned by Tailwind padding utilities so paragraph margins cannot inflate or clip the card.
- Protagonist block: selected fuel label over a large mono price (`1.5rem`, tabular figures) or `N/D`, with an optional delta versus the average using `−` green / `+` red and a tooltip showing the average value. When valid, a secondary line translates that delta into an estimated 50 L tank difference (`≈ X,XX € menos/más en 50 L`) in the same semantic color with explicit wording. The protagonist fuel is omitted from the detail grid to avoid duplication.
- Detail grid: municipality with postal code (`Municipio · C.P.`), opening hours (wrapping across lines when needed), remaining fuels and optional distance, with right-aligned tabular values. Each row is a single full-width grid wrapper with the bottom hairline on the wrapper so a multi-line value keeps the divider continuous and aligned across both columns.
- Popup content is mounted only while its Leaflet popup is open; opening refreshes Leaflet geometry after the deferred card mounts, keeping the responsive `autoPanPadding` behavior and avoiding an empty popup.
- Responsive `autoPanPaddingTopLeft` keeps popups below the desktop filter bar and clear of mobile edges and zoom controls.

### Loading, Empty & Error States

- Loading overlay: centered pill with spinner and `Cargando gasolineras…`, `role="status"` and `aria-live="polite"`; map row uses `aria-busy`.
- Empty: centered rounded panel over the map with contextual message and optional accent action; `role="status"`.
- Error/location alert: top-centered red-tinted card with `role="alert"` and optional `Reintentar` button.
- All animations and transitions respect `prefers-reduced-motion`.

### Prefooter & Footer

- Prefooter: SEO guide with heading, explanatory copy and a visual marker-color guide matching the map legend wording.
- Footer: compact centered copyright/meta line on a subtle surface.

## Layout

- Body is a flex column; `main` grows.
- Content max width is `1400px` on desktop.
- Breakpoints follow Tailwind defaults: `sm 640px`, `md 768px`, `lg 1024px`.
- Filter bar moves from fixed bottom to floating top-center at `lg`.
- Station list moves from document flow to map overlay at `lg`.
- Leaflet zoom controls are rounded surface buttons with hairline borders and `shadow-float`.

## Motion

- `list-in`: entrance fade/translate for the desktop station panel.
- `item-in`: subtle entrance for list tickets.
- `marker-focus`: pulsing accent glow on the focused marker.
- Spinner rotation and `animate-pulse` for loading/skeleton states (`motion-safe` where appropriate).
- `prefers-reduced-motion: reduce` forces animations/transitions to near-zero and explicitly removes the focused-marker pulse.

## Accessibility

- Focus: global `:focus-visible` outline is 2px solid accent with 2px offset; overlay controls use `focus-visible:outline-offset-2`.
- Contrast: ink/ink-soft on surface, accent on soft fills and `on-accent` on accent fills meet readable contrast in both light and dark palettes; signal colors pair with text labels/deltas.
- Theme: the native selector is labelled in Spanish and includes visible state; `color-scheme` matches the active theme for native controls. Native dropdown options explicitly use surface/ink so they remain readable regardless of OS popup styling.
- Semantics: native buttons/selects/inputs with Spanish labels, `aria-busy`, `role="status"`, `role="alert"`, `aria-expanded`/`aria-controls` for the legend, `aria-current="true"` for the active station ticket, accessible marker titles and popup heading. The open-only filter is a native checkbox with a visible label, and filter/sort/share feedback is announced without duplicating the loading status. Non-color cues (glyph, star, text badges and left bar) carry the same meaning without relying on color alone.
- Reduced motion: respected globally and on the marker halo.
- Touch targets: primary controls and list ticket actions provide at least ~32–40px targets with spacing.

## Do's and Don'ts

- Do keep surfaces restrained: surface cards on canvas, hairline borders and soft shadows.
- Do use `accent` for primary actions/selection and reserve `signal-*` for map semantics and price deltas.
- Do use runtime semantic tokens for every new color (including `danger-soft` and `on-accent`) so light and dark themes adapt without extra classes.
- Do keep prices, deltas, schedules and counts in mono with tabular numerals.
- Do use Tailwind utilities in JSX; keep only shared tokens, base styles, keyframes and Leaflet overrides in `app/globals.css`.
- Do keep the legend clear of zoom, attribution, list and mobile nav controls.
- Don't hardcode literal palette colors or duplicate `dark:` utilities when a semantic token exists.
- Don't apply the dark map filter outside `.leaflet-tile-pane`; markers, popups and controls must keep app contrast.
- Don't reintroduce CSS Modules or `tailwind.config.js`; Tailwind v4 is configured CSS-first.
- Don't remove the Leaflet default-icon fix or responsive popup padding in `GasStationsMap`.
- Don't let Leaflet's default popup paragraph margins override Tailwind spacing utilities.
- Don't let decimal-comma API values reach `parseFloat` without replacing `,` with `.`.
- Don't animate without a reduced-motion fallback.
