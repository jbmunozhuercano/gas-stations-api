# Tasks: Planificación de ruta y gasolineras en el corredor

> Estado: especificado; pendiente de implementación. Requisitos en `spec.md` y arquitectura en `plan.md`.

## Lote 1 — Servicios y geometría (Tasks 1-3)

### Task 1: Clientes OSRM y Nominatim
**Files:** `app/constants/routingApi.ts` (nuevo), `app/constants/ministryApi.ts`, `app/utils/routingApi.ts` (nuevo), `app/utils/geocoding.ts` (nuevo), `app/utils/__tests__/routingApi.test.ts` (nuevo), `app/utils/__tests__/geocoding.test.ts` (nuevo).
- [ ] Añadir constantes de URLs, timeouts, intervalo de geocodificación, corredor y `ALL_STATIONS_URL`.
- [ ] Implementar `getRoute` con `overview=full&geometries=geojson`, `AbortController`, timeout, conversión `[lon,lat]`→`[lat,lon]`, distancia km/duración min, errores tipados y caché.
- [ ] Implementar `searchAddress` con Nominatim `limit=3`, `format=jsonv2`, `accept-language=es`, candidatos normalizados, cola con espaciado ≥1 s y caché en memoria.
- [ ] Tests de éxito, `NoRoute`, timeout, HTTP no OK, respuesta inválida, candidatos múltiples, cola e intervalo.

### Task 2: Geometría del corredor y formato de distancia
**Files:** `app/constants/routingApi.ts`, `app/utils/routeCorridor.ts` (nuevo), `app/utils/__tests__/routeCorridor.test.ts` (nuevo), `app/types/station.ts`.
- [ ] Implementar distancia punto-segmento y polilínea en km con proyección local equirectangular.
- [ ] Implementar `getRouteBounds` con margen y `filterStationsByRouteCorridor` con pre-filtro bbox y descarte de coordenadas inválidas.
- [ ] Añadir `routeDistance` al resultado de estación y helper de formato con coma decimal.
- [ ] Tests de punto sobre segmento, extremos, varios segmentos, límite de 5 km, bbox, coordenadas inválidas y coma decimal.

### Task 3: Caché en memoria del catálogo completo
**Files:** `app/utils/stationCache.ts`, `app/utils/__tests__/stationCache.test.ts`, `app/utils/loadAllStations.ts` (nuevo o helper equivalente), `app/utils/__tests__/loadAllStations.test.ts` (nuevo).
- [ ] Añadir `getCachedAllStations`, `setCachedAllStations` y `clearAllStationsCache` con TTL de 10 min y deduplicación de carga en vuelo.
- [ ] Garantizar que el catálogo completo nunca se escribe en `sessionStorage`/`localStorage` y que la caché regional conserva su comportamiento.
- [ ] Implementar carga de `ALL_STATIONS_URL` con timeout de 30 s, `AbortController`, validación de `ListaEESSPrecio` y error reintentable.
- [ ] Tests de TTL, no persistencia, deduplicación, error y convivencia con caché regional.

## Lote 2 — UI y estado de ruta (Tasks 4-6)

### Task 4: Componente `RoutePlanner`
**Files:** `app/components/RoutePlanner/index.tsx` (nuevo), `app/components/RoutePlanner/__tests__/RoutePlanner.test.tsx` (nuevo).
- [ ] Construir campos A/B con etiquetas, entradas de dirección, botón de confirmar/buscar y candidatos de Nominatim.
- [ ] Implementar `Elegir en mapa` para A/B con indicación de extremo pendiente y cancelación con `Escape`.
- [ ] Implementar `Intercambiar`, `Calcular ruta`, `Limpiar`, estados de carga/deshabilitado y errores.
- [ ] Mostrar resumen de ruta (A→B, km, min, estaciones) y atribuciones OSM/Nominatim/OSRM.
- [ ] Tests de validación, candidatos, swap, selección en mapa, cancelación, errores y accesibilidad.

