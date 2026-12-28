# Spec: Pulido visual del mapa, la lista y los estados de carga

## Estado

Implementado en `feat/004-tailwind-redesign` (pendiente de merge/release). Parte de `feat/004-tailwind-redesign` y de las mejoras de listado/mapa de esa rama. Versión objetivo: siguiente minor posterior a `3.0.0`.

## Goal

Eliminar ruido visual y duplicidades en la interfaz, reforzar la lectura del mapa y del precio seleccionado, y sustituir los estados de carga genéricos por placeholders coherentes con el diseño actual sin alterar la lógica de datos ni la accesibilidad.

## Contexto y estado de partida

- `StationList` ya muestra en su cabecera el número de estaciones, el combustible de orden y la media; sin embargo, `LocationInfo` sigue apareciendo como toast flotante durante 5 s con el conteo y la media, duplicando esa información y anunciándose de nuevo por `aria-live`.
- `GasStationsMap` colorea marcadores según `getMarkerColor` (`green` < media, `yellow` = media, `red` > media, `grey` cerrada), pero no existe leyenda visible de esos colores.
- Al seleccionar una estación desde la lista, el mapa hace `flyTo` y abre el popup, pero el marcador no tiene un estado visual destacado más allá del popup.
- `StationCard` muestra todos los combustibles con el mismo peso y solo resalta el seleccionado con color de texto; el popup puede dar más protagonismo al precio relevante.
- Los clusters usan un `divIcon` con ancho variable según la longitud del número (`34/40/46/54px`) y etiqueta `999+`; en algunos casos el contenedor deja de ser circular.
- Durante la carga de estaciones se muestra un toast superpuesto «Cargando gasolineras…», pero la lista no muestra placeholders con la forma de las tarjetas.
- La verificación de 004 dejó pendientes de pulido visual el toast duplicado y la leyenda; las propuestas se documentan aquí para implementarlas de forma atómica.

## Non-Goals

- No se cambia la lógica de clustering, viewport, foco, favoritos, geolocalización ni el fetch de datos.
- No se modifica la paleta base, la tipografía ni los tokens de `app/globals.css` más allá de los estilos necesarios para leyenda, halo, skeleton y clusters.
- No se añade librería de animaciones ni iconos; se usan SVG inline y CSS.
- No se introduce un rediseño de cabecera, footer o barra de filtros.
- No se cambia el texto de precios ni el formato monetario existente (coma decimal, `€`, `N/D`).

## Requirements

### REQ-001: Eliminar el toast duplicado de información

- `app/page.tsx` SHALL dejar de renderizar `LocationInfo`.
- La información de ubicación activa (radio de 3 km) SHALL mostrarse de forma compacta en la cabecera de `StationList` cuando `useLocation` sea `true`, como texto o badge (`A 3 km de tu ubicación`), sin repetir el conteo ni la media que ya están en la cabecera.
- `app/components/LocationInfo` y su test SHALL eliminarse si no quedan consumidores.
- La página SHALL conservar un único anuncio accesible de carga (`role="status"`) y no duplicar anuncios de conteo/media.

### REQ-002: Leyenda accesible de colores del mapa

- SHALL existir una leyenda del mapa con los cuatro estados:
  - Verde: `Abierta · precio inferior a la media`.
  - Amarillo: `Abierta · precio igual a la media`.
  - Rojo: `Abierta · precio superior a la media`.
  - Gris: `Cerrada`.
- La leyenda SHALL colocarse sobre el mapa, sin tapar los controles de zoom (arriba a la izquierda), la atribución de OpenStreetMap (abajo a la derecha), el panel de lista de escritorio ni la barra fija móvil.
- En escritorio SHALL estar visible por defecto; en móvil SHALL poder mostrarse/ocultarse con un botón accesible (`aria-expanded`, `aria-controls`) para no reducir el área útil del mapa.
- Cada entrada SHALL incluir un punto de color y texto; no SHALL depender solo del color para transmitir el significado.
- La leyenda SHALL usar tokens Tailwind existentes (`surface`, `line`, `ink`, colores `signal-*`) y respetar `prefers-reduced-motion` si tiene transición.

### REQ-003: Halo visual del marcador enfocado

- Cuando una estación se selecciona desde la lista y el mapa abre su popup, su marcador SHALL mostrar un halo/contorno destacado usando el color de acento del tema.
- El halo SHALL aplicarse solo al marcador enfocado, mantenerse mientras siga siendo `focusedStation` y desaparecer al limpiar la selección o enfocar otra estación.
- El halo SHALL usar una clase CSS y un icono enfocado cacheado por color; no SHALL crear iconos nuevos en cada render ni recargar iconos SVG adicionales.
- La animación de pulso, si se usa, SHALL desactivarse con `prefers-reduced-motion: reduce`; el estado enfocado seguirá siendo visible de forma estática.
- El popup, el título/alt del marcador y el comportamiento de foco existentes SHALL conservarse.

