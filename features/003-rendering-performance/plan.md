# Plan: Rendimiento de renderizado y mapa

## Estado

Implementado, mergeado y publicado en `main` mediante PR #39 (release v2.6.1; merge `ef1a217`, commits de feature `9dd9018`). Incluye la corrección complementaria de teclado móvil (REQ-009). Resultados de verificación detallados en `spec.md` → «Verificación».

## Dependencia

Implementado sobre `main` con el bloque `002-ux-reliability` ya mergeado (`63dd699`, v2.6.0). Los archivos compartidos (`app/page.tsx`, `StationList`, `StationCard`, `GasStationsMap`) parten del estado dejado por 002.

## Architecture

### 1. Reloj, horarios y datos enriquecidos (R1, R7)

- `app/utils/stationHours.ts`
  - `Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })` cacheado a nivel de módulo; las partes se extraen con `formatToParts`.
  - `isStationOpen(horario, now = new Date())` cachea el horario parseado en `Map<string, ParsedSchedule | null>`; conserva `24h`, rangos de días, múltiples tramos y cruce de medianoche.
  - Helpers puros exportados para tests (`getMadridDayAndMinutes`).
- `app/utils/stationView.ts`
  - `StationView` contiene `station`, `lat`, `lon`, `latLng`, `priceValue`, `priceText`, `isOpen`, `isFavorite`.
  - `buildStationViews(stations, { priceKey, favorites, now })` parsea coordenadas/precios, crea un `Set` para favoritos y calcula `isOpen` con la misma fecha.
  - La página mantiene `referenceNow` con un tick de 60 s y calcula `stationViews` con `useMemo` dependiente de `filteredStations`, `selectedFuel`, `favorites` y `referenceNow`.
- `app/utils/distance.ts`
  - Prefiltro por bounding box (`latDelta = radiusKm / 111`, `lonDelta = radiusKm / (111 * |cos(lat)|)` con protección para polos); después Haversine y orden por distancia. Ignora coordenadas inválidas.

### 2. Memoización y marcadores (R2)

- `app/page.tsx`: callbacks estables con `useCallback` (`handleStationClick`, `handleRegionChange`, `handleRetry`, `handleLocationClick`, `clearSearch`, `clearSelections`, `handleToggleFavorite`, `handleInputChange`, `handleFuelChange`); `stationViews` derivadas una vez por cambio de datos/combustible/favoritos/reloj.
- `app/components/GasStationsMap/index.tsx`
  - Export envuelto en `memo`.
  - `StationMarker = memo(...)` con props primitivas/estables (`station`, `lat`, `lon`, `icon`, `isOpen`, `isFavorite`, `showDistance`, `onToggleFavorite`, `registerMarker`); `position` memoizado en el hijo y `ref` con `useCallback` que registra/desregistra en `markerRefs` por `IDEESS`.
  - Iconos como singletons de módulo (`greenIcon`, `yellowIcon`, `redIcon`, `greyIcon`), nunca recreados por render.
  - `StationCard` envuelto en `memo`, con `isFavorite` booleano y `isOpen` opcional para evitar recalcular apertura en el popup.
- `app/components/StationList/index.tsx`: `memo` en `StationList` y `StationListItem`; `isFavorite` booleano; comparator usa `priceValue` ya parseado; callbacks `onStationClick`/`onToggleFavorite` estables.

### 3. Filtrado por viewport (R3)

- `app/utils/mapViewport.ts`: helpers puros `getStationsInBounds`, `isWithinBounds`, `getFramingTarget`, `getMarkerColor` y tipos `ViewportBounds`, `MarkerColor`, `FramingTarget`.
- `MapViewportObserver` (dentro de `MapContainer`) publica bounds con `map.getBounds()` al montar y en `moveend`/`zoomend` mediante `useMapEvents`.
- `GasStationsMap` filtra `stationViews` con `getStationsInBounds(stations, viewportBounds, 0.02)`; las estaciones sin precio/coordenadas válidas no se renderizan. Si `focusedView` queda fuera de bounds se añade explícitamente a `visibleStations`.
- `MapViewport` calcula el encuadre con `getFramingTarget` y solo reacciona a `viewKey` (`regionCode|search/location|número:primerIDEESS:últimoIDEESS`): `fitBounds(..., { padding: [40, 40], maxZoom: 14 })` para varias estaciones, `setView(coord, 14)` para una, o centro/zoom de respaldo. No reencuadra por combustible, favoritos ni foco.
- `MapController` hace `flyTo([lat, lon], 16, { duration: 0.5 })` y abre el popup en `moveend` o con fallback de 700 ms usando `markerRefs`; limpia listeners, timeout y callbacks al desmontar.
- No se añade clustering: la medición muestra reducción suficiente al hacer zoom (ver `spec.md`).

### 4. Lista larga sin `motion` (R6)

- `StationList`: estado `visibleLimit` inicial 50 e incremento 50; botón `type="button"` «Ver más gasolineras (N restantes)»; reset a 50 al cambiar `searchTerm`, `useLocation` o `resetKey` (región). El panel de favoritos de escritorio sin búsqueda usa el mismo límite.
- Animaciones en CSS (`listIn`, `itemIn`, `bounceDown`) y hover/transición; desactivadas con `@media (prefers-reduced-motion: reduce)`.
- `.item` usa `content-visibility: auto` y `contain-intrinsic-size: auto 58px`.

