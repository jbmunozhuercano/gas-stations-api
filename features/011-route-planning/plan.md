# Plan: Planificación de ruta y gasolineras en el corredor

## Estado

Especificado; pendiente de implementación. Detalle de requisitos en `spec.md`. Depende de `004`–`010` y reutiliza Leaflet, vistas incrementales, filtros, ordenación, leyenda y estados existentes.

## Dependencia

Parte de:

- `app/constants/ministryApi.ts` y `app/utils/stationCache.ts` para datos y caché regional;
- `app/page.tsx` como orquestador de estado, carga y filtros;
- `app/utils/stationView.ts` y `app/utils/stationSort.ts` para vistas, apertura y ordenación;
- `app/components/GasStationsMap/index.tsx` para mapa, marcadores, clusters, popups y viewport;
- `app/components/StationList/index.tsx` y `StationCard` para lista y popup;
- `app/hooks/useGeolocation.ts` para reutilizar la ubicación actual si se ofrece como atajo de A;
- `app/utils/shareState.ts`, `MapLegend`, `MapErrorBoundary` y tokens de `DESIGN.md`.

## Architecture

### 1. Constantes y clientes externos

Crear `app/constants/routingApi.ts` con URLs y límites configurables:

```ts
export const OSRM_BASE_URL = 'https://router.project-osrm.org';
export const NOMINATIM_BASE_URL = 'https://nominatim.openstreetmap.org';
export const ROUTE_TIMEOUT_MS = 15_000;
export const GEOCODING_TIMEOUT_MS = 10_000;
export const GEOCODING_MIN_INTERVAL_MS = 1_000;
export const ROUTE_CORRIDOR_KM = 5;
export const ROUTE_STATIONS_TIMEOUT_MS = 30_000;
```

En `app/constants/ministryApi.ts` añadir:

```ts
export const ALL_STATIONS_URL = `${MINISTRY_BASE_URL}/EstacionesTerrestres/`;
```

Crear `app/utils/routingApi.ts`:

- `getRoute(a, b, options?)` construye `/route/v1/driving/{lonA},{latA};{lonB},{latB}?overview=full&geometries=geojson&steps=false`.
- Usa `AbortController` y timeout; lanza errores tipados o con `code` distinguible (`no-route`, `timeout`, `network`, `invalid-response`).
- Parsea `routes[0].geometry.coordinates` (`[lon, lat]` → `[lat, lon]`), `distance` (m → km) y `duration` (s → min).
- Cachea en memoria por clave normalizada de coordenadas (redondeo estable) durante la sesión.

Crear `app/utils/geocoding.ts`:

- `searchAddress(query, signal?)` llama a Nominatim con `format=jsonv2`, `limit=3`, `accept-language=es`.
- Devuelve candidatos `{ label, lat, lon }`; valida respuesta y errores.
- Mantiene una cola en módulo que serializa peticiones y garantiza `GEOCODING_MIN_INTERVAL_MS` entre llamadas.
- Cachea en memoria por consulta normalizada; no usa `localStorage`/`sessionStorage`.
- No se invoca desde `onChange`, solo desde acciones explícitas.

### 2. Caché en memoria del catálogo completo

En `app/utils/stationCache.ts` añadir una entrada separada para todas las estaciones:

- `getCachedAllStations(): Station[] | null`
- `setCachedAllStations(stations: Station[], now?: number): void`
- `clearAllStationsCache(): void` (test/limpieza)

Reglas:

- misma TTL de 10 minutos (`STATIONS_CACHE_TTL_MS`);
- solo `Map`/variable de módulo, nunca `sessionStorage`/`localStorage`;
- `clearStationsCache()` puede limpiar la caché completa en memoria además de las regionales, pero la API pública mantiene compatibilidad con tests existentes;
- si la carga completa está en vuelo, deduplicar la promesa para no descargar dos veces.

La carga del catálogo completo se implementará en un helper de página o `app/utils/loadAllStations.ts` con `AbortController`, timeout `ROUTE_STATIONS_TIMEOUT_MS` y soporte de reintento.

### 3. Geometría del corredor

Crear `app/utils/routeCorridor.ts` sin dependencias externas:

