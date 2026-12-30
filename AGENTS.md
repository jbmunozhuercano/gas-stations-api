# Agent Instructions

## Project

Next.js 16 (App Router) + React 19 + TypeScript. Displays Spanish gas station prices from a government API (`energia.serviciosmin.gob.es`). Deployed on Vercel. UI is in Spanish (`lang="es"`).

## Commands

```bash
npm run dev          # Dev server (Turbopack is default in v16)
npm run build        # Production build (use to verify changes)
npm run start        # Production server
npm run lint         # ESLint (eslint-config-next flat config)
npm test             # Run tests in watch mode (Vitest)
npm run test:ui      # Run tests with UI
npm run test:coverage # Run tests with coverage report
```

Testing framework: **Vitest** with **React Testing Library**. Test files are in `__tests__/` directories alongside the code they test.

## Architecture

- **App Router** — all routes under `app/`. No `pages/` directory.
- **Data fetching** — the browser calls the ministry API directly (CORS `Access-Control-Allow-Origin: *`). Base URL and URL builders live in `app/constants/ministryApi.ts`. There are no API proxy routes.
- **Single page** — `app/page.tsx` is the entire client-side app (`'use client'`).
- **Station data cache** — `app/utils/stationCache.ts` keeps a 10-minute in-memory cache backed by `sessionStorage` (`gasStationsCache:v1:` prefix, max 3 regions, LRU/quota-safe). Station views are derived incrementally: `buildStationBases` caches per-`Station` coordinates and all fuel prices; `getFuelViews` caches per base array/fuel; `buildOpenStatusMap` handles clock ticks separately.
- **Map loader** — `app/utils/mapLoader.ts` is the shared idempotent Leaflet dynamic import/preload loader. Preload only on user intent/focus/selection, never on initial load; respects `saveData`.
- **Leaflet map** — `GasStationsMap` is dynamically imported with `ssr: false` (required for Leaflet in Next.js).
- **Path alias** — `@/*` maps to the project root.

## Key Gotchas

- **Leaflet icon fix** — `GasStationsMap/index.tsx` deletes `L.Icon.Default.prototype._getIconUrl` to fix broken default icons in webpack/Next.js. Do not remove this.
- **Comma decimal separator** — The external API returns coordinates and prices with commas as decimal separators (e.g. `"39,4699"`). Always `.replace(',', '.')` before `parseFloat()`.
- **Ministry geo-block** — `energia.serviciosmin.gob.es` only responds to Spanish IPs; foreign/datacenter IPs (including Vercel's servers) get connection timeouts. Always fetch from the browser, never proxy through a server.
- **No env files** — No `.env` required. All data is fetched from public APIs at runtime.
- **Opening hours** — `app/utils/stationHours.ts` parses `Horario` field to determine open/closed status. Uses `Europe/Madrid` timezone. Handles midnight-crossing schedules (e.g. `06:00-02:00`). Stations with unknown/empty `Horario` keep price-based pin color.

## Conventions

- Components: one folder per component in `app/components/`, each with `index.tsx` and CSS module.
- CSS modules for all styling (no Tailwind, no global utility classes).
- No monorepo — single package only.
- No CI/CD config, no pre-commit hooks.

## Design System

For colors, typography, components, and layout rules, refer to [DESIGN.md](./DESIGN.md).

## Skills

Located in `.agents/skills/`. Load with the skill tool when a task matches.

| Skill | Use when... |
|-------|-------------|
| `react-best-practices` | Writing, reviewing, or refactoring React/Next.js code. Covers waterfalls, bundle size, re-renders, rendering perf, JS perf, advanced patterns. |
| `next-best-practices` | Working with Next.js App Router: file conventions, RSC boundaries, async patterns, route handlers, metadata, images, fonts, bundling. |
| `composition-patterns` | Refactoring components with boolean prop proliferation, building compound components, designing flexible component APIs. |
| `accessibility` | Improving a11y: keyboard nav, screen reader support, WCAG compliance, color contrast, focus management. |
| `seo` | Optimizing meta tags, structured data, sitemaps, crawlability, on-page SEO. |
| `frontend-design` | Building distinctive UI that avoids generic AI aesthetics. Design thinking, typography, motion, spatial composition. |
| `nodejs-backend-patterns` | Building Node.js backend services (Express/Fastify), not directly used here but available for API route patterns. |
| `nodejs-best-practices` | Node.js architecture decisions, async patterns, security, validation. |
| `typescript-advanced-types` | Complex type logic: generics, conditional types, mapped types, type-safe API clients. |
| `next-upgrade` | Upgrading Next.js versions with official migration guides and codemods. |
| `next-cache-components` | Next.js 16+ cache components, PPR, `use cache` directive, cacheLife, cacheTag. |
