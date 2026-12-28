# Ruta Editorial

## Overview

A warm, editorial design system inspired by Spanish road bulletins, service-station signage and printed route atlases. Ruta Editorial pairs a paper-and-ink palette with high-contrast display typography, monospaced data labels, hard offset shadows and road-marking stripes. The interface remains map-first and data-dense, but presents fuel prices like a crisp printed road guide rather than a generic dashboard.

The visual language is intentionally flat and tactile: no gradients on UI surfaces, no blurred shadows and no rounded cards. Depth comes from solid ink borders and hard offset shadows (`shadow-brutal*`), while the atlas grid and coloured pin markers keep the map legible.

## Colors

All tokens live in `app/globals.css` inside `@theme inline` and are consumed as Tailwind utilities (`bg-paper`, `text-ink`, `border-flame`, `shadow-brutal`, etc.).

### Surfaces & Ink

- **Paper** (`paper` `#f4efe3`): page background, cards, popups, light button surfaces.
- **Paper Soft** (`paper-soft` `#fbf8f0`): form controls, station list tickets.
- **Paper Deep** (`paper-deep` `#e7ddc9`): SEO/prefooter band, mobile filter bar tint.
- **Ink** (`ink` `#151813`): header/footer backgrounds, primary text, all borders, hard shadows.
- **Ink Soft** (`ink-soft` `#3f453b`): long-form body copy and map attribution.
- **Ink Muted** (`ink-muted` `#697062`): captions, schedule text, placeholder copy, inactive icons.

### Accents

- **Flame** (`flame` `#ef5a28`): primary accent — headline highlights, icons, focus rings, open/active borders, favourite state.
- **Flame Dark** (`flame-dark` `#bd3d12`): small accent text on light surfaces (eyebrows, attribution links) where extra contrast is needed.
- **Citrus** (`citrus` `#d8f36a`): price badges, selection/hover highlights, compass disc, active labels.
- **Sage** (`sage` `#dce5cd`): map placeholder surface, desktop station-list panel, map background while tiles load.
- **Sage Deep** (`sage-deep` `#8fa07a`): secondary green accent for borders/icons.

### Map Signals

- **Signal Green** (`signal-green` `#2f7d4a`): marker below average price.
- **Signal Yellow** (`signal-yellow` `#d9a51f`): marker at average price.
- **Signal Red** (`signal-red` `#cf3f2f`): marker above average price; error alert background.
- **Signal Grey** (`signal-grey` `#7e877b`): marker for closed stations (when opening hours are known).

Marker SVGs (`public/leaflet/marker-{green,yellow,red,grey}.svg`) use the signal fill, `#151813` outline and `#f4efe3` inner dot.

## Typography

Fonts are loaded with `next/font/google` in `app/layout.tsx` (`display: 'swap'`, `latin` subset):

- **Display**: Bricolage Grotesque (`--font-bricolage`, weights 400/600/700/800) — uppercase headlines, section titles, station names, prices in list cards.
- **Body**: Instrument Sans (`--font-instrument`, weights 400/500/600/700) — paragraphs, form labels, map popups, SEO copy.
- **Mono**: DM Mono (`--font-dm-mono`, weights 400/500) — eyebrows, metadata, buttons, selects, prices, captions, attribution.

Type scale (base `1rem = 16px`, `18px` from `768px` up):

- **Hero**: Bricolage Grotesque 2rem/0.95 (mobile 1.35rem, sm 1.75rem), weight 800, uppercase, tracking -0.035em.
- **Section Title**: Bricolage Grotesque 1.85rem/0.95 (sm 2.5rem), weight 800, uppercase, tracking -0.04em.
- **Card / Station Title**: Bricolage Grotesque 0.9rem/1.05–1.1, weight 700–800, uppercase.
- **Body**: Instrument Sans 0.95rem–1rem/1.6–1.75, weight 400.
- **Form Control / Button**: DM Mono 0.68rem (lg 0.72rem), weight 500, uppercase, tracking 0.02em–0.1em.
- **Meta / Caption**: DM Mono 0.54rem–0.68rem, uppercase, tracking 0.08em–0.24em.

## Elevation

Elevation is expressed with hard, unblurred ink shadows offset down-right:

- `shadow-brutal-sm`: `2px 2px 0 0 #151813` — form controls, badges, small buttons, tags, station tickets.
- `shadow-brutal`: `4px 4px 0 0 #151813` — map frame, filter bar, popups, toasts, errors, desktop station panel.
- `shadow-brutal-lg`: `7px 7px 0 0 #151813` — hero placeholder card and primary empty/placeholder focal cards.

No `box-shadow` blur is used for UI surfaces. Leaflet controls use a 3px hard shadow; popups use a 5px hard shadow.

## Components