- `getRouteBounds(points: [number, number][], paddingKm: number)` para prefiltrar.
- `distancePointToPolylineKm(point, line)` con:
  - proyección local equirectangular alrededor de la estación (`x = lon * cos(lat)`), suficiente para corredores de 5 km;
  - distancia mínima a cada segmento, incluyendo extremos;
  - retorno `0` para puntos exactos y `Infinity` si la línea/estación no es válida.
- `filterStationsByRouteCorridor(stations, route, corridorKm = ROUTE_CORRIDOR_KM)`:
  - prefiltrar por bounding box de la ruta expandido por `corridorKm`;
  - parsear coordenadas con `parseCoordinate` (coma decimal);
  - devolver `Station & { routeDistance: number }[]` con `routeDistance` redondeado a 2 decimales;
  - no ordenar: la ordenación existente se aplica después.
- Optimización: precalcular segmentos y hacer descarte rápido por caja de cada segmento/estación antes del cálculo fino; evitar construir vistas para estaciones fuera del corredor.

Añadir `routeDistance?: number` al tipo `Station` (o a un subtipo compatible) y helper de formato `formatRouteDistance` para mostrar `A X,X km de la ruta` con coma decimal.

### 4. Estado de ruta en `page.tsx`

Añadir estado independiente del modo comunidad:

```ts
type RoutePoint =
  | { kind: 'address'; label: string; lat: number; lon: number }
  | { kind: 'map'; label: string; lat: number; lon: number };

interface RouteState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  from: RoutePoint | null;
  to: RoutePoint | null;
  geometry: [number, number][];
  distanceKm: number;
  durationMin: number;
  error: string;
  stationsStatus: 'idle' | 'loading' | 'ready' | 'error';
}
```

Flujos:

- `routeMode` activo cuando hay ruta lista o el panel de ruta está abierto para planificar; el mapa debe mostrarse si `regionCode || routeActive` (ajustar `showMap`, center, fallbackZoom y `mapViewKey`).
- Al calcular:
  1. validar A/B;
  2. geocodificar direcciones que aún no estén resueltas (respetando cola/caché);
  3. lanzar ruta OSRM y, si es válida, iniciar carga del catálogo completo si falta (pueden coordinarse para reducir latencia);
  4. con ruta y catálogo listos, aplicar `filterStationsByRouteCorridor` sobre las estaciones crudas;
  5. derivar después `filteredStations` con búsqueda/otras reglas del modo ruta, `buildStationBases`, `getFuelViews`, `openById`, `openOnly`, `cheapestStationId` y `displayViews` reutilizando la cadena existente.
- Mientras haya ruta activa, `regionCode` queda ignorado para la lista/mapa pero no se borra; no se escribe la URL de estado con `ccaa` como si la ruta dependiera de ella. Limpiar ruta restaura el estado de comunidad previo y su lista/mapa.
- `useLocation` y búsqueda: la búsqueda libre se aplica sobre el corredor; `useLocation` de 3 km no se combina con el corredor en el MVP (si se activa, se documenta que filtra el corredor por radio o se desactiva; decidir en implementación manteniendo prioridad clara). Preferencia: en modo ruta, `Cerca de mí` sigue disponible solo si se decide combinar; si no, deshabilitarlo con título accesible. Documentar comportamiento en `DESIGN.md`.
- La geolocalización actual puede ofrecerse como atajo para rellenar A (`Usar mi ubicación`) si no añade complejidad; no requiere geocodificación inversa.
- Estados de error separados para geocodificación, ruta y catálogo de estaciones; los errores de catálogo no ocultan la polilínea/resumen.
- Al activar modo ruta, preload del mapa con intención (`preloadGasStationsMap`).
- En modo ruta, `handleShareStation` no se pasa al mapa/`StationCard` o se oculta la acción de compartir hasta implementar compartir ruta; al salir se restaura.

### 5. `RoutePlanner` y barra de filtros

Crear `app/components/RoutePlanner/index.tsx` (y test):

