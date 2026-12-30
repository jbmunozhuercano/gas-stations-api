# Spec: Claridad visual y accesibilidad entre mapa y lista

## Estado

Implementado en la rama `feat/004-tailwind-redesign`. Depende de `006-visual-polish-map-list` (halo de foco, clusters, leyenda), `007-persistent-cache-render` (`openById`, vistas estables) y `009-lazy-map-popups` (popup bajo demanda). Versión objetivo: siguiente minor posterior a `3.0.0`.

## Goal

Reforzar la conexión visual entre la lista y el mapa y eliminar la dependencia exclusiva del color en los marcadores: destacar en la lista la estación activa, señalar la estación más barata de los resultados con una marca textual/geométrica y añadir una pista no cromática para estaciones cerradas, manteniendo los cuatro colores y la leyenda existentes.

## Contexto y estado de partida

- `app/components/GasStationsMap/index.tsx` usa `getMarkerColor(isOpen, priceValue, averagePrice)` para elegir entre cuatro iconos SVG (`green`, `yellow`, `red`, `grey`) y añade el halo `station-marker-focused` al marcador enfocado. No hay ninguna marca adicional para la estación más barata ni un glifo que diferencie una estación cerrada sin depender del gris.
- `StationListItem` en `app/components/StationList/index.tsx` no recibe ni muestra el estado de estación activa; al seleccionar una estación desde la lista o desde el mapa, solo el marcador refleja el foco.
- `StationCard` en el popup muestra una insignia `Cerrada` cuando aplica, pero no indica si la estación es la más barata de los resultados.
- `MapLegend` muestra cuatro entradas con punto de color y texto; no incluye una marca para la estación más barata ni un símbolo asociado a cerrada.
- `StationList` dispone de `favoriteIds` y `openById`; `GasStationsMap` recibe las vistas y `averagePrice`, por lo que la información necesaria para calcular la más barata ya está disponible en `page.tsx`.
- Cambiar el combustible, la búsqueda, la ubicación o el filtro de abiertas modifica el conjunto de resultados y, por tanto, qué estación es la más barata.

## Non-Goals

- No se cambian los cuatro colores semánticos ni su significado (verde/amarillo/rojo/gris) ni se redefine `getMarkerColor`.
- No se añade un selector de estaciones más baratas ni un ranking; solo se marca la primera estación más barata de los resultados actuales.
- No se implementa navegación por teclado entre marcadores del mapa (follow-up separado de accesibilidad).
- No se modifica el clustering, el viewport, el `fitBounds`, el halo de foco ni el comportamiento del popup.
- No se rediseña la lista, la leyenda o la barra de filtros; se añaden estados y marcas con los tokens existentes.
- No se persiste la estación activa en `localStorage`; el estado activo deriva de `focusedStation`/URL.

## Requirements

### REQ-001: Estación activa sincronizada entre lista y mapa

- `StationList` SHALL recibir la estación enfocada actual (`focusedStationId?: string | null`) y marcar como activo el ticket correspondiente cuando su `IDEESS` coincida.
- El ticket activo SHALL mostrar un estado visual inequívoco que no dependa solo del color: por ejemplo borde/indicador lateral de acento, fondo suavizado y un texto o icono accesible; SHALL conservar el contraste y los estilos de hover/foco existentes.
- El control de la estación activa SHALL exponer `aria-current="true"` (o equivalente accesible) y un nombre accesible que permita identificarla como seleccionada; el estado no SHALL anunciarse repetidamente en cada render.
- Al seleccionar una estación desde la lista se mantiene el flujo actual (foco, popup, URL); al abrir el popup de un marcador del mapa, la estación SHALL convertirse en activa y reflejarse en la lista sin desplazar automáticamente el scroll de la lista.
- Si la estación activa no está entre los tickets visibles (por ejemplo favorites-only en escritorio, filtro de abiertas o límite de 50), no SHALL mostrarse ningún ticket activo incorrecto ni forzarse su inclusión en la lista.
- Cambiar de estación, limpiar búsqueda/selección o cambiar de comunidad SHALL actualizar o limpiar el estado activo de forma coherente con `focusedStation`.

### REQ-002: Marca de estación más barata

- La página SHALL calcular de forma determinista el `IDEESS` de la estación más barata de los resultados efectivos mostrados (tras búsqueda/ubicación y filtro de abiertas si existe) para el combustible seleccionado:
  - solo se consideran estaciones con precio finito;
  - se requiere al menos dos estaciones con precio finito para mostrar la marca;
  - se elige el precio más bajo y, en empate, el `IDEESS` lexicográficamente menor.
- El marcador de la estación más barata SHALL incluir una marca no cromática (por ejemplo estrella/insignia en el SVG o badge sobre el pin) además de su color semántico, y su `title`/`alt` accesible SHALL indicar `Más barata`.
- La marca de más barata SHALL ser compatible con el halo de foco y con los cuatro colores: si la estación más barata está enfocada, se SHALL conservar el halo y la marca; los iconos SHALL cachearse por combinación de color, foco y marca sin crear iconos nuevos en cada render.
- El ticket de la lista correspondiente SHALL mostrar una insignia textual `Más barata` (no solo color) junto al nombre o precio; el popup de esa estación SHALL mostrar la misma insignia en su encabezado.
- Al cambiar el conjunto de resultados (combustible, búsqueda, ubicación, filtro de abiertas o comunidad), la marca SHALL recalcularse sin quedar obsoleta; si dejan de cumplirse las condiciones, SHALL desaparecer.

### REQ-003: Estados de marcador no dependientes solo del color

