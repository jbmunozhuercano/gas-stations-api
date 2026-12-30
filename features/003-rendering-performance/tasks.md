# Tasks: Rendimiento de renderizado y mapa

> Estado: implementado, mergeado y publicado en `main` mediante PR #39 (release v2.6.1; merge `ef1a217`, commits de feature `9dd9018`). Verificación detallada en `spec.md`.

## Task 0: Línea base y rama
- [x] Partir del estado mergeado de 002 (`0a43436`) y crear rama `perf/rendering-and-map`.
- [x] Medir antes: 722.713 bytes de First Load JS en `/` (`origin/main` `63dd699`), mapa/Leaflet cargado sin CCAA, y 2.069 estaciones en Andalucía con todos los marcadores montados.

## Task 1: Horarios y reloj de Madrid (R1)
**Files:** `app/utils/stationHours.ts`, `app/utils/__tests__/stationHours.test.ts` (nuevo).

- [x] Cachear `Intl.DateTimeFormat` de `Europe/Madrid` y extraer día/minutos con `formatToParts`.
- [x] Cachear `parseSchedule` por `Horario`; aceptar `now` opcional en `isStationOpen`.
- [x] Añadir tick de 60 s en `page.tsx` para refrescar el estado abierto/cerrado.
- [x] Tests con fechas fijas: invierno/verano, `L-D`, cruce de medianoche, `24h`, vacío/inválido.

## Task 2: Vistas enriquecidas y distancia (R7)
**Files:** `app/utils/stationView.ts` (nuevo), `app/utils/distance.ts`, tests.

- [x] Crear `StationView` y `buildStationViews` (coordenadas, precio numérico, `isOpen`, favorito con `Set`, misma fecha de referencia).
- [x] Integrar en `app/page.tsx` y pasar vistas a mapa y lista; ordenar con precio numérico.
- [x] Añadir bounding box a `filterStationsByDistance` y tests de robustez.
- Nota: `buildStationViews` se recalcula al cambiar `filteredStations`, combustible, favoritos o `referenceNow`; ver follow-up de AC-2.

## Task 3: Memoización de mapa, lista y tarjeta (R2)
**Files:** `GasStationsMap/index.tsx`, `StationList/index.tsx`, `StationCard/index.tsx`, `app/page.tsx`.

- [x] `memo` en componentes y callbacks estables.
- [x] Extraer `StationMarker` memoizado con `position`/icono/ref estables; pasar `isFavorite` booleano.
- [x] `StationCard` memoizado con `isOpen` opcional; limpiar timers y listeners del controlador de foco.

## Task 4: Viewport y clustering condicional (R3)
**Files:** `app/utils/mapViewport.ts` (nuevo), `GasStationsMap/index.tsx`, tests.

- [x] Publicar bounds con `useMapEvents` y renderizar solo marcadores dentro del viewport con margen (0,02°) más la estación enfocada.
- [x] Permitir foco a estación fuera de bounds y apertura del popup tras `flyTo` (`moveend` + fallback 700 ms).
- [x] Medir de nuevo: zoom 11 sobre Andalucía reduce de 2.069 estaciones totales a 87 marcadores montados; no se necesita clustering en esta iteración.

## Task 5: Lista larga sin motion (R6)
**Files:** `StationList/index.tsx`, `StationList.module.css`, tests.

- [x] Eliminar `motion`/`AnimatePresence`; animaciones CSS con `prefers-reduced-motion`.
- [x] Límite inicial de 50 y botón «Ver más» accesible; reset al cambiar búsqueda/ubicación/región.
- [x] `content-visibility: auto` + `contain-intrinsic-size`.
- [x] Tests de límite/ampliación, reset y orden; panel de favoritos de escritorio también limitado a 50.

## Task 6: Quitar dependencias y SVG inline (R8)
**Files:** `LocationButton/index.tsx`, `ClearButton/index.tsx`, `Prefooter/index.tsx`, `app/hooks/useDebouncedCallback.ts` (nuevo), `page.tsx`, `package.json`, `package-lock.json`.

- [x] Reemplazar iconos FontAwesome por SVG inline.
- [x] Sustituir `lodash/debounce` por hook con cancelación (`{ run, cancel }`) y tests con fake timers.
- [x] Desinstalar FontAwesome, lodash, motion y `@types/lodash`; verificar con `rg`/`npm ls` sin resultados en `app/` y dependencias.

## Task 7: Mapa accesible y assets locales (U6)
**Files:** `GasStationsMap/index.tsx`, `public/leaflet/*`.

- [x] Mantener fix de `L.Icon.Default` y usar assets locales (`marker-*.svg`, `marker-icon*.png`, `marker-shadow.png`).
- [x] Añadir atribución OSM y `title`/`alt` en marcadores con rótulo y municipio.
- [x] Implementar `fitBounds` al cambiar CCAA/búsqueda/ubicación; evitar reencuadres por combustible/favoritos/foco; `setView` a zoom 14 con una sola estación.

## Task 8: Carga diferida del mapa (R5)
**Files:** `app/page.tsx`, `app/page.module.css`.

- [x] Importar `GasStationsMap` con `next/dynamic(..., { ssr: false })` y montar solo con región seleccionada; placeholder estable sin CLS.
- [x] Verificar en navegador que Leaflet no se solicita en la carga inicial sin CCAA.

## Task 9: Verificación final y métricas
- [x] Pasar `npm test -- --run` (20 archivos, 126 tests), `npm run lint` (0 errores; 1 warning en `coverage/block-navigation.js`) y `npm run build`.
- [x] Repetir mediciones: First Load JS `/` 540.308 bytes (−182.405 bytes / −25,2 % frente a `origin/main`); 87 marcadores a zoom 11 en Andalucía; sin dependencias pesadas.
- [x] Documentar comparación antes/después en `spec.md` y en el PR #39.

## Task 10: Teclado móvil (REQ-009, complementario)
**Files:** `app/hooks/useKeyboardInset.ts`, `app/page.tsx`, `app/page.module.css`, `app/layout.tsx`, tests.

- [x] Implementar `getKeyboardInset`/`useKeyboardInset` con `visualViewport`, umbral 80 px y variable CSS `--keyboard-inset`.
- [x] Aplicar `bottom: var(--keyboard-inset, 0px)` en la barra fija móvil y `viewport.interactiveWidget = 'resizes-content'`.
- [x] Tests del hook y simulación de teclado 320 px: viewport 844 → 524, input visible en 432–471, `scrollY = 0`; blur restaura 844.

## Follow-ups
- [x] AC-2 estricta: evitar reconstruir todas las `StationView` (y reparsear coordenadas/precio) cuando solo cambian favoritos, combustible o el reloj; añadir test con espías sobre `parseCoordinate`/`parsePrice`. Resuelto por `007-persistent-cache-render` (`buildStationBases`/`getFuelViews`/`buildOpenStatusMap`).
- [ ] Validar foco de estación lejana/popup y teclado en iPhone físico.
- [x] Revisar el solapamiento preexistente de controles de zoom Leaflet con `.listHeader` en escritorio (resuelto por `004-tailwind-redesign`; verificado a 1440×1000).
