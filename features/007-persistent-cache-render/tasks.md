# Tasks: Caché persistente y renderizado incremental

> Estado: implementado y verificado en la rama `feat/004-tailwind-redesign` (pendiente de merge/release).
> Verificación: `npm test -- --run` (31 archivos, 219 tests), `npm run lint` (0 errores; warning preexistente en `coverage/block-navigation.js`), `npm run build` y comprobación en navegador con `agent-browser`.

## Lote 1 — Caché persistente por comunidad (Tasks 1-3)

### Task 1: Esquema versionado y validación de `sessionStorage`
**Files:** `app/utils/stationCache.ts`, `app/utils/__tests__/stationCache.test.ts`.
- [x] Definir prefijo `gasStationsCache:v1:`, forma `PersistedEntry` y límite `MAX_PERSISTED_REGIONS = 3`.
- [x] Implementar lectura segura con guardas de SSR, `try/catch`, validación de versión/región/expiración/array y borrado de entradas inválidas o caducadas.
- [x] Implementar hidratación de memoria desde `sessionStorage` cuando no haya entrada en memoria.

### Task 2: Escritura con LRU, cuota y limpieza
**Files:** `app/utils/stationCache.ts`, `app/utils/__tests__/stationCache.test.ts`.
- [x] Al escribir, guardar en memoria y `sessionStorage`, actualizar `lastAccessedAt` y purgar caducadas.
- [x] Respetar el máximo de 3 comunidades desalojando la menos recientemente usada.
- [x] Capturar errores de cuota: evictar la más antigua y reintentar una vez; si falla, continuar solo en memoria.
- [x] Hacer que `clearStationsCache` limpie memoria y solo las claves con el prefijo versionado.
- [x] Tests de persistencia, expiración, JSON corrupto, versión/región incorrecta, LRU, cuota y limpieza selectiva.

### Task 3: Integración de la caché con la carga de estaciones
**Files:** `app/page.tsx`, `app/__tests__/page.test.tsx`.
- [x] Verificar que seleccionar comunidad escribe la caché y que una recarga simulada con `sessionStorage` restaura estaciones sin `fetch` y sin estado `loading`.
- [x] Cubrir en test que un fallo de `sessionStorage` no impide el fetch ni la lista.
- [x] Mantener el comportamiento de reintento/`clearStationsCache` existente.

## Lote 2 — Precarga del chunk del mapa (Tasks 4-5)

### Task 4: Cargador único e idempotente
**Files:** `app/utils/mapLoader.ts` (nuevo), `app/utils/__tests__/mapLoader.test.ts` (nuevo), `app/page.tsx`.
- [x] Crear `createMapLoader(importMap)` testeable con promesa cacheada y `load`/`preload`; `preload` silencia errores y omite si `navigator.connection?.saveData`.
- [x] Usar `requestIdleCallback` con timeout de respaldo al precargar.
- [x] Sustituir el loader inline de `next/dynamic` en `page.tsx` por el cargador compartido manteniendo `ssr: false`.
- [x] Tests: importación una sola vez, error silencioso, skip por `saveData`, fallback sin `requestIdleCallback`.

### Task 5: Disparadores de precarga por intención
**Files:** `app/components/Select/index.tsx`, `app/components/Select/__tests__/Select.test.tsx`, `app/page.tsx`.
- [x] Añadir callback opcional `onSelectionIntent` a `Select` y dispararlo en `focus`, `pointerdown` y teclas de apertura/confirmación solo cuando no esté deshabilitado.
- [x] Pasar `preloadGasStationsMap` desde `page.tsx` y llamarlo también en `handleRegionChange` cuando se selecciona comunidad.
- [x] No disparar la precarga en el montaje inicial sin interacción; test que verifica que no se llama antes de foco/selección y que se llama en la primera interacción.

## Lote 3 — Vistas base reutilizables y estado derivado (Tasks 6-8)

