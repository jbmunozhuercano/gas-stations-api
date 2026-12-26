# Plan: Rendimiento de renderizado y mapa

## Dependencia

Implementar sobre la rama/PR del bloque `002-ux-reliability` (o rebasar sobre `main` una vez mergeado). Los archivos compartidos (`app/page.tsx`, `StationList`, `StationCard`, `GasStationsMap`) parten del estado dejado por 002.

## Architecture

### 1. Reloj, horarios y datos enriquecidos (R1, R7)

- `app/utils/stationHours.ts`
  - Cachear a nivel de módulo un `Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })` y extraer partes con `formatToParts` (día de semana + minutos).
  - `isStationOpen(horario, now = new Date())`: parsear `Horario` una sola vez usando `Map<string, ParsedSchedule | null>` como caché; conservar manejo de `24h`, rangos de días, múltiples tramos y cruce de medianoche.
  - Exportar helpers puros para test (p. ej. `getMadridDayAndMinutes(now)`), sin exponer la caché innecesariamente.
- `app/utils/stationView.ts` (nuevo)
  - Tipo `StationView` con `station`, `lat`, `lon`, `latLng`, `priceValue` (según `priceKey`), `isOpen`, `isFavorite`.
  - Función pura `buildStationViews(stations, { priceKey, favorites, now })` que parsea una vez coordenadas/precios, usa `Set` para favoritos y llama a `isStationOpen` con la misma fecha.
  - La página calcula `stationViews` con `useMemo` dependiendo de `stations`, `selectedFuel`, `favorites` y un `nowMinute` (o `now` actualizado por tick de 60 s si se desea refresco automático); mapa y lista consumen la misma estructura.
- `app/utils/distance.ts`
  - Prefiltro por bounding box: `latDelta = radiusKm / 111`, `lonDelta = radiusKm / (111 * cos(lat))` (con guardas para polos); después Haversine y orden.
  - Tests con coordenadas inválidas, estaciones fuera de caja y misma distancia/orden.

### 2. Memoización y marcadores (R2)

- `app/page.tsx`: estabilizar callbacks con `useCallback`; pasar a mapa/lista datos ya derivados y `onToggleFavorite` estable.
- `app/components/GasStationsMap/index.tsx`
  - Envolver el export en `memo`.
  - Extraer `StationMarker = memo(...)` con props primitivas (`lat`, `lon`, `icon`, `station`, `isFavorite`, `showDistance`, `registerMarker`, `onToggleFavorite`). Crear `position={[lat, lon]}` dentro del hijo o memoizarlo; `ref` estable mediante callback registrado por `IDEESS` (usar `useCallback` dentro del hijo).
  - Iconos como singletons de módulo (`L.Icon`/`L.divIcon`), nunca recreados por render.
  - `StationCard` envuelto en `memo` y recibiendo `isFavorite` booleano, no el array completo.
  - Evitar `setTimeout` sin limpieza en `MapController` (abrir popup tras `moveend`/timer con cleanup).
- `app/components/StationList/index.tsx`: `memo`; separar item en componente memoizado (`StationListItem`) con `isFavorite` booleano y callbacks estables.

### 3. Filtrado por viewport (R3)

- Extraer lógica pura a `app/utils/mapViewport.ts`: `isWithinBounds(coords, bounds, margin?)` y `getStationsInBounds(views, bounds)` testables sin Leaflet.
- Dentro de `MapContainer`, un componente hijo (`MapViewportObserver`) usa `useMap()` + `useMapEvents({ moveend, zoomend })` para publicar `bounds` al estado de `GasStationsMap` (inicializar con `map.getBounds()` en efecto). Renderizar solo `views` filtradas por bounds más `focusedStation` si está fuera.
- Al enfocar una estación: `MapController` hace `flyTo`, y al terminar el movimiento (o con margen) se actualizan bounds y se abre el popup de su marcador.
- Medir con una CCAA grande (p. ej. Andalucía/Cataluña): contar marcadores en React DevTools/DOM y anotar antes/después. Solo si el coste sigue siendo alto, evaluar `leaflet.markercluster` (comprobar compatibilidad React 19/react-leaflet 5 y tamaño de bundle) o agrupación propia por zoom; no añadirlo por defecto.

### 4. Lista larga sin `motion` (R6)

- `StationList`: eliminar imports de `motion/react` y elementos `motion`/`AnimatePresence`.
- Estado `visibleLimit` (inicial 50, incremento 50) para resultados de búsqueda/ubicación; botón «Ver más gasolineras (N restantes)» con `type="button"` y anuncio accesible. Mantener panel de favoritos de escritorio; si crece demasiado, aplicar el mismo límite.
- Animaciones con CSS: transición de opacidad/transform en `.item` y hover, bajo `@media (prefers-reduced-motion: reduce)` desactivadas.
- `.item { content-visibility: auto; contain-intrinsic-size: ...; }` como mejora progresiva.
- Al cambiar búsqueda/ubicación, resetear `visibleLimit` a 50.

### 5. Dependencias e iconos (R8)

