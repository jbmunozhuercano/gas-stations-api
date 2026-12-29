# Spec: Renderizado bajo demanda de popups del mapa

## Estado

Propuesto — pendiente de implementar. Depende de `003-rendering-performance` (viewport y clustering), `006-visual-polish-map-list` (precio protagonista en `StationCard`) y `007-persistent-cache-render` (vistas estables). Versión objetivo: siguiente minor posterior a `3.0.0`.

## Goal

Reducir el coste de montar el mapa cuando hay muchos marcadores visibles: hoy cada `StationMarker` monta un `<Popup>` con un `StationCard` completo aunque nadie haya abierto el popup. Renderizar el contenido solo cuando el popup está abierto mantiene la misma experiencia y accesibilidad con menos árbol React y menos trabajo por cambio de viewport/zoom.

## Contexto y estado de partida

- `app/components/GasStationsMap/index.tsx` renderiza un `StationMarker` por estación visible y cada uno incluye:
  ```tsx
  <Marker ...>
    <Popup autoPanPaddingTopLeft={popupPadding}>
      <StationCard ... />
    </Popup>
  </Marker>
  ```
- En una vista de calle con decenas o cientos de marcadores visibles, todos los `StationCard` se montan en el DOM de React/Leaflet aunque solo uno pueda estar abierto.
- `MapController` abre el popup de la estación enfocada con `marker.openPopup()`, por lo que el `<Popup>` debe seguir vinculado al marcador aunque su contenido no se monte hasta que se abra.
- `StationCard` es memoizado y contiene el bloque de precio protagonista, filas de combustible, favorito, enlace a Google Maps y, si se implementa `008-share-open-savings`, el botón de compartir. El popup se posiciona con `autoPanPaddingTopLeft` y se apoya en el tamaño real del contenido.
- Los tests actuales de `GasStationsMap`/`StationCard` pueden asumir que el contenido del popup existe para todos los marcadores; habrá que actualizarlos.

## Non-Goals

- No se cambia el clustering, el filtrado por viewport, el `fitBounds`, el zoom máximo ni el halo de foco.
- No se sustituye Leaflet Popup por un overlay React propio ni se cambia el diseño visual del popup.
- No se virtualizan marcadores ni se introduce `leaflet.markercluster`.
- No se añade service worker, caché de teselas ni cambios en la API o en la caché de estaciones.
- No se cambia el número máximo de popups simultáneos de Leaflet (Leaflet mantiene uno abierto por mapa por defecto) ni se permite abrir varios popups a la vez.

## Requirements

### REQ-001: Montar `StationCard` solo con el popup abierto

- `StationMarker` SHALL mantener el `<Popup>` vinculado al marcador para que `marker.openPopup()` y el clic nativo sigan funcionando, pero NO SHALL montar `StationCard` (ni sus botones, filas, iconos SVG o enlaces) hasta que el popup de ese marcador esté abierto.
- El contenido SHALL montarse cuando Leaflet emita la apertura (clic en el marcador o `marker.openPopup()` programático desde `MapController`) y SHALL desmontarse al cerrarse el popup.
- En un mapa con varios marcadores visibles, el DOM SHALL contener como máximo un `StationCard` de popup abierto a la vez (el del popup activo). Ningún otro marcador SHALL exponer controles interactivos ocultos del popup.
- Al enfocar una estación desde la lista o desde una URL `?station=...`, el flujo `MapController` → `marker.openPopup()` SHALL seguir abriendo el popup con el `StationCard` completo, sin requerir un segundo clic ni un segundo `focusNonce`.
- El popup abierto SHALL conservar:
  - el encabezado con el nombre de la estación y estado `Cerrada` cuando aplique;
  - favorito, compartir (si existe), enlace a Google Maps y filas de combustible;
  - el bloque de precio protagonista y el delta/ahorro;
  - el botón de cierre y la accesibilidad existente (encabezado, labels, `role` de los controles).
- Cerrar el popup SHALL desmontar el contenido y liberar el árbol React asociado; volver a abrirlo SHALL montarlo de nuevo con los props vigentes.

### REQ-002: Estabilidad y rendimiento de marcadores

- El estado de apertura SHALL ser local al marcador o estar aislado de forma que abrir/cerrar un popup no provoque el re-render de todos los demás `StationMarker` ni la reconstrucción de clusters.
- Los `eventHandlers` del marcador (por ejemplo `popupopen`/`popupclose`) y callbacks asociados SHALL ser estables (`useCallback`/`useMemo`) para no romper la memoización de `StationMarker`.
- La apertura del popup no SHALL recrear iconos de marcador ni recalcular `visibleStations`/`clusters`; las cachés de iconos y la lógica de clustering se mantienen intactas.
- El tamaño y posicionamiento del popup SHALL ser correctos tras montar el contenido de forma diferida:
  - el `autoPanPaddingTopLeft` actual SHALL conservarse;
  - si el contenido montado cambia el tamaño del popup, se SHALL actualizar la geometría de Leaflet (por ejemplo `popup.update()` tras el montaje) para evitar popups recortados, desplazados o fuera de la vista;
  - no SHALL quedar un popup vacío visible de forma permanente.
- No se SHALL añadir un segundo `role="status"` ni anuncios duplicados al abrir el popup; el foco y la lectura accesible del contenido se conservan como hasta ahora.

### REQ-003: Tests, medición y documentación

- Se SHALL añadir un test de componente que renderice varios marcadores y verifique que:
  - antes de abrir un popup no se renderiza ningún `StationCard`;
  - al abrir un popup solo se renderiza el `StationCard` de ese marcador;
  - al cerrarlo se desmonta;
  - el enfoque programático (`focusedStation`/`focusNonce`) abre el popup y muestra su tarjeta.
- Se SHALL medir en navegador el impacto con una comunidad grande y un nivel de zoom con muchos marcadores visibles, registrando al menos:
  - número de `StationCard`/encabezados de estación montados antes y después;
  - tiempo de commit/render inicial del mapa (React Profiler o panel Performance) antes y después;
  - confirmación de que el popup enfocado se abre, se posiciona y se cierra correctamente.
- Se SHALL documentar en la verificación de esta feature la medición y actualizar `DESIGN.md` solo si cambia el comportamiento visible; `constitution/ROADMAP.md`/`docs/TESTING.md` se actualizarán al implementar.

## Acceptance Criteria

1. Con varios marcadores visibles y ningún popup abierto, el DOM no contiene ningún `StationCard` de popup ni controles interactivos ocultos de popups cerrados.
2. Al pulsar un marcador o enfocar una estación desde la lista/URL se abre su popup y se monta un único `StationCard` con todos sus datos y acciones.
3. Al cerrar el popup su `StationCard` se desmonta; al reabrirlo vuelve a montarse con los datos actualizados.
4. Abrir/cerrar un popup no recalcula clusters, no recrea iconos de marcador ni re-renderiza el resto de marcadores de forma apreciable.
5. El popup diferido conserva `autoPanPaddingTopLeft`, se posiciona correctamente y no queda vacío tras el montaje.
6. Los tests nuevos y existentes de mapa/componentes pasan junto con `npm test -- --run`, `npm run lint` y `npm run build`.
7. La verificación en navegador documenta la reducción de `StationCard` montados y la medición de rendimiento antes/después en escritorio y móvil.

## Verificación

- Pendiente de implementación. Se completará con tests de montaje/desmontaje de popups, medición en `agent-browser`/React Profiler y resultados de test, lint y build.