### Task 6: Separar `StationBaseView` y `StationView`
**Files:** `app/utils/stationView.ts`, `app/utils/__tests__/stationView.test.ts`, consumidores que importen la API antigua.
- [x] Crear `StationBaseView` con estación, coordenadas, `latLng`, precios/textos de los cuatro combustibles.
- [x] Cachear el parseo por objeto `Station` con `WeakMap` para ejecutar `parseCoordinate` una vez y `parsePrice` una vez por combustible.
- [x] Implementar `getFuelViews(baseViews, priceKey)` con caché por array base y combustible; mantener el wrapper mínimo `buildStationViews` sin favoritos/reloj si hace falta compatibilidad temporal.
- [x] Actualizar tests existentes y añadir tests con espías de `parseCoordinate`/`parsePrice`: cambiar entre los cuatro combustibles no incrementa llamadas.

### Task 7: Separar apertura y favoritos del array de vistas
**Files:** `app/utils/stationView.ts`, `app/page.tsx`, `app/components/StationList/index.tsx`, `app/components/GasStationsMap/index.tsx`, tests de componentes/página.
- [x] Implementar `buildOpenStatusMap(views, now)` usando `isStationOpen` sin parsear coordenadas/precios.
- [x] En `page.tsx`, derivar `baseViews`, `stationViews`, `favoriteIds` (`Set`) y `openById` (`Map`) en `useMemo` independientes y pasarlos a mapa/lista.
- [x] Actualizar `StationList`: ordenar con `favoriteIds`, pasar a cada item `isFavorite`/`isOpen` desde `Set`/`Map` y no recalcular orden por el tick.
- [x] Actualizar `GasStationsMap`: marcador recibe booleanos desde `favoriteIds`/`openById`, icono con `getMarkerColor`; `visibleStations` y `clusters` no dependen de apertura/favoritos.
- [x] Actualizar `StationCard` del popup para recibir los booleanos derivados de la estación enfocada.
- [x] Actualizar tests de `StationList`/página y conservar orden favoritos primero + precio ascendente y los cuatro colores de marcador.

### Task 8: Tests de la AC-2 estricta
**Files:** `app/utils/__tests__/stationView.test.ts`, `app/__tests__/page.test.tsx` o tests de componentes.
- [x] Test con espías: construir bases una vez y luego cambiar combustible, favoritos y avanzar `now` no incrementa llamadas a `parseCoordinate`/`parsePrice`.
- [x] Test de que el tick de 60 s solo cambia `openById` y no reconstruye `baseViews`/`stationViews`.
- [x] Test de que cambiar favoritos no altera las vistas de precio ni dispara parseo.
- [x] Verificar que `StationList` y `GasStationsMap` conservan su memoización y que solo reciben props estables cuando corresponde.

## Lote 4 — Verificación y documentación (Tasks 9-10)

### Task 9: Documentación y cierre de follow-up de 003
**Files:** `constitution/ROADMAP.md`, `features/003-rendering-performance/tasks.md`, `DESIGN.md` si aplica.
- [x] Actualizar ROADMAP: caché persistente en `sessionStorage`, precarga del mapa y optimización de vistas.
- [x] Marcar en los follow-ups de `003-rendering-performance` la AC-2 estricta como resuelta por la feature 007 (con referencia).
- [x] Documentar cualquier cambio de API interna (`StationBaseView`, `favoriteIds`, `openById`) en la documentación de arquitectura si existe.

### Task 10: Verificación final y métricas
- [x] Ejecutar `npm test -- --run`, `npm run lint` y `npm run build`.
- [x] Medir y registrar llamadas a `parseCoordinate`/`parsePrice` antes/después de cambiar combustible, favoritos y reloj.
- [x] Verificar en navegador con `sessionStorage` poblado: recarga sin petición `FiltroCCAA` ni spinner; primera carga sin chunk de Leaflet; precarga única tras foco/selección; ausencia de doble descarga.
- [x] Registrar tiempo de restauración desde `sessionStorage` frente a fetch y revisar que no hay errores de consola.

## Follow-ups

- [ ] Evaluar IndexedDB si en el futuro se necesita persistir más de 3 comunidades o datos de mayor tamaño.
- [ ] Medir el impacto real en dispositivos de gama baja y con red lenta antes de considerar ampliar el TTL.
- [ ] Confirmar que release-please incluye la feature y que no colisiona con la caché de preferencias de la feature 005.
