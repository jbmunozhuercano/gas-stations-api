# Plan: Caché persistente y renderizado incremental

## Estado

Implementado en la rama `feat/004-tailwind-redesign`. Detalle de requisitos en `spec.md`. Depende de `004-tailwind-redesign`; interactúa con la feature 005 en preferencias/estado, pero no la requiere para funcionar.

## Dependencia

Parte de `003-rendering-performance` (vistas enriquecidas, memoización, viewport, carga diferida del mapa) y de los cambios de `004` (Tailwind, clustering, `averagePrice`, filtros). El follow-up AC-2 de 003 es el punto de partida de REQ-003/004.

## Architecture

### 1. Caché persistente en `stationCache.ts`

- Mantener el `Map<string, CacheEntry>` en memoria como primera capa; añadir capa `sessionStorage` con:
  - Prefijo `gasStationsCache:v1:`.
  - Entrada serializada:
    ```ts
    type PersistedEntry = {
      version: 1;
      regionCode: string;
      stations: Station[];
      expiresAt: number;
      lastAccessedAt: number;
    };
    ```
- Constantes: `MAX_PERSISTED_REGIONS = 3`, `STORAGE_PREFIX = 'gasStationsCache:v1:'`, TTL actual `STATIONS_CACHE_TTL_MS`.
- `getCachedStations(regionCode)`:
  1. Comprobar memoria y caducidad (si caduca, borrar memoria y storage).
  2. Si no hay memoria, `sessionStorage.getItem(prefix + regionCode)`, parsear con `try/catch`, validar forma/versión/región/expiración/array.
  3. Si es válida, actualizar `lastAccessedAt`, reescribir con captura de errores, hidratar memoria y devolver estaciones.
- `setCachedStations(regionCode, stations)`:
  1. Calcular `expiresAt = Date.now() + STATIONS_CACHE_TTL_MS`.
  2. Guardar en memoria.
  3. Purgar entradas caducadas del prefijo; si hay más de 3 comunidades, ordenar por `lastAccessedAt` y eliminar las más antiguas antes/después de insertar.
  4. Escribir la entrada; si `setItem` lanza `QuotaExceededError`, eliminar la entrada más antigua distinta de la actual y reintentar una vez; si sigue fallando, continuar solo con memoria.
- `clearStationsCache()` vacía el `Map` y recorre `sessionStorage` para eliminar solo claves con el prefijo versionado.
- Guardas `typeof window === 'undefined'` para SSR y tests.

### 2. Cargador único y precarga del mapa

- Crear `app/utils/mapLoader.ts`:
  ```ts
  export function createMapLoader(importMap = () => import('../components/GasStationsMap')) {
    let promise: Promise<typeof import('../components/GasStationsMap')> | null = null;
    return {
      load: () => (promise ??= importMap()),
      preload: () => { if (!shouldSkipPreload()) void load().catch(() => {}); },
    };
  }
  export const { load: loadGasStationsMap, preload: preloadGasStationsMap } = createMapLoader();
  ```
- En `page.tsx`, sustituir el loader inline de `next/dynamic` por `loadGasStationsMap` (con `.then((mod) => mod.default)` como ahora). El chunk de Leaflet sigue cargándose al montar el componente y el `ssr: false` se conserva.
- `preloadGasStationsMap()` comprueba `navigator.connection?.saveData`; si es `true`, no hace nada. Usa `requestIdleCallback` con timeout de respaldo (`setTimeout(..., 1000)`) si está disponible; si no, llama directamente.
- `Select` recibe opcionalmente `onSelectionIntent?: () => void` y lo invoca en `onFocus`, `onPointerDown` y `onKeyDown` (teclas de apertura/confirmación), solo si no está deshabilitado. `page.tsx` pasa `preloadGasStationsMap`; además, al seleccionar una comunidad en `handleRegionChange` se invoca `preloadGasStationsMap()` antes de iniciar la petición.
- Tests del loader con una función de import inyectada (resuelve una vez, cachea, errores silenciosos, skip `saveData`); test de `Select` para el callback de intención.

### 3. Parseo único de estaciones base

- Refactorizar `app/utils/stationView.ts`:
  ```ts
  type FuelPriceKey = 'Precio Gasoleo A' | 'Precio Gasoleo Premium' | 'Precio Gasolina 95 E5' | 'Precio Gasolina 98 E5';

  interface StationBaseView {
    station: Station;
    lat: number;
    lon: number;
    latLng: [number, number];
    prices: Record<FuelPriceKey, number>;
    priceTexts: Record<FuelPriceKey, string>;
  }

  interface StationView {
    station: Station;
    lat: number;
    lon: number;
    latLng: [number, number];
    priceValue: number;
    priceText: string;
  }
  ```
- Cachear el parseo por objeto `Station` en un `WeakMap<Station, ParsedStation>`: coordenadas una vez y los cuatro precios una vez. `buildStationBases(stations)` reutiliza el parseo cacheado si el array contiene los mismos objetos.
- `getFuelViews(baseViews, priceKey)`: usar un `WeakMap<StationBaseView[], Map<FuelPriceKey, StationView[]>>` para devolver el mismo array de vistas si no cambian las bases ni el combustible. No llama a `parseCoordinate`/`parsePrice`.
- Mantener `buildStationViews(stations, { priceKey })` como wrapper si algún test lo usa, pero sin `favorites`/`now`; actualizar tests a la nueva API. `isOpen`/`isFavorite` salen del tipo `StationView`.