### Header

Full-width ink block with a 2px ink bottom border and a 6px `bg-road-bands` stripe (flame/paper/citrus/ink repeating road segments). Left: flame square icon with a citrus offset shadow, mono eyebrow `BOLETÍN DE RUTA · ESPAÑA`, and display H1 with flame/citrus highlights. Right: bordered date stamp with pulsing citrus dot. Content width capped at 1500px.

### Map Frame & Placeholder

Map container: `h-[54svh] min-h-[380px]` on mobile, `500px` from `sm`, `clamp(620px, 76vh, 820px)` with `min-h-[620px]` from `lg`; 2px ink border and `shadow-brutal` from `lg`. On desktop the frame sits inside a `calc(100%-2.5rem)` max-width 1500px row.

Before a community is selected, the placeholder uses sage background, `bg-atlas-grid` (30px grid), oversized decorative rings, a circular citrus compass badge (`N`), a small `Ruta ES · 01` tag and a centered paper card with flame eyebrow, display headline (`TU PRÓXIMA PARADA` with citrus highlight) and instruction copy.

### Filter Bar

Mobile: fixed bottom (`bottom: var(--keyboard-inset, 0px)`), full width, 2px ink top border, translucent `paper-deep/95` with backdrop blur; wraps into rows of two controls plus a full-width clear button. Desktop (`lg`): absolutely positioned at top center of the map (`top-7`), paper/95 backdrop, 2px ink border, `shadow-brutal`, single row with 8px gaps.

- Controls: height 42px (46px desktop), 2px ink border, mono uppercase text, 2px hard shadow.
- Selects: `paper-soft` background, hover `citrus`, custom chevron via the `select-chevron` utility, `pe-8 ps-3` padding.
- Input: same surface, `240px` wide on desktop; placeholder `Municipio, estación o C.P.` and accessible label `Buscar por municipio, estación o código postal`. When it has text and is enabled, shows a 32px inline «X» clear button (`Limpiar búsqueda`) that clears only the search, keeping community, fuel, favorites and loaded stations.
- Location button: ink background, paper text/icon; hover flame; disabled reduces opacity to 50% and blocks cursor.
- Clear button: `paper-soft` with inline eraser SVG and visible `Limpiar` label at all breakpoints; clears all selections including the remembered community.
- Disabled controls use `opacity-50` and `cursor-not-allowed` until a community is chosen.

### Shared State, Preferences & Quick Communities

- The view is shareable through `ccaa`, `q` and `fuel` query parameters (`history.replaceState`, preserving unrelated params/hash; never serializes coordinates or geolocation).
- URL values take precedence over versioned `localStorage` preferences (`gasStationsPreferences`) for last community and fuel; clearing all selections removes the remembered community but keeps the preferred fuel.
- In the initial placeholder, a «Comunidades frecuentes» section shows native chip buttons for Madrid, Cataluña, Andalucía and Comunitat/Comunidad Valenciana resolved against the real communities catalog. Chips are hidden while loading, on catalog failure, and after a community is selected.

### Station List & Tickets

- Mobile: flows below the map; bottom padding accounts for `--nav-h` so the fixed filter bar never hides the last item.
- Desktop: absolute overlay on the map's right edge (`right-7`, top offset `calc(var(--nav-h) + 2.25rem)`), width 366px, sage background, 2px ink border, `shadow-brutal`, internal scroll up to `calc(100% - var(--nav-h) - 6rem)`.
- Ticket item: `paper-soft` card, 2px ink border, `shadow-brutal`, hover lift `-2px`; favourite square button on the left (flame when active); station name in display bold, schedule in mono caption; price badge in citrus with mono text (dashed muted `N/D` when missing). Closed stations get a small flame `Cerrada` label.
- "Ver más gasolineras" button: ink background, paper text, full width, hover flame.
- Scroll hint: sticky bottom gradient with bouncing arrow (CSS animation).

### Map Popup

Leaflet popup restyled to match tickets: 286px wrapper, `paper` surface, 2px ink border, 5px hard ink shadow, square corners; 256px content with 14px margin; close button is a 26px citrus square with ink border and hover flame. Popup content is `StationCard`: display station name, monospace/label definition list with dashed ink dividers, optional closed badge, favourite button, and a full-width ink "Google Maps" action link with external arrow.

`autoPanPaddingTopLeft` is responsive: `112px` top padding on desktop (`≥1024px`) so popups never sit under the floating filter bar; `16px` on mobile. This is configured in `GasStationsMap` constants `DESKTOP_POPUP_PADDING` / `MOBILE_POPUP_PADDING`.

### Location Info Toast

Floating ink panel (`paper` text) with 2px ink border and `shadow-brutal`; fixed above the mobile filter bar on small screens, absolutely bottom-centered on desktop. Counts and average price are mint/citrus mono highlights. Auto-hides after 5 seconds.

