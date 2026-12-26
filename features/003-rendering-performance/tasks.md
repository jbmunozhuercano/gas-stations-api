# Tasks: Rendimiento de renderizado y mapa

## Task 0: Línea base y rama
- Partir del estado mergeado de 002 (o rama apilada) y crear rama `perf/rendering-and-map`.
- Medir antes: marcadores montados en una CCAA grande, tiempo de filtrado/tecleo, tamaño de First Load JS en `npm run build` y si Leaflet carga sin CCAA. Anotar resultados para el PR.

## Task 1: Horarios y reloj de Madrid (R1)
**Files:** `app/utils/stationHours.ts`, `app/utils/__tests__/stationHours.test.ts` (nuevo).

- Cachear `Intl.DateTimeFormat` de `Europe/Madrid` y extraer día/minutos.
- Cachear `parseSchedule` por `Horario`; aceptar `now` opcional en `isStationOpen`.
- Tests con fechas fijas: invierno/verano, `L-D`, cruce de medianoche, `24h`, vacío/inválido.

## Task 2: Vistas enriquecidas y distancia (R7)
**Files:** `app/utils/stationView.ts` (nuevo), `app/utils/distance.ts`, tests.

- Crear `StationView` y `buildStationViews` (coordenadas, precio numérico, `isOpen`, favorito con `Set`, misma fecha de referencia).
- Integrar en `app/page.tsx` y pasar vistas a mapa/lista; ordenar con precio numérico.
- Añadir bounding box a `filterStationsByDistance` y tests de robustez.

## Task 3: Memoización de mapa, lista y tarjeta (R2)
**Files:** `GasStationsMap/index.tsx`, `StationList/index.tsx`, `StationCard/index.tsx`, `app/page.tsx`.

- `memo` en componentes y callbacks estables.
- Extraer `StationMarker` memoizado con `position`/icono/ref estables; pasar `isFavorite` booleano.
- Limpiar timers del controlador de foco.

## Task 4: Viewport y clustering condicional (R3)
**Files:** `app/utils/mapViewport.ts` (nuevo), `GasStationsMap/index.tsx`, tests.

- Publicar bounds con `useMapEvents` y renderizar solo marcadores dentro del viewport (+ estación enfocada).
- Permitir foco a estación fuera de bounds y apertura del popup tras `flyTo`.
- Medir de nuevo; solo si no basta, evaluar `leaflet.markercluster` con compatibilidad React 19/react-leaflet 5.

## Task 5: Lista larga sin motion (R6)
**Files:** `StationList/index.tsx`, `StationList.module.css`, tests.

- Eliminar `motion`/`AnimatePresence`; animaciones CSS con `prefers-reduced-motion`.
- Límite inicial de 50 y botón «Ver más» accesible; reset al cambiar búsqueda/ubicación.
- `content-visibility: auto` + `contain-intrinsic-size`.
- Tests de límite/ampliación y orden.

## Task 6: Quitar dependencias y SVG inline (R8)
**Files:** `LocationButton/index.tsx`, `ClearButton/index.tsx`, `Prefooter/index.tsx`, `app/hooks/useDebouncedCallback.ts` (nuevo), `page.tsx`, `package.json`, `package-lock.json`.

- Reemplazar iconos FontAwesome por SVG inline.
- Sustituir lodash/debounce por hook con cancelación y tests.
- Desinstalar FontAwesome, lodash, motion y `@types/lodash`; verificar con `rg`/`npm ls`.

## Task 7: Mapa accesible y assets locales (U6)
**Files:** `GasStationsMap/index.tsx`, `GasStationsMap.module.css`, `public/leaflet/*` o `divIcon` SVG.

- Mantener fix de `L.Icon.Default` y usar assets locales/`divIcon`.
- Añadir atribución OSM, `title`/`alt` en marcadores.
- Implementar `fitBounds` al cambiar CCAA/búsqueda; evitar reencuadres por combustible/favoritos/foco.

## Task 8: Carga diferida del mapa (R5)
**Files:** `app/page.tsx`, `app/page.module.css`.

- Montar `GasStationsMap` solo cuando haya CCAA/datos; placeholder estable sin CLS.
- Verificar en Network/build que Leaflet no carga en la vista inicial.

## Task 9: Verificación final y métricas
- Pasar `npm test -- --run`, `npm run lint`, `npm run build`.
- Repetir mediciones y documentar comparación antes/después en el PR.