- `LocationButton`, `ClearButton`, `Prefooter`: reemplazar `FontAwesomeIcon` por SVG inline con `aria-hidden="true"` y tamaños/colores actuales (conservar textos y layout).
- `lodash/debounce`: implementar `app/hooks/useDebouncedCallback.ts` (o `app/utils/debounce.ts`) con `setTimeout`/`clearTimeout` y `.cancel()` en cleanup; mantener los 300 ms y la cancelación al limpiar selecciones. Añadir tests con fake timers.
- Verificar con `rg` que no quedan usos de `@fortawesome/`, `lodash` ni `motion`.
- Retirar de `package.json` con `npm uninstall @fortawesome/fontawesome-svg-core @fortawesome/free-solid-svg-icons @fortawesome/react-fontawesome lodash motion` y `npm uninstall -D @types/lodash` (actualizar lockfile). Mantener `package-lock.json` coherente.

### 6. Mapa accesible y assets locales (U6)

- Copiar iconos de Leaflet (`marker-icon.png`, `marker-icon-2x.png`, `marker-shadow.png`) a `public/leaflet/` desde `node_modules/leaflet/dist/images/` o usar `divIcon` con SVG inline para los cuatro colores (verde/amarillo/rojo/gris). Mantener `delete (L.Icon.Default.prototype as any)._getIconUrl` y configurar `L.Icon.Default.mergeOptions` con rutas locales (`/leaflet/...`).
- `TileLayer` con `attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'`.
- `Marker`: añadir `title` y `alt` descriptivos (rótulo + municipio); comprobar que Leaflet los renderiza en el icono.
- `MapViewport` (sustituye a `MapUpdater`): calcular `L.latLngBounds` de las coordenadas válidas; al cambiar CCAA/búsqueda hacer `map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 })`; con una sola estación `setView(coord, 14)`; sin coordenadas usar centro de región/fallback. Depender de una clave de vista (región + término de búsqueda + ubicación), no de favoritos/combustible/foco. Evitar `setView` redundante si los bounds no cambian.
- Mantener `GasStationsMap` con `dynamic(..., { ssr: false })` y el fix de iconos.

### 7. Carga diferida del mapa (R5)

- En `page.tsx`, renderizar `GasStationsMap` solo si `regionCode` está seleccionado (o hay datos que mostrar); antes mostrar el placeholder existente o un estado informativo con las mismas dimensiones para evitar CLS.
- Verificar que el chunk de Leaflet no se solicita en la carga inicial sin CCAA (DevTools Network/`next build` First Load JS) y que el foco/lista siguen funcionando.

## Files to Modify

| File | Change |
|---|---|
| `app/utils/stationHours.ts` + tests | Reloj cacheado, parse cacheado, `now` opcional |
| `app/utils/stationView.ts` (new) + tests | Derivación única de coordenadas/precio/open/favorito |
| `app/utils/distance.ts` + tests | Bounding box y robustez |
| `app/utils/mapViewport.ts` (new) + tests | Filtrado por bounds y helpers de encuadre |
| `app/hooks/useDebouncedCallback.ts` (new) + tests | Sustituir lodash/debounce |
| `app/components/GasStationsMap/*` | memo, marcadores memo, viewport, fitBounds, atribución, assets locales, a11y |
| `app/components/StationList/*` + tests | memo, límite + «Ver más», quitar motion, CSS |
| `app/components/StationCard/index.tsx` | memo, `isFavorite` booleano, sin cambios funcionales de 002 |
| `app/components/LocationButton/index.tsx` | SVG inline |
| `app/components/ClearButton/index.tsx` | SVG inline |
| `app/components/Prefooter/index.tsx` | SVG inline |
| `app/page.tsx` | stationViews, callbacks estables, debounce propio, montaje diferido del mapa |
| `app/layout.tsx` / `next.config.ts` | Solo si hace falta preload/optimización de assets locales |
| `public/leaflet/*` o SVG en componentes | Assets de marcadores locales |
| `package.json`, `package-lock.json` | Quitar FontAwesome, lodash, motion y tipos |
| `app/page.module.css`, `StationList.module.css`, `GasStationsMap.module.css` | Placeholder/animaciones CSS/reduced-motion |

## Testing Strategy

- **Unitarias puras**: `stationHours` con fechas fijas (invierno/verano, `L-D`, cruce de medianoche, `24h`, horario inválido/vacío); `distance` bounding box; `mapViewport` bounds/margen; `stationView` parseo único y favoritos; debounce con fake timers.
- **Componentes**: `StationList` límite inicial/Ver más, favoritos, orden, accesibilidad de botones; `GasStationsMap` con `react-leaflet`/Leaflet mockeados o helpers extraídos (selección de icono/color, encuadre, atribución, título/alt) para evitar depender de DOM de Leaflet en jsdom.
- **Regresión**: tests de 001 y 002 siguen pasando.
- **Rendimiento**: registrar antes/después con una CCAA grande (marcadores montados, tiempo de respuesta al teclear/seleccionar, tamaño First Load JS de `npm run build`). Comprobar que el chunk de Leaflet no carga antes de seleccionar CCAA.
- **Comandos**: `npm test -- --run`, `npm run lint`, `npm run build`; `npm ls motion lodash @fortawesome/react-fontawesome` sin resultados.