- Props controladas desde `page.tsx`: valores/etiquetas de A/B, estado de carga/error, modo de selección en mapa, callbacks `onFromChange`, `onToChange`, `onSwap`, `onPickOnMap`, `onCalculate`, `onClear`, `onCancelPick`.
- Campos de dirección con `<label>` explícito y botón/acción de confirmar dirección o candidatos; sin autocompletado.
- Botón `Elegir en mapa` para A y B; indicación visible y accesible del extremo pendiente; `Escape` cancela.
- Botones `Intercambiar`, `Calcular ruta`, `Limpiar`; estado deshabilitado/ocupado coherente.
- Resumen cuando `status === 'ready'`: `A → B`, distancia km, duración min, número de estaciones del corredor; atribuciones OSM/Nominatim/OSRM.
- Integración en `app/page.tsx`:
  - añadir botón `Ruta` en la barra de filtros junto a `Filtros`, o un control de modo `Comunidad / Ruta` con estilos existentes;
  - panel `RoutePlanner` en móvil sobre la barra fija y en escritorio como panel flotante/colapsable; no tapar controles de Leaflet, leyenda, lista ni overflow;
  - mantener el layout de la barra existente (`lg` grid / `xl` pill) sin romper los anchos ni `--nav-h`.

### 6. Mapa: polilínea, extremos y selección por clic

Extender `GasStationsMap` con props opcionales para no afectar el modo comunidad:

```ts
routeGeometry?: [number, number][];
routeStart?: RoutePoint | null;
routeEnd?: RoutePoint | null;
routePickTarget?: 'from' | 'to' | null;
onRouteMapClick?: (point: { lat: number; lon: number }) => void;
showRouteDistance?: boolean;
```

Componentes internos:

- `RouteLayer`: `<Polyline positions={routeGeometry} pathOptions={{ color: '#0f766e', weight: 4, opacity: 0.85 }} />` (token de acento definido en `globals.css`/constante) y marcadores A/B con `L.divIcon` o iconos cacheados, etiquetas accesibles `Origen A` / `Destino B` y `zIndexOffset` alto.
- `RouteClickHandler`: `useMapEvents({ click })` activo solo si `routePickTarget`; ignora clics originados en marcadores/popups; llama a `onRouteMapClick` una vez.
- Extender `MapViewport`/`getFramingTarget` o añadir `RouteViewport`: cuando cambia la ruta, `fitBounds` a la polilínea + extremos con padding; no reencuadrar en cada cambio de filtro si la ruta no cambia.
- `StationMarker`/`StationCard` reciben `routeDistance` y `showRouteDistance` para mostrar `A X,X km de la ruta`; conservar popup diferido, foco, favoritos, más barata y cerrada.
- En modo selección activa, cambiar cursor del mapa y anunciar instrucción en región viva; no interferir con clics de popups.

### 7. Lista y estados

- `StationList` recibe prop opcional `routeMode`/`showRouteDistance` y muestra `A X,X km de la ruta` en cada ticket del corredor.
- Cabecera de lista: en modo ruta refleja `N estaciones en ruta` y el orden efectivo; no mostrar el panel de favoritos exclusivo cuando hay ruta activa.
- Estados vacíos:
  - sin estaciones en el corredor: `No hay gasolineras a menos de 5 km de la ruta.`;
  - con filtros de búsqueda/abiertas: mensajes existentes adaptados al corredor;
  - error de catálogo completo: alerta/estado con `Reintentar` sin ocultar la ruta.
- `MapLegend` puede añadirse una entrada visual de ruta solo si no aumenta el solapamiento; la polilínea no depende solo del color porque va acompañada de resumen textual A/B y distancia.

### 8. Tests y documentación

- Unitarios:
  - `routingApi.test.ts`: URL, parseo `[lon,lat]`→`[lat,lon]`, distancia/duración, `NoRoute`, timeout, respuesta inválida, caché;
  - `geocoding.test.ts`: parseo de candidatos, consulta vacía, caché, serialización/intervalo de 1 s, errores;
  - `routeCorridor.test.ts`: punto sobre segmento, fuera de corredor, extremos, polilínea de varios segmentos, bbox, coordenadas inválidas, coma decimal, `routeDistance`;
  - `stationCache.test.ts`: caché completa en memoria, TTL, no escribe en `sessionStorage`, coexistencia con caché regional.
