# Tech Stack

## Core

| Technology | Version | Purpose |
|---|---|---|
| Next.js | 16.2.9 | App Router, client SPA shell, dynamic imports, build |
| React | 19.2.7 | UI components, hooks and state |
| TypeScript | 5 | Type safety across the codebase |

## Styling

| Technology | Purpose |
|---|---|
| CSS Modules | Scoped component styles (no Tailwind) |
| `app/globals.css` | Design tokens and base styles |
| DESIGN.md | Design system reference (Urban Explorer theme) |
| Native CSS animations | Transitions with `prefers-reduced-motion` support |

## Mapping

| Technology | Version | Purpose |
|---|---|---|
| Leaflet | ^1.9.4 | Core map rendering |
| react-leaflet | ^5.0.0 | React bindings for Leaflet |
| Local assets (`public/leaflet/`) | Repository files | Marker icons/shadows served without external CDNs |

Leaflet and `GasStationsMap` are loaded with `next/dynamic(..., { ssr: false })` only after a community is selected.

## Icons & Utilities

| Technology | Purpose |
|---|---|
| Inline SVG | Icons in location/clear/prefooter/heart/list controls (no icon library) |
| Native browser APIs | `AbortController`, `Intl.DateTimeFormat`, `visualViewport`, `localStorage` |
| `app/hooks/useDebouncedCallback.ts` | Debounce with cancellation (no lodash) |

`motion`, `@fortawesome/*`, `lodash` and `@types/lodash` were removed in feature 003.

## Testing

| Technology | Version | Purpose |
|---|---|---|
| Vitest | ^4.1.8 | Test runner |
| React Testing Library | ^16.3.2 | Component testing |
| @testing-library/jest-dom | ^6.9.1 | DOM assertions |
| @testing-library/user-event | ^14.6.1 | User interaction simulation |
| jsdom | ^29.1.1 | DOM environment for tests |
| @vitest/coverage-v8 | ^4.1.8 | Code coverage |
| @vitest/ui | ^4.1.8 | Test UI |
| msw | ^2.14.6 | HTTP mocking dependency (available; tests currently stub with `vi`) |
| @vitejs/plugin-react | ^6.0.2 | React transform for Vitest |

## Linting

| Technology | Purpose |
|---|---|
| ESLint 9 | Code quality |
| eslint-config-next | Next.js-specific rules |

## Build & Deploy

| Technology | Purpose |
|---|---|
| Vercel | Hosting and deployment |
| Turbopack | Dev server bundling (default in Next.js 16) |

## Data Source

| API | Purpose |
|---|---|
| `energia.serviciosmin.gob.es` | Spanish government fuel prices REST API (communities, municipalities, stations) |

Base URL and URL builders live in `app/constants/ministryApi.ts`. The browser calls the API directly; there are no API routes or server proxies.

## Key Decisions

- **No database** — All data fetched at runtime from the government API
- **No backend/API routes/proxy** — The ministry API is geo-blocked to Spanish IPs (Vercel/datacenter IPs time out) and allows CORS (`Access-Control-Allow-Origin: *`), so requests must originate in the browser
- **Comma decimals** — API coordinates and prices arrive with `,` decimal separators and are normalized before `parseFloat`
- **No Tailwind** — CSS Modules chosen for scoped, maintainable styles
- **No state library** — React `useState`/`useMemo` sufficient for current complexity
- **No authentication** — Public data, no user accounts needed
- **No animation/icon/utility libraries** — CSS animations, inline SVG and small local hooks replace `motion`, FontAwesome and lodash
- **Client-side cache** — 10-minute in-memory cache per community; requests abort on community change/unmount with 10 s timeout
- **Leaflet SSR disabled** — Required in Next.js; icon fix and local default-icon paths live in `GasStationsMap`
