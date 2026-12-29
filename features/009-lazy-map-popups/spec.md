# Spec: Renderizado bajo demanda de popups del mapa

## Estado

Implementado en `feat/004-tailwind-redesign`. Depende de `003-rendering-performance` (viewport y clustering), `006-visual-polish-map-list` (precio protagonista en `StationCard`) y `007-persistent-cache-render` (vistas estables). Versión objetivo: siguiente minor posterior a `3.0.0`.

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

- Implementación en `feat/004-tailwind-redesign`: `StationMarker` mantiene el `<Popup>` enlazado al marcador, escucha `popupopen`/`popupclose` con `eventHandlers` estables y monta `StationCard` solo mientras el popup está abierto; al abrir ejecuta `popup.update()` para recalcular la geometría. `MapController` reintenta la apertura de la estación enfocada hasta que su marcador está registrado en el zoom de foco (16), evitando perderla si todavía forma parte de un cluster tras `flyTo`.
- Tests: `npm test -- --run` → 34 archivos / 267 tests OK. Nuevo `app/components/GasStationsMap/__tests__/GasStationsMapPopupLifecycle.test.tsx` (5 tests): sin popup no hay `StationCard`; abrir monta una única tarjeta, `popup.update()` actualiza geometría, cerrar desmonta y abrir otro deja solo la nueva; reabrir monta con props actualizados (`favoriteIds`); foco programático abre el popup, incluido el caso de un marcador que se registra tarde.
- Estática: `npm run lint` → 0 errores (1 warning preexistente en `coverage/block-navigation.js`); `npm run build` → compilación, TypeScript y generación estática correctas.
- Medición en navegador con `agent-browser` (`1440×1000`, `/?ccaa=01`, baseline `849fafa` en `:3011` frente a la implementación en `:3012`):
  - `react-leaflet` `5.0.0` ya evitaba montar `StationCard` antes de la primera apertura porque el portal solo existe cuando Leaflet crea `_contentNode`: estado inicial medido `0` encabezados DOM y `0` fibras `StationCard` en baseline y después (no `1` por marcador como asumía el contexto). El cambio garantiza el desmontaje al cerrar: tras abrir y cerrar un popup el baseline conservaba `1` fibra `StationCard` montada sin DOM visible; la implementación la reduce a `0` fibras y `0` nodos.
  - Perfil React inicial (`/?ccaa=01`, 131 iconos de marcador visibles incluyendo clusters, 163 clusters): baseline `GasStationsMap` 25,3 ms totales / 11,5 ms propios y `StationMarker` 2,0 ms para 9 marcadores; implementación 26,9 ms / 12,8 ms y 2,1 ms. Sin reducción medible en el montaje inicial por el portal de react-leaflet; sobrecoste despreciable (~1,6 ms).
  - Vista densa al zoom `15` enfocando Sevilla (`station=7158` + zoom-out, 49 marcadores visibles y 0 clusters): perfil de interacción `GasStationsMap` 50,5 ms → 54,0 ms y `StationMarker` 11,1 ms → 12,2 ms.
- Escritorio: `?ccaa=01&station=5798` abre 1 tarjeta `REPSOL` con compartir/favorita, enlaces y ahorro; `q=Sevilla` + clic en el primer resultado de la lista abre 1 tarjeta `PERTROPRIX`; cerrar deja `0` tarjetas/botones/enlaces dentro del popup; pulsar un marcador visible y cerrar/reabrir mantiene como máximo una tarjeta; el popup queda dentro del mapa (`top 202`, `bottom 750` en mapa `101..801`) y sin overflow horizontal.
- Móvil `390×844`: el foco por URL `?ccaa=01&station=5798` abre 1 tarjeta `REPSOL` tras el reintento de foco; clic en marcador abre/cierra correctamente y no hay overflow horizontal (`scrollWidth 375`, `innerWidth 390`). Nota preexistente: la tarjeta mide 548 px y el contenedor del mapa 456 px, por lo que el popup se recorta verticalmente en el mapa (`bottom 630` frente a `map bottom 521`); el baseline muestra el mismo recorte, no lo introduce el montaje diferido y queda fuera de alcance al no cambiar el diseño visual del popup. Consola sin errores.