### Task 5: Integración del modo ruta en `page.tsx`
**Files:** `app/page.tsx`, `app/__tests__/page.test.tsx`, `app/utils/shareState.ts` (si aplica), tests de share.
- [ ] Añadir estado de ruta independiente de `regionCode` y control de modo `Ruta` en la barra/estado inicial.
- [ ] Orquestar geocodificación → OSRM → carga del catálogo completo → filtro de corredor → cadena de vistas/filtros existente.
- [ ] Mantener `regionCode` sin destruir; ignorarlo mientras haya ruta y restaurar modo comunidad al limpiar.
- [ ] Mostrar mapa en modo ruta sin comunidad, con `preloadGasStationsMap` al activar intención.
- [ ] Gestionar errores separados de dirección/ruta/estaciones con reintento sin ocultar la ruta si fallan las estaciones.
- [ ] Ocultar/deshabilitar compartir estación en modo ruta y restaurarlo al volver a comunidad.
- [ ] Tests de ruta por direcciones, por clic, filtros sobre corredor, errores, limpieza y no regresión del modo comunidad.

### Task 6: Mapa, polilínea y selección por clic
**Files:** `app/components/GasStationsMap/index.tsx`, tests de `GasStationsMap` y popup lifecycle.
- [ ] Añadir props de ruta y renderizar `Polyline`, marcadores A/B accesibles y capa de ruta sin afectar al modo comunidad.
- [ ] Implementar `RouteClickHandler` para asignar A/B con clic, ignorando clics en marcadores/popups y cancelando con `Escape`.
- [ ] Ajustar encuadre (`fitBounds`) al cambiar la ruta sin reencuadrar en cada cambio de filtro.
- [ ] Pasar `routeDistance`/`showRouteDistance` a popup y conservar popup diferido, foco, más barata y cerrada.
- [ ] Tests de polilínea/A/B, clic en mapa, clic ignorado en marcador, encuadre y popup con distancia.

## Lote 3 — Lista, accesibilidad y cierre (Tasks 7-9)

### Task 7: Lista, tarjetas y estados vacíos de ruta
**Files:** `app/components/StationList/index.tsx`, `app/components/StationCard/index.tsx`, sus tests.
- [ ] Mostrar `A X,X km de la ruta` en tickets y popup cuando el modo ruta esté activo.
- [ ] Adaptar cabecera de lista a modo ruta y evitar el panel de solo favoritos cuando hay ruta activa.
- [ ] Añadir estados vacíos de corredor sin estaciones y con filtros; mensajes accesibles.
- [ ] Tests de lista/tarjeta en modo ruta y convivencia con más barata/cerrada/favoritos.

### Task 8: Responsive, accesibilidad y verificación en navegador
**Files:** `app/page.tsx`, `app/components/RoutePlanner/index.tsx`, `app/globals.css` (si aplica), `features/011-route-planning/spec.md`.
- [ ] Ajustar panel de ruta y barra en móvil/escritorio sin solapamientos con leyenda, lista, controles Leaflet ni overflow horizontal.
- [ ] Revisar foco, teclado, `aria-live`, atribuciones, reduced motion y ausencia de anuncios duplicados.
- [ ] Medir carga/parseo del catálogo completo y filtrado del corredor; ajustar umbrales/simplificación si es necesario.
- [ ] Verificar con `agent-browser` a `1440×1000` y `390×844`: ruta por dirección, ruta por clic, Escape, filtros, errores, limpieza y consola sin errores.
- [ ] Registrar resultados en `## Verificación` de `spec.md`.

### Task 9: Documentación y verificación estática
**Files:** `DESIGN.md`, `docs/TESTING.md`, `constitution/ROADMAP.md`, `features/011-route-planning/*.md`.
- [ ] Documentar en `DESIGN.md` el panel de ruta, polilínea, extremos, distancia a ruta, estados y comportamiento móvil/escritorio.
- [ ] Actualizar `docs/TESTING.md` con nuevos archivos/cifras y `constitution/ROADMAP.md` con el estado de 011.
- [ ] Ejecutar `npm test -- --run`, `npm run lint` y `npm run build`.
- [ ] Actualizar el estado de la feature y sus checkboxes al implementar.

## Follow-ups

- [ ] Compartir ruta completa por URL o conservar A/B al compartir una estación.
- [ ] Evaluar corredor configurable por el usuario o cálculo exacto de desvío por estación.
- [ ] Evaluar proveedor de rutas/geocodificación con clave o self-hosted si crece el tráfico.
- [ ] Validar con usuarios la distancia de corredor de 5 km y la claridad de la etiqueta `A X,X km de la ruta`.
- [ ] Valorar `Usar mi ubicación` como atajo de A si no se incluye en el MVP.
