# Spec: Rendimiento de renderizado y mapa

## Goal

Reducir el coste de renderizado de la lista y del mapa (evitando trabajo repetido por estación y renderizados innecesarios), cargar el mapa solo cuando aporta valor, mejorar el rendimiento percibido en listas largas y eliminar dependencias pesadas que la aplicación ya no necesita.

## Contexto y dependencia

- Este bloque se implementa **después** del bloque `002-ux-reliability` y asume sus cambios (fetch cancelable, estado de carga/vacío, búsqueda normalizada, item de lista accesible).
- Hallazgos verificados en el código actual:
  - `isStationOpen` crea un `Date` + `toLocaleString('en-US', { timeZone: 'Europe/Madrid' })` y parsea `Horario` en cada llamada; se llama desde `GasStationsMap`, `StationList` y `StationCard`.
  - `GasStationsMap` y `StationList` no están memoizados; los `Marker` reciben `position` nuevo y `ref` inline en cada render; `favorites.includes` se evalúa por estación.
  - Al seleccionar una CCAA se montan todos los marcadores del mapa a la vez.
  - `StationList` usa `motion` (`AnimatePresence`, `motion.div`, stagger, `whileHover`) y renderiza todos los resultados.
  - El orden de la lista vuelve a parsear precios en el comparator; las coordenadas se parsean repetidamente en página, mapa y filtro de distancia.
  - `FontAwesome` se usa en `LocationButton`, `ClearButton` y `Prefooter`; `lodash/debounce` en `page.tsx`; `motion` solo en `StationList`.
  - El mapa se monta siempre, incluso sin CCAA seleccionada; `TileLayer` no muestra atribución OSM; los iconos de marcador se descargan de `unpkg.com` y `raw.githubusercontent.com`; los marcadores no tienen `title`/`alt`; la vista usa centro medio + zoom fijo en lugar de `fitBounds`.

## Non-Goals

- No se añade backend/proxy ni se cambia la fuente de datos (API del ministerio desde el navegador).
- No se cambia el modelo de favoritos ni se persiste nada nuevo.
- No se añade clustering de marcadores en la primera iteración; solo se incorpora si, tras medir el filtrado por viewport, sigue siendo insuficiente y se valida compatibilidad con React 19 / react-leaflet 5.
- No se modifica `delete (L.Icon.Default.prototype as any)._getIconUrl` en `GasStationsMap` (requisito de `AGENTS.md` para iconos Leaflet en Next.js).

## Requirements

### REQ-001: Cálculo de apertura eficiente y consistente (R1)

- El reloj de Madrid SHALL obtenerse con un `Intl.DateTimeFormat` cacheado a nivel de módulo, respetando DST (`Europe/Madrid`).
- El horario parseado SHALL cachearse por valor de `Horario`; `isStationOpen` SHALL aceptar una fecha opcional para tests.
- El estado abierto/cerrado de cada estación SHALL calcularse una vez por render de la página (misma referencia temporal para mapa y lista), no una vez por componente/estación.

### REQ-002: Datos derivados de estación una sola vez (R7)

- Coordenadas, precio numérico del combustible seleccionado, estado abierto y pertenencia a favoritos SHALL derivarse en un único `useMemo`/estructura enriquecida en la página (o utilidad pura equivalente).
- El comparator de ordenación SHALL usar el precio numérico ya parseado; los favoritos SHALL consultarse con `Set`.
- `filterStationsByDistance` SHALL prefiltlar por bounding box antes de aplicar Haversine y tolerar coordenadas inválidas sin romper.

### REQ-003: Renderizado memoizado de mapa y lista (R2)

- `GasStationsMap`, `StationList` y `StationCard` SHALL evitar renders cuando sus props relevantes no cambian.
- Cada marcador SHALL renderizarse en un componente memoizado con `position`/icono estables y callback de registro de ref estable; un cambio de favoritos SHALL re-renderizar como máximo los marcadores afectados.
- Las props de callbacks pasadas desde `page.tsx` SHALL ser estables (`useCallback`).

### REQ-004: Solo marcadores visibles en el viewport (R3)

