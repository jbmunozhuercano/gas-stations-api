# Spec: Rendimiento de renderizado y mapa

## Estado

Implementado, mergeado y publicado en `main` mediante PR #39 (release v2.6.1; merge `ef1a217`, commits de feature `9dd9018`). Incluye la corrección complementaria de teclado móvil (REQ-009).

## Goal

Reducir el coste de renderizado de la lista y del mapa (evitando trabajo repetido por estación y renderizados innecesarios), cargar el mapa solo cuando aporta valor, mejorar el rendimiento percibido en listas largas y eliminar dependencias pesadas que la aplicación ya no necesita.

## Contexto y estado de partida

- Este bloque se implementa **después** del bloque `002-ux-reliability` y asume sus cambios (fetch cancelable, estado de carga/vacío, búsqueda normalizada, item de lista accesible).
- Hallazgos de partida verificados en `main` antes de este bloque:
  - `isStationOpen` creaba un `Date` + `toLocaleString('en-US', { timeZone: 'Europe/Madrid' })` y parseaba `Horario` en cada llamada; se llamaba desde `GasStationsMap`, `StationList` y `StationCard`.
  - `GasStationsMap` y `StationList` no estaban memoizados; los `Marker` recibían `position` nuevo y `ref` inline en cada render; `favorites.includes` se evaluaba por estación.
  - Al seleccionar una CCAA se montaban todos los marcadores del mapa a la vez.
  - `StationList` usaba `motion` (`AnimatePresence`, `motion.div`, stagger, `whileHover`) y renderizaba todos los resultados.
  - El orden de la lista volvía a parsear precios en el comparator; las coordenadas se parseaban repetidamente en página, mapa y filtro de distancia.
  - `FontAwesome` se usaba en `LocationButton`, `ClearButton` y `Prefooter`; `lodash/debounce` en `page.tsx`; `motion` solo en `StationList`.
  - El mapa se montaba siempre, incluso sin CCAA seleccionada; `TileLayer` no mostraba atribución OSM; los iconos de marcador se descargaban de `unpkg.com` y `raw.githubusercontent.com`; los marcadores no tenían `title`/`alt`; la vista usaba centro medio + zoom fijo en lugar de `fitBounds`.

## Non-Goals

- No se añade backend/proxy ni se cambia la fuente de datos (API del ministerio desde el navegador).
- No se cambia el modelo de favoritos ni se persiste nada nuevo.
- No se añade clustering de marcadores en esta iteración. El filtrado por viewport ya reduce el montaje al hacer zoom (ver «Verificación»), por lo que no se incorpora `leaflet.markercluster` ni una agrupación propia.
- No se modifica `delete (L.Icon.Default.prototype as any)._getIconUrl` en `GasStationsMap` (requisito de `AGENTS.md` para iconos Leaflet en Next.js).

## Requirements

### REQ-001: Cálculo de apertura eficiente y consistente (R1)

- El reloj de Madrid SHALL obtenerse con un `Intl.DateTimeFormat` cacheado a nivel de módulo, respetando DST (`Europe/Madrid`).
- El horario parseado SHALL cachearse por valor de `Horario`; `isStationOpen` SHALL aceptar una fecha opcional para tests.
- El estado abierto/cerrado de cada estación SHALL calcularse una vez por render de la página (misma referencia temporal para mapa y lista), no una vez por componente/estación.
- La página SHALL actualizar la referencia temporal con un tick de 60 s para refrescar aperturas sin recargar datos.

### REQ-002: Datos derivados de estación una sola vez (R7)

- Coordenadas, precio numérico del combustible seleccionado, estado abierto y pertenencia a favoritos SHALL derivarse en una estructura enriquecida (`StationView`) mediante `buildStationViews` en un `useMemo` de la página.
- El comparator de ordenación SHALL usar el precio numérico ya parseado; los favoritos SHALL consultarse con `Set`.
- `filterStationsByDistance` SHALL prefiltlar por bounding box antes de aplicar Haversine y tolerar coordenadas inválidas sin romper.

