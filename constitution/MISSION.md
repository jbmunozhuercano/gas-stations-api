# Mission

## Purpose

Gas Stations API is a public-facing web application that provides Spanish drivers with real-time access to fuel prices across all autonomous communities in Spain. The application transforms raw government data from the Ministerio de Industria, Comercio y Turismo into an intuitive, map-based interface that helps users find the cheapest fuel near them.

## Problem Statement

Fuel prices in Spain vary significantly between stations and regions. Drivers lack a unified, visual tool to compare prices geographically. The official government API provides raw data but no user-friendly interface.

## Solution

A single-page application that:

- Fetches daily fuel prices directly from the official government REST API (`energia.serviciosmin.gob.es`) in the browser
- Lazy-loads an interactive Leaflet map only after a community is selected (local marker assets, OpenStreetMap attribution, viewport-based marker rendering)
- Color-codes markers by price (green = below community average, yellow = average, red = above average, gray = closed); stations with unknown schedule keep their price color
- Filters by autonomous community and municipality, with accent-insensitive search across municipality, brand (`Rótulo`) and postal code
- Shows open/closed status based on parsing the `Horario` field in `Europe/Madrid`, including schedules crossing midnight
- Centers on user GPS location, finds nearby stations within 3 km and sorts/filters by distance
- Marks favorite stations in the list and map popup, persisted in `localStorage`
- Keeps filter controls usable on mobile when the virtual keyboard is open

## Target Users

- Spanish drivers looking for the cheapest fuel
- Travelers navigating unfamiliar regions
- Cost-conscious consumers comparing fuel types (Gasolina 95, 98, Gasóleo A, Gasóleo Premium)

## Constraints

- All data is sourced from the official ministry API (`energia.serviciosmin.gob.es`); the API only responds to Spanish IPs, so requests must come from the browser (never a Vercel/server proxy)
- The ministry API returns numbers (coordinates and prices) with comma decimal separators; these must be normalized before parsing
- UI is in Spanish (`lang="es"`)
- No authentication required — fully public
- No backend, database or API routes — all data fetched at runtime from the government API
- Deployed on Vercel with zero-config
- Supports mobile, tablet and desktop viewports; accessibility and reduced-motion preferences are part of the baseline

## Success Criteria

- Users can find the cheapest station within their area in under 30 seconds
- Initial load does not fetch Leaflet/map tiles before a community is selected; route `/` First Load JS stays around 540 kB (uncompressed, `route-bundle-stats.json`) at v2.6.1
- Map interaction remains responsive with large communities (marker count limited to the viewport; ~87 mounted markers at zoom 11 over Andalucía)
- Application works on mobile, tablet, and desktop viewports, including keyboard navigation and screen-reader labels
- Tests, lint and production build pass before merge