- El mapa SHALL calcular los bounds visibles al montar y tras `moveend`/`zoomend`, y SHALL renderizar solo las estaciones dentro de esos bounds (con margen si es necesario para el popup/foco).
- El foco programático sobre una estación (`focusedStation`) SHALL seguir funcionando aunque la estación esté inicialmente fuera del viewport: primero se mueve el mapa y después se renderiza/abre su marcador.
- Debe existir una medición antes/después (número de marcadores montados y tiempo de interacción) con una CCAA de muchas estaciones (p. ej. Andalucía/Cataluña). El clustering solo se evaluará si el filtrado por viewport no reduce el coste de forma suficiente.

### REQ-005: Lista larga eficiente y sin `motion` (R6)

- `StationList` SHALL renderizar inicialmente un máximo de resultados (por defecto 50) y ofrecer un botón accesible «Ver más» que amplíe el límite; el panel de favoritos en escritorio podrá mantener su comportamiento actual sin límite o aplicar el mismo mecanismo.
- `StationList` SHALL eliminar `motion` y `AnimatePresence`; la animación de entrada/hover SHALL hacerse con CSS y respetar `prefers-reduced-motion`.
- Los items SHALL usar `content-visibility: auto` con `contain-intrinsic-size` como mejora progresiva.

### REQ-006: Eliminar dependencias pesadas (R8)

- `LocationButton`, `ClearButton` y `Prefooter` SHALL usar iconos SVG inline en lugar de `@fortawesome/*`.
- `page.tsx` SHALL sustituir `lodash/debounce` por un debounce propio con cancelación al desmontar (o hook `useDebouncedCallback`).
- `motion` y `@fortawesome/*` y `@types/lodash` SHALL eliminarse de `package.json` y del lockfile tras verificar que no quedan usos.
- Se mantendrá el comportamiento actual (incluida cancelación de filtro pendiente al limpiar selecciones).

### REQ-007: Mapa accesible, con atribución y assets locales (U6)

- `TileLayer` SHALL incluir atribución a OpenStreetMap con enlace válido.
- Los iconos de marcador SHALL servirse desde assets locales (`public/`) o `divIcon` con SVG/CSS, sin depender de `unpkg.com` ni `raw.githubusercontent.com`; el fix de iconos de `L.Icon.Default` debe conservarse y apuntar a assets locales.
- Cada marcador SHALL tener `title` y texto alternativo accesibles con el nombre de la estación.
- La vista SHALL usar `fitBounds` sobre las estaciones filtradas (con `maxZoom` y padding) cuando cambian CCAA/búsqueda; con una sola estación, `setView` a zoom razonable. No debe reencuadrar al cambiar combustible, favoritos o al enfocar una estación.

### REQ-008: Carga diferida del mapa (R5, evaluar y aplicar si las métricas lo justifican)

- `GasStationsMap` SHALL montarse solo cuando exista una CCAA seleccionada o una búsqueda/ubicación activa que vaya a mostrar datos; antes se mostrará un placeholder/skeleton informativo.
- La carga de Leaflet/tiles no debe ocurrir en la carga inicial antes de elegir una comunidad.

## Acceptance Criteria

1. `isStationOpen` usa reloj formateado cacheado y horarios parseados cacheados; los tests con hora fija (invierno/verano, cruce de medianoche, 24 h) pasan.
2. Un cambio de favorito o de combustible no provoca re-render de todos los marcadores/items ni re-parseo de coordenadas/precios.
3. En una CCAA grande, el número de marcadores montados se limita a los del viewport y el foco a una estación cercana/lejana sigue abriendo su popup.
4. La lista con cientos de resultados muestra inicialmente como máximo 50, se amplía con «Ver más» y no importa `motion`.
5. No quedan imports de `@fortawesome/*`, `lodash/debounce` ni `motion`; `npm ls`/`package.json` no los incluyen.
6. El mapa muestra atribución OSM, iconos locales, marcadores con título/alt y encuadra las estaciones al cambiar de CCAA/búsqueda.
7. Se documenta una comparación antes/después (marcadores renderizados, tamaño de bundle/First Load JS de `next build`, impresión subjetiva de fluidez).
8. `npm test -- --run`, `npm run lint` y `npm run build` pasan.