### REQ-003: Renderizado memoizado de mapa y lista (R2)

- `GasStationsMap`, `StationList` y `StationCard` SHALL evitar renders cuando sus props relevantes no cambian.
- Cada marcador SHALL renderizarse en un componente memoizado con `position`/icono estables y callback de registro de ref estable; un cambio de favoritos SHALL re-renderizar como máximo los marcadores afectados.
- Las props de callbacks pasadas desde `page.tsx` SHALL ser estables (`useCallback`).

### REQ-004: Solo marcadores visibles en el viewport (R3)

- El mapa SHALL calcular los bounds visibles al montar y tras `moveend`/`zoomend`, y SHALL renderizar solo las estaciones dentro de esos bounds (con un margen de 0,02° alrededor para el popup/foco).
- El foco programático sobre una estación (`focusedStation`) SHALL seguir funcionando aunque la estación esté inicialmente fuera del viewport: primero se mueve el mapa y después se renderiza/abre su marcador; la estación enfocada se añade explícitamente a la lista visible si queda fuera de bounds.
- Debe existir una medición antes/después (número de marcadores montados y tiempo de interacción) con una CCAA de muchas estaciones (p. ej. Andalucía/Cataluña). El clustering solo se evaluará si el filtrado por viewport no reduce el coste de forma suficiente.

### REQ-005: Lista larga eficiente y sin `motion` (R6)

- `StationList` SHALL renderizar inicialmente un máximo de resultados (por defecto 50) y ofrecer un botón accesible «Ver más» que amplíe el límite; el panel de favoritos en escritorio aplica el mismo límite.
- El límite SHALL reiniciarse al cambiar búsqueda, ubicación o región.
- `StationList` SHALL eliminar `motion` y `AnimatePresence`; la animación de entrada/hover SHALL hacerse con CSS y respetar `prefers-reduced-motion`.
- Los items SHALL usar `content-visibility: auto` con `contain-intrinsic-size` como mejora progresiva.

### REQ-006: Eliminar dependencias pesadas (R8)

- `LocationButton`, `ClearButton` y `Prefooter` SHALL usar iconos SVG inline en lugar de `@fortawesome/*`.
- `page.tsx` SHALL sustituir `lodash/debounce` por un debounce propio con cancelación al desmontar (hook `useDebouncedCallback` con `{ run, cancel }`).
- `motion`, `@fortawesome/*` y `lodash`/`@types/lodash` SHALL eliminarse de `package.json` y del lockfile tras verificar que no quedan usos.
- Se mantendrá el comportamiento actual (incluida cancelación de filtro pendiente al limpiar selecciones).

### REQ-007: Mapa accesible, con atribución y assets locales (U6)

- `TileLayer` SHALL incluir atribución a OpenStreetMap con enlace válido.
- Los iconos de marcador SHALL servirse desde assets locales (`public/leaflet/`) o `divIcon` con SVG/CSS, sin depender de `unpkg.com` ni `raw.githubusercontent.com`; el fix de iconos de `L.Icon.Default` debe conservarse y apuntar a assets locales.
- Cada marcador SHALL tener `title` y texto alternativo accesibles con el nombre de la estación y municipio.
- La vista SHALL usar `fitBounds` sobre las estaciones filtradas (con `maxZoom: 14` y padding 40 px) cuando cambian CCAA/búsqueda/ubicación; con una sola estación, `setView` a zoom 14. No debe reencuadrar al cambiar combustible, favoritos o al enfocar una estación.

### REQ-008: Carga diferida del mapa (R5)

- `GasStationsMap` SHALL montarse solo cuando exista una CCAA seleccionada o una búsqueda/ubicación activa que vaya a mostrar datos; antes se mostrará un placeholder informativo estable.
- La carga de Leaflet/tiles no debe ocurrir en la carga inicial antes de elegir una comunidad.