### REQ-004: Precio protagonista en el popup

- `StationCard`, cuando se usa en el popup del mapa, SHALL mostrar el precio del combustible seleccionado como bloque principal (precio grande en fuente mono/tabular, etiqueta del combustible y estado `N/D` si no hay precio).
- Si se proporciona la media (`averagePrice`), el bloque principal SHALL mostrar también la diferencia respecto a la media con el mismo formato de signo y color que la lista (`−` verde / `+` rojo), omitiéndola si es cero o no finita.
- La rejilla de detalles SHALL conservar municipio, C.P., horario, resto de combustibles y distancia; el combustible protagonista no SHALL duplicarse como fila de la rejilla.
- `StationCard` SHALL seguir siendo memoizado y accesible (nombre de estación como encabezado, precio legible por lector de pantalla, enlace a Google Maps con `aria-label`).

### REQ-005: Clusters siempre circulares y etiqueta compacta

- Los clusters del mapa SHALL renderizarse siempre como círculos (ancho = alto) para cualquier cantidad de estaciones.
- La etiqueta SHALL limitarse a `99+` cuando el conteo supere 99, manteniendo legibles los conteos de 1 a 99; el tamaño del círculo SHALL adaptarse a la longitud de la etiqueta sin deformar el círculo.
- El cálculo de etiqueta y tamaño SHALL extraerse a una función pura testeable; `getClusterIcon` mantendrá la caché por etiqueta/tamaño.
- El clic en un cluster SHALL conservar `fitBounds` con `maxZoom: 16`, el texto accesible `N gasolineras en esta zona. Pulsa para acercar` y la animación hover actual adaptada a círculo.

### REQ-006: Skeletons de carga en la lista

- Mientras `loading` sea `true` y exista una comunidad seleccionada, `StationList` SHALL mostrar un skeleton con la cabecera y al menos tres filas placeholder con la estructura visual de una tarjeta (corazón, texto, precio), sin datos reales.
- El skeleton SHALL ser `aria-hidden` salvo el texto de estado existente de la página (`Cargando gasolineras…`), para evitar anuncios duplicados.
- El skeleton SHALL ocupar espacio estable (sin saltos de layout) y su animación shimmer/pulso SHALL desactivarse con `prefers-reduced-motion`.
- Al terminar la carga (éxito o error), el skeleton SHALL desaparecer y dejar paso a la lista, al estado vacío o al error existentes.
- El skeleton no SHALL mostrarse cuando se sirven estaciones desde caché sin estado de carga.

## Acceptance Criteria

1. Al cargar estaciones ya no aparece el toast flotante duplicado; la cabecera de la lista muestra conteo, media y, si aplica, el radio de 3 km.
2. El mapa muestra una leyenda accesible con los cuatro colores; en móvil se abre/cierra con botón y no tapa controles ni barra fija.
3. Al pulsar una estación de la lista, su marcador muestra halo de foco estable y el halo se retira al limpiar o cambiar de estación.
4. El popup muestra el precio del combustible seleccionado como protagonista, con etiqueta, `N/D` si falta y delta frente a la media cuando aplica.
5. Los clusters son círculos en todos los tamaños, usan `99+` por encima de 99 y mantienen el clic de zoom.
6. Durante la carga se muestran skeletons de lista sin CLS ni anuncios duplicados; desaparecen al cargar o fallar.
7. Se mantienen los tests funcionales existentes actualizados y se añaden tests de las funciones/componentes nuevos.
8. Pasan `npm test -- --run`, `npm run lint` y `npm run build`; la verificación visual cubre escritorio `1440×1000` y móvil `390×844`.

## Verificación

- `npm test -- --run`: 27 archivos y 189 tests en verde.
- `npm run lint`: 0 errores (1 warning preexistente en `coverage/block-navigation.js`).
- `npm run build`: compilación y comprobación TypeScript correctas.
- Escritorio `1440×1000`: leyenda abierta por defecto sin solapamiento con zoom, atribución ni panel de lista; popup con combustible protagonista (`Gasolina 95`, `1,22€`) y delta (`−0,25 €`); marcador enfocado con halo estático/pulso y `z-index` destacado, sin aplicar filtro a la sombra; clusters circulares (`34×34`, `40×40`, `99+`, `border-radius: 999px`).
- Móvil `390×844`: leyenda cerrada por defecto y apertura/cierre con `aria-expanded`; panel desplegado encima del botón sin tapar atribución ni barra fija; skeleton con cabecera y 4 filas `aria-hidden` durante una carga simulada, con un único `role="status"` (`Cargando gasolineras…`), desmontado al terminar.
- `prefers-reduced-motion`: el pulso del halo queda en `animation-name: none` conservando el `drop-shadow` estático; sin errores en consola.