### Loading, Empty & Error States

- Loading: centered paper panel with 2px ink border and hard shadow; pulsing flame dot; mono uppercase copy. `aria-busy` on map row and `role="status"`.
- Empty: centered paper panel with contextual message and citrus action button; `role="status"`.
- Error: `signal-red` alert strip near the top with paper text and bordered retry button; `role="alert"`.
- Reduced motion disables the pulse and entrance animations.

### Prefooter (SEO Guide) & Footer

Prefooter: `paper-deep` background with atlas grid and 2px ink top border; citrus `GUÍA DE CARRETERA` tag with flame square; display section title with flame inline SVGs; body copy in Instrument Sans; marker legend in bordered paper-soft cards. Footer: ink background, top border, small road-band stripe, centered mono copyright in paper/80.

## Layout

- Body is a flex column; `main` grows; content width capped at 1500px.
- Breakpoints follow Tailwind defaults: `sm 640px`, `md 768px`, `lg 1024px`. Root font size is 16px, scaling to 18px at `768px`.
- Filter bar moves from fixed bottom (mobile/tablet) to floating top-center (desktop) at `1024px`.
- Station list moves from document flow (mobile/tablet) to map overlay (desktop) at `1024px`.
- Leaflet controls (`+`/`−`) are styled as square paper buttons with ink borders and hard shadow.
- The map row has `scroll-margin` behavior via `scrollIntoView` on station selection; the nav is positioned inside the map row on desktop and fixed on mobile.

## Border Radius

- **0px**: all cards, buttons, inputs, selects, map frame, popups, tickets, filter bar and footer elements — sharp corners are core to the printed bulletin look.
- **9999px**: only status dots, decorative rings, the compass badge and pulsing indicators.

## Backgrounds & Texture

- **Body**: paper base with a subtle 7px radial ink dot grid (`radial-gradient` at 8% ink).
- **Atlas grid** (`bg-atlas-grid`): 30px linear grid of 7% ink lines used behind the map placeholder and SEO section.
- **Road bands** (`bg-road-bands`): 40px repeating horizontal stripe pattern in flame, paper, citrus and ink; used as a thin header/base accent and in the footer.
- No bitmap background images are used by the UI; map tiles come from OpenStreetMap via Leaflet.

## Motion

- `list-in`: entrance translateY(18px) + fade for the desktop station panel.
- `item-in`: subtle translateY/opacity entrance for list tickets.
- `road-pulse`: opacity/scale pulse for loading dots and status indicators.
- Hover transitions on controls/cards are short (150ms) and colour/transform based.
- `@media (prefers-reduced-motion: reduce)` sets `scroll-behavior: auto` and forces animations/transitions to near-zero duration; `motion-safe:` variants gate keyframe utilities.

## Accessibility

- **Focus**: global `:focus-visible` outline is 3px solid flame with 3px offset; form controls also declare flame focus outlines. Popup close button and station actions are keyboard reachable.
- **Contrast**: ink on paper and paper on ink exceed WCAG AA; small accent text on paper uses `flame-dark`; muted mono captions use `ink-muted` on paper-soft/paper.
- **Semantics**: native buttons/selects/inputs with Spanish `aria-label`s, `aria-busy`, `role="status"`, `role="alert"`, map marker `title`/`alt`, and visible labels/text for icon controls (clear button includes text).
- **Reduced motion**: respected globally.
- **Touch targets**: controls are 42px (mobile) / 46px (desktop); list favourite buttons are 32px with surrounding padding in the ticket.

## Do's and Don'ts

- Do keep surfaces flat: 2px ink borders plus hard offset shadows, never blurred drop shadows.
- Do use `paper`/`paper-soft` for content surfaces and `ink` for header/footer/emphasis contrast.
- Do reserve `citrus` for price badges, active highlights and small tags; use `flame` for primary actions and accents.
- Do keep data (prices, schedules, coordinates, counts) in DM Mono uppercase where appropriate.
- Do use Tailwind utilities directly in JSX; put only shared tokens, custom utilities (`bg-atlas-grid`, `bg-road-bands`, `select-chevron`), base styles, keyframes and Leaflet overrides in `app/globals.css`.
- Don't reintroduce CSS Modules or `tailwind.config.js` — Tailwind v4 is configured CSS-first in `app/globals.css`.
- Don't remove the Leaflet default-icon fix or the responsive popup padding in `GasStationsMap`.
- Don't place elements above the mobile filter bar without accounting for `--keyboard-inset` and `--nav-h`.
- Don't use border radius on panels/buttons; only circular dots, rings and the compass badge remain round.
- Don't animate without a reduced-motion fallback.
