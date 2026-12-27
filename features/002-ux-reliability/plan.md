# Plan: UX y fiabilidad de búsqueda

## Estado

Implementado y mergeado en `main` (v2.6.0). Este documento conserva el diseño original de 002; 003 sustituyó FontAwesome, `motion` y el debounce de lodash, añadió vista de favoritos en escritorio, límite de lista y carga diferida/optimizada del mapa.

## Architecture

### Utilidades nuevas

- `app/utils/search.ts`: `normalizeSearchText(text)` (minúsculas, sin diacríticos, `ñ`→`n`, trim) y `matchesStation(station, term)` (municipio, rótulo o C.P.).
- `app/utils/formatSchedule.ts`: `splitSchedule(horario)` devuelve líneas limpias separadas por `;`.
- `app/utils/stationCache.ts`: caché en memoria por CCAA con TTL de 10 minutos (`getCachedStations`, `setCachedStations`, `clearStationsCache`, `STATIONS_CACHE_TTL_MS`).
- `app/utils/communities.ts`: carga deduplicada y cacheada de comunidades con timeout de 10 s (`loadCommunities`, `clearCommunitiesCache`).

### Flujo de datos en `app/page.tsx`

- `handleRegionChange` resetea búsqueda/ubicación/errores y actualiza `regionCode`; se pasa a `Select`.
- Efecto de carga dependiente de `[regionCode, retryToken]`: usa caché si existe; si no, `AbortController` + timeout de 10 s; `finally` no pisa el estado de una petición más reciente.
- `handleRetry` incrementa `retryToken`.
- La geolocalización se desacopla de `useLocation`: `useLocation` solo pasa a `true` cuando llegan coordenadas (`locationRequested && latitude && longitude`). Un fallo deja el botón habilitado.
- Se elimina el `scrollIntoView` de `handleInputChange`; en `handleStationClick` el timer se guarda en un ref y se limpia al desmontar.
- `filteredStations` usa `matchesStation` y normalización.
- Nuevos renders condicionales: error con retry, indicador de carga, estado vacío con acción.

### Componentes

- `InputField`: sin regex ni `trim()`; añade `maxLength={80}`, `enterKeyHint="search"`, `aria-describedby` no necesario.
- `LocationButton`: sin FontAwesome en este bloque (se mantiene), pero añade spinner visible y `aria-busy`; label móvil visible cuando carga.
- `Select`: estados `loading | ready | error`, opción placeholder contextual, botón de reintento accesible cuando falla.
- `StationCard`: render de horario con `splitSchedule`, enlace Google Maps siempre activo, etiqueta `span` en vez de `h5`, tildes.
- `StationList`: item con botón principal (`styles.itemMain`) y botón corazón hermano; horario con `splitSchedule`.
- `LocationInfo`: pluralización.

## Files to Modify

| File | Change |
|---|---|
| `app/utils/search.ts` | **New** — normalización y filtro |
| `app/utils/formatSchedule.ts` | **New** — separar horario |
| `app/utils/stationCache.ts` | **New** — caché estaciones |
| `app/utils/communities.ts` | **New** — fetch/caché comunidades |
| `app/utils/__tests__/{search,formatSchedule,stationCache,communities}.test.ts` | **New** tests |
| `app/components/InputField/*` | Quitar regex/trim; tests actualizados |
| `app/components/InputField/__tests__/InputField.test.tsx` | Actualizar expectativas y añadir espacios/apóstrofo |
| `app/page.tsx` | Fetch abort/caché/retry, geolocalización, scroll, estados |
| `app/page.module.css` | Estilos loading/empty/retry/error flexible |
| `app/components/Select/*` | Estados y reintento; tests |
| `app/components/LocationButton/index.tsx` + CSS | Spinner/estado carga móvil |
| `app/hooks/useGeolocation.ts` + test | Opciones timeout/precisión; test |
| `app/components/StationCard/*` + test | Horario JSX, Maps siempre, tildes |
| `app/components/StationList/index.tsx` + CSS | Item accesible, horario JSX |
| `app/components/LocationInfo/index.tsx` | Pluralización |
| `app/layout.tsx` | `preconnect` ministerio |

## Testing Strategy

- Unitarias para utilidades (normalización, C.P./rótulo, caché TTL, fetch comunidades y reintento).
- Componentes: InputField, Select (loading/error/retry), StationCard (cerrada abre Maps, horario JSX, tilde), StationList (botón principal y corazón hermano, sin anidamiento), useGeolocation (opciones).
- Verificación global: `npm test -- --run`, `npm run lint`, `npm run build`.