### 5. Dependencias e iconos (R8)

- `LocationButton`, `ClearButton` y `Prefooter`: SVG inline con `aria-hidden="true"` y `focusable="false"`, conservando tamaños/colores y textos.
- `app/hooks/useDebouncedCallback.ts`: debounce con `setTimeout`/`clearTimeout`, API `{ run, cancel }`, cleanup al desmontar; `page.tsx` lo usa con 300 ms y cancela al limpiar/cambiar selecciones.
- Dependencias eliminadas con `npm uninstall`: `@fortawesome/fontawesome-svg-core`, `@fortawesome/free-solid-svg-icons`, `@fortawesome/react-fontawesome`, `lodash`, `motion` y `@types/lodash`. Sin imports restantes en `app/`.

### 6. Mapa accesible y assets locales (U6)

- `public/leaflet/` contiene `marker-{green,yellow,red,grey}.svg`, `marker-icon.png`, `marker-icon-2x.png` y `marker-shadow.png`; `L.Icon.Default.mergeOptions` apunta a rutas locales y se conserva `delete (L.Icon.Default.prototype as any)._getIconUrl`.
- `TileLayer` usa `attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'`.
- `StationMarker` añade `title` y `alt` con `${Rótulo} - ${Municipio}`.
- `GasStationsMap` sigue cargándose con `next/dynamic(..., { ssr: false })`.

### 7. Carga diferida del mapa (R5)

- `page.tsx` importa `GasStationsMap` con `dynamic` (`ssr: false`) y muestra `mapPlaceholder` con texto hasta que exista región seleccionada (`showMap = Boolean(regionCode)`); antes del montaje no se solicita el chunk de Leaflet ni tiles.
- Placeholder con las mismas dimensiones para evitar CLS.

### 8. Teclado móvil (REQ-009)

- `app/hooks/useKeyboardInset.ts`: `getKeyboardInset(viewport, innerHeight)` comprueba input de texto enfocado y escala, calcula `innerHeight - viewport.height - viewport.offsetTop` (umbral 80 px) y escribe `--keyboard-inset` en el elemento objetivo mediante `requestAnimationFrame`.
- `page.tsx` aplica el hook a `headerRef`; `app/page.module.css` usa `bottom: var(--keyboard-inset, 0px)` en la barra fija móvil.
- `app/layout.tsx` exporta `viewport = { interactiveWidget: 'resizes-content' }`.
- Listeners de `visualViewport`, `focusin`/`focusout`, `ResizeObserver` del header y limpieza de frame/listeners al desmontar.

## Files to Modify

| File | Change |
|---|---|
| `app/utils/stationHours.ts` + tests | Reloj cacheado, parse cacheado, `now` opcional |
| `app/utils/stationView.ts` (new) + tests | Derivación única de coordenadas/precio/open/favorito |
| `app/utils/distance.ts` + tests | Bounding box y robustez |
| `app/utils/mapViewport.ts` (new) + tests | Filtrado por bounds y helpers de encuadre/color |
| `app/hooks/useDebouncedCallback.ts` (new) + tests | Sustituir `lodash/debounce` |
| `app/hooks/useKeyboardInset.ts` (new) + tests | Inset de teclado móvil |
| `app/components/GasStationsMap/index.tsx` | memo, marcadores memo, viewport, fitBounds, atribución, assets locales, a11y, limpieza de timers |
| `app/components/StationList/index.tsx`, `StationList.module.css`, tests | memo, límite + «Ver más», quitar motion, CSS |
| `app/components/StationCard/index.tsx` | memo, `isFavorite` booleano, `isOpen` opcional |
| `app/components/LocationButton/index.tsx` | SVG inline |
| `app/components/ClearButton/index.tsx` | SVG inline |
| `app/components/Prefooter/index.tsx` | SVG inline |
| `app/page.tsx`, `app/page.module.css`, `app/layout.tsx` | stationViews, callbacks estables, debounce propio, montaje diferido del mapa, viewport/teclado |
| `public/leaflet/*` | Assets locales de marcadores |
| `package.json`, `package-lock.json` | Quitar FontAwesome, lodash, motion y tipos |

## Testing Strategy

- **Unitarias puras:** `stationHours` con fechas fijas (invierno/verano, `L-D`, cruce de medianoche, `24h`, horario inválido/vacío); `distance` bounding box; `mapViewport` bounds/margen/color/encuadre; `stationView` parseo y favoritos; `useDebouncedCallback` con fake timers; `useKeyboardInset` con `visualViewport` simulado.
- **Componentes:** `StationList` límite inicial/Ver más/reset, favoritos, orden, accesibilidad; `StationCard` horario, enlaces y corazón; `page.test.tsx` integración de estados y fetch. No hay test de componente `GasStationsMap` en jsdom; sus helpers puros sí están cubiertos.
- **Regresión:** tests de 001 y 002 siguen pasando.
- **Rendimiento:** comparar `origin/main` (`63dd699`) y rama (`9dd9018`) con `next build` (`route-bundle-stats.json`), contar marcadores en navegador headless con Andalucía/zoom 11 y validar teclado móvil simulado.
- **Comandos:** `npm test -- --run`, `npm run lint`, `npm run build`; `npm ls motion lodash @fortawesome/react-fontawesome --depth=0` sin resultados.