- Componentes:
  - `RoutePlanner.test.tsx`: validación, candidatos, swap, botones, estados, accesibilidad, Escape;
  - `GasStationsMap.test.ts`: render de polilínea/A/B, clic en mapa ignora marcadores, fitBounds, `routeDistance` en popup;
  - `StationList.test.tsx`/`StationCard.test.tsx`: badge de distancia a ruta y modo ruta.
- Página:
  - ruta por direcciones con `fetch` mockeado (Nominatim → OSRM → estaciones España);
  - ruta por dos clics en mapa sin geocodificación;
  - filtros de combustible/búsqueda/abiertas/favoritos/orden sobre corredor;
  - limpiar restaura comunidad;
  - errores de cada servicio y reintentos;
  - ausencia de regresiones en modo comunidad y share existente.
- Documentación al implementar: `DESIGN.md` (panel, polilínea, extremos, badge, responsive), `docs/TESTING.md` (nuevos archivos y cifras), `constitution/ROADMAP.md` (feature 011) y `## Verificación` de `spec.md`.
- Navegador: `agent-browser` en `1440×1000` y `390×844` con OSRM/Nominatim/ministerio interceptados; cubrir ruta por dirección, ruta por clic, cancelación con Escape, filtros, errores, limpieza, solapamientos y overflow.

## Files to Modify

| File | Change |
|---|---|
| `app/constants/routingApi.ts` (nuevo) | URLs, timeouts y corredor configurable |
| `app/constants/ministryApi.ts` | Añadir `ALL_STATIONS_URL` |
| `app/utils/routingApi.ts` (nuevo), `__tests__/routingApi.test.ts` | Cliente OSRM, parseo, errores y caché |
| `app/utils/geocoding.ts` (nuevo), `__tests__/geocoding.test.ts` | Cliente Nominatim, cola/intervalo, caché y candidatos |
| `app/utils/routeCorridor.ts` (nuevo), `__tests__/routeCorridor.test.ts` | Distancia punto-polilínea, bbox y filtro de corredor |
| `app/utils/stationCache.ts`, `__tests__/stationCache.test.ts` | Caché en memoria del catálogo completo |
| `app/types/station.ts` | `routeDistance?: number` y tipo de punto si aplica |
| `app/components/RoutePlanner/index.tsx` (nuevo), `__tests__/RoutePlanner.test.tsx` | Panel A/B, direcciones, mapa, resumen y errores |
| `app/components/GasStationsMap/index.tsx` y tests | Polilínea, extremos, clic en mapa, encuadre y distancia a ruta |
| `app/components/StationList/index.tsx`, `StationCard/index.tsx` y tests | Distancia a ruta, cabecera y estados en modo ruta |
| `app/page.tsx`, `app/__tests__/page.test.tsx` | Estado/orquestación de ruta, carga completa, filtros y limpieza |
| `app/utils/shareState.ts` (si se necesita compatibilidad) y tests | Evitar que la URL de comunidad interfiera con modo ruta / no serializar ruta |
| `app/globals.css` | Estilos de polilínea/cursor/indicador si no se cubren con Tailwind |
| `DESIGN.md`, `docs/TESTING.md`, `constitution/ROADMAP.md`, `features/011-route-planning/spec.md` | Documentación y verificación al implementar |

## Testing Strategy

- **Unitarios:** OSRM/Nominatim, intervalo y caché de geocodificación, corredor geométrico, caché completa sin persistencia.
- **Componentes:** `RoutePlanner` (incluye accesibilidad y selección en mapa), `GasStationsMap` (polilínea/A/B/clic), `StationList`/`StationCard` (distancia a ruta).
- **Página:** flujos completos con mocks de los tres servicios, combinación con filtros existentes, errores/reintentos y restauración del modo comunidad.
- **Estática:** `npm test -- --run`, `npm run lint`, `npm run build`.
- **Navegador:** escritorio y móvil con `agent-browser`, incluidos solapamientos, overflow, foco, teclado/Escape y consola sin errores.
- **Rendimiento:** medir carga/parseo del catálogo completo (~11.500 estaciones) y filtrado del corredor; documentar tiempos y ajustar timeout/simplificación si bloquea la UI.