### REQ-009: Barra de filtros móvil y teclado virtual (complementario)

- En móvil, la barra de filtros fija inferior SHALL mantenerse visible por encima del teclado virtual y evitar que enfocar el buscador desplace la página fuera del mapa.
- La altura del teclado SHALL calcularse con `window.visualViewport` (`innerHeight - height - offsetTop`, umbral de 80 px) y aplicarse como variable CSS `--keyboard-inset` sin provocar renders de React por evento de viewport.
- `app/layout.tsx` SHALL declarar `viewport.interactiveWidget = 'resizes-content'` como apoyo.
- El hook SHALL limpiar listeners, `requestAnimationFrame` y la variable CSS al desmontar.

## Acceptance Criteria

1. `isStationOpen` usa reloj formateado cacheado y horarios parseados cacheados; los tests con hora fija (invierno/verano, cruce de medianoche, 24 h) pasan.
2. Un cambio de favorito o de combustible no provoca re-render de todos los marcadores/items ni re-parseo de coordenadas/precios. *(Cumplimiento parcial: los componentes memoizados evitan renders innecesarios, pero `buildStationViews` se recalcula completo al cambiar combustible/favoritos/reloj; ver Follow-ups en `tasks.md`.)*
3. En una CCAA grande, el número de marcadores montados se limita a los del viewport y el foco a una estación cercana/lejana sigue abriendo su popup. *(Filtrado por viewport verificado; foco lejano pendiente de prueba manual en navegador.)*
4. La lista con cientos de resultados muestra inicialmente como máximo 50, se amplía con «Ver más» y no importa `motion`.
5. No quedan imports de `@fortawesome/*`, `lodash/debounce` ni `motion`; `npm ls`/`package.json` no los incluyen.
6. El mapa muestra atribución OSM, iconos locales, marcadores con título/alt y encuadra las estaciones al cambiar de CCAA/búsqueda.
7. Se documenta una comparación antes/después (marcadores renderizados, tamaño de bundle/First Load JS de `next build`, impresión subjetiva de fluidez).
8. `npm test -- --run`, `npm run lint` y `npm run build` pasan.
9. En emulación móvil, con teclado simulado, la barra de filtros queda por encima del teclado, el input sigue visible y `scrollY` permanece en 0.

## Verificación

- **Tests:** `npm test -- --run` → 20 archivos, 126 tests pasan.
- **Lint:** `npm run lint` → 0 errores; único warning en el archivo generado `coverage/block-navigation.js`.
- **Build:** `npm run build` → correcto con Next.js 16.2.9.
- **First Load JS (ruta `/`, sin comprimir; `next build` → `.next/diagnostics/route-bundle-stats.json`):**
  - Antes (`origin/main` `63dd699`): 722.713 bytes.
  - Después (rama `perf/rendering-and-map` `9dd9018`): 540.308 bytes.
  - Diferencia: −182.405 bytes (−25,2 %).
- **Dependencias:** `npm ls @fortawesome/fontawesome-svg-core @fortawesome/free-solid-svg-icons @fortawesome/react-fontawesome lodash motion @types/lodash --depth=0` → vacío; sin imports en `app/`.
- **Navegador (headless):**
  - Carga inicial sin CCAA: no se solicita Leaflet ni el chunk del mapa.
  - Andalucía: 2.069 estaciones totales; al hacer zoom 11 se montan 87 marcadores (antes se montaban todas); iconos locales desde `/leaflet/`, atribución OSM y `title`/`alt` con rótulo y municipio.
  - Teclado móvil simulado de 320 px: viewport visual 844 → 524 px, input visible en 432–471 px, `scrollY = 0`; al cerrar teclado vuelve a 844 px.
- **Limitaciones:** validación móvil realizada con emulación/`visualViewport` simulado, no en iPhone físico; el solapamiento preexistente de los controles de zoom de Leaflet con `.listHeader` en escritorio no se abordó en este bloque (resuelto después por `004-tailwind-redesign`).