- El marcador de una estación cerrada (`isOpen === false`) SHALL incluir una pista no cromática en el propio SVG/icono (por ejemplo una línea diagonal, una `×` o una forma distintiva) además del color gris, de modo que se distinga en condiciones de baja visión o daltonismo.
- Los marcadores abiertos o de estado desconocido conservarán su icono actual; la pista de cerrada no SHALL alterar el color semántico ni el tamaño/anchor del marcador de forma que rompa el clustering o el foco.
- El `title`/`alt` accesible del marcador SHALL incluir el estado cuando sea conocido: por ejemplo `{Rótulo} - {Municipio} · Cerrada` o `· Abierta`; si el estado es desconocido, se conservará el título actual.
- La leyenda del mapa SHALL reflejar la nueva simbología:
  - la entrada `Cerrada` incluirá el mismo glifo/patrón que el marcador, no solo el punto gris;
  - se añadirá una entrada para `Más barata` con el símbolo usado en el marcador;
  - se mantendrán las cuatro entradas semánticas actuales y el comportamiento colapsable en móvil, sin solapamientos con zoom, atribución, lista ni barra fija.
- Los tests de `MapLegend` y de iconos de marcador SHALL actualizarse para cubrir los nuevos glifos, títulos accesibles y caché.

## Acceptance Criteria

1. Al enfocar una estación desde la lista o desde su marcador, el ticket correspondiente aparece como activo con un indicador no cromático y `aria-current="true"`, sin desplazar el scroll de la lista.
2. Si la estación activa no está en la lista visible, ningún otro ticket se muestra como activo.
3. Con al menos dos estaciones con precio finito, la más barata muestra una marca no cromática en el marcador, una insignia `Más barata` en lista y popup, y el título accesible lo indica; los empates se resuelven por `IDEESS` menor.
4. La marca de más barata se recalcula al cambiar combustible, búsqueda, ubicación o filtro de abiertas y desaparece si no hay al menos dos precios finitos.
5. Una estación cerrada muestra un glifo distintivo en el marcador y en la leyenda; el título accesible incluye `Abierta`/`Cerrada` cuando se conoce el estado.
6. La leyenda incluye la entrada `Más barata` y conserva sus cuatro estados, el toggle móvil y la ausencia de solapamientos.
7. Los iconos de marcador se cachean por color/foco/marca y no se recrean en cada render; los tests de caché y accesibilidad pasan.
8. Pasan `npm test -- --run`, `npm run lint` y `npm run build`; la verificación en navegador cubre escritorio, móvil, foco, cambio de filtros y ausencia de solapamientos.

## Verificación

- Implementación en `feat/004-tailwind-redesign`: `app/utils/stationInsights.ts` calcula `getCheapestStationId` con precios finitos/positivos, mínimo dos estaciones y desempate por `IDEESS`; `page.tsx` lo deriva de las vistas efectivas y lo propaga a lista/mapa/popup. `StationList` marca el ticket activo con barra/borde/fondo de acento y `aria-current="true"`, y muestra la insignia textual `Más barata`; `StationCard` muestra la misma insignia junto a `Cerrada`; `MapLegend` añade `Más barata` y glifos no cromáticos para cerrada/más barata; `GasStationsMap` cachea iconos SVG por color/foco/más barata/cerrada, compone títulos accesibles con estado y `Más barata`, y notifica la selección una vez por apertura de popup mediante `onStationSelect`.
- Sincronización: al seleccionar un marcador, `handleMarkerSelect` actualiza `focusedStation` y limpia `sharedStationId` sin incrementar `focusNonce` ni hacer scroll; el ticket correspondiente se activa si está visible y ningún otro ticket se marca cuando queda oculto por filtros/favoritos/límite.
- Tests: `npm test -- --run` → 35 archivos / 285 tests OK. Se ampliaron tests de `stationInsights`, `GasStationsMap` (iconos/caché/títulos), `GasStationsMapPopupLifecycle` (selección única y badges), `StationList` (activo/insignia/convivencia), `StationCard`, `MapLegend` y `page` (recalculo de más barata por combustible/filtro abiertas y selección de marcador sin foco/scroll extra).
- Estática: `npm run lint` → 0 errores (1 warning preexistente en `coverage/block-navigation.js`); `npm run build` → compilación, TypeScript y generación estática correctas.
- Navegador con `agent-browser` (`1440×1000` y `390×844`, API del ministerio interceptada con 3 estaciones de Madrid y `?ccaa=13&q=madrid`):
  - Escritorio: la estación cerrada y más barata (`Atocha Cerrada`) muestra pin gris con `×` y estrella, título/alt `· Cerrada · Más barata`, insignia `Más barata` en lista y popup; la lista ordena por precio y el popup muestra la tarjeta.
  - Selección de marcador: clic en el pin activa el ticket (`aria-current="true"`, `estación activa`), actualiza `station=1002` en la URL y mantiene `scrollY` en 0; el popup muestra `Más barata` y `Cerrada`.
  - Cambio de combustible a Gasóleo A: la más barata pasa a `Aviation Barata` (pin verde con estrella y sin `×`, insignia en su ticket); `Atocha Cerrada` conserva `×`/`Cerrada` pero pierde la estrella y el ticket activo anterior sigue activo. El cambio de filtro se cubrió en tests de página.
  - Leyenda: cinco entradas (`Abierta` ×3, `Cerrada` con `×`, `Más barata` con estrella); en móvil colapsa, se expande sin solaparse con zoom, atribución, lista ni barra fija; sin overflow horizontal.
  - Consola sin errores de aplicación (solo logs informativos de Next/React DevTools/HMR).