### 4. Estado derivado separado en `page.tsx`

- Derivar en `useMemo` independientes:
  - `baseViews = buildStationBases(filteredStations)` (depende solo de `filteredStations`).
  - `stationViews = getFuelViews(baseViews, selectedFuel)` (depende de `baseViews` y `selectedFuel`; reutiliza caché).
  - `favoriteIds = new Set(favorites)` (depende de `favorites`).
  - `openById = buildOpenStatusMap(stationViews, referenceNow)` (depende de `stationViews` y `referenceNow`; solo cambia con el tick de 60 s).
- `buildOpenStatusMap(views, now)` recorre las vistas y usa `isStationOpen(view.station.Horario, now)` (que ya cachea horarios/reloj de Madrid) sin tocar coordenadas ni precios.
- Pasar a `StationList` y `GasStationsMap`: `stations={stationViews}`, `favoriteIds`, `openById` además de props actuales. Mantener props estables con `useCallback`/`useMemo`.
- `StationList`:
  - Ordenar usando `favoriteIds.has(id)` en lugar de `view.isFavorite`; al renderizar cada `StationListItem`, calcular `isFavorite`/`isOpen` desde el `Set`/`Map`.
  - El memo del item compara booleanos; al cambiar el reloj solo se re-renderizan los que cambian de estado abierto. La ordenación no se recalcula por `openById` (depende de `stations` y `favoriteIds`).
- `GasStationsMap`:
  - `visibleStations`/`clusters` solo dependen de vistas, viewport y foco; cambiar apertura/favoritos no re-clusteriza.
  - Cada `StationMarker` recibe `isFavorite={favoriteIds.has(id)}` y `isOpen={openById.get(id) ?? null}`; el icono se elige con `getMarkerColor(isOpen, view.priceValue, averagePrice)` y la caché de iconos por color se mantiene.
  - `StationCard` del popup recibe los booleanos de la estación enfocada; el resto de props no cambian.
- `averagePrice` y `center` siguen derivándose de `stationViews` sin cambios funcionales.

### 5. Tests y verificación

- `stationCache.test.ts`: añadir casos de persistencia, expiración en storage, JSON corrupto, versión/región incorrecta, límite de 3 con desalojo, cuota y limpieza de prefijos.
- `stationView.test.ts`: spies sobre `parseCoordinate`/`parsePrice`; construir bases una vez, cambiar los cuatro combustibles, cambiar favoritos y avanzar `now`; comprobar que los spies no aumentan.
- `StationList`/`GasStationsMap`/`page` tests: actualizar props y verificar que el tick no rompe orden/colores; test de `openById`/`favoriteIds` si se extraen helpers.
- `Select`/`mapLoader` tests para intención de precarga y caché idempotente.
- Navegador: recargar con `sessionStorage` poblado y comprobar 0 peticiones a `FiltroCCAA` y ausencia de spinner; comprobar en carga inicial que no hay petición del chunk de mapa antes de foco/selección y que tras foco/selección aparece una sola solicitud.

## Files to Modify

| File | Change |
|---|---|
| `app/utils/stationCache.ts`, `app/utils/__tests__/stationCache.test.ts` | Capa `sessionStorage`, validación, TTL, cuota, LRU 3 |
| `app/utils/mapLoader.ts` (nuevo), `app/utils/__tests__/mapLoader.test.ts` (nuevo) | Loader/precarga idempotente con `saveData` |
| `app/components/Select/index.tsx`, test | Callback de intención de selección |
| `app/utils/stationView.ts`, `app/utils/__tests__/stationView.test.ts` | `StationBaseView`, caché de parseo, `getFuelViews`, `buildOpenStatusMap` |
| `app/page.tsx`, `app/__tests__/page.test.tsx` | View base/fuel separadas, `favoriteIds`, `openById`, loader y precarga |
| `app/components/StationList/index.tsx`, test | Props `favoriteIds`/`openById`, orden y memo sin cambiar comportamiento |
| `app/components/GasStationsMap/index.tsx` | Props `favoriteIds`/`openById`, marcador con booleanos y clustering estable |
| `constitution/ROADMAP.md`, `features/003-rendering-performance/tasks.md` | Cerrar follow-up AC-2 y documentar caché persistente |

## Testing Strategy

- **Unitarios:** caché persistente (todos los casos de fallo/cuota/LRU), loader/precarga, helpers de vistas y `buildOpenStatusMap` con espías de parseo.
- **Componentes/página:** estabilidad de orden y colores al cambiar reloj/favoritos; carga inicial sin mapa; restauración desde `sessionStorage`.
- **Estática:** `npm test -- --run`, `npm run lint`, `npm run build`.
- **Navegador (Chromium headless):** recarga con caché (0 fetch de estaciones), primera carga sin chunk de Leaflet, precarga tras foco/selección, y comprobación de que no hay doble descarga.
- **Métricas:** registrar llamadas a `parseCoordinate`/`parsePrice` antes/después, tiempo de restauración desde `sessionStorage` y peticiones de red.
