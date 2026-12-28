# Tasks: Pulido visual del mapa, la lista y los estados de carga

> Estado: implementado y verificado en `feat/004-tailwind-redesign`. Pendiente de merge/release.

## Lote 1 — Limpieza de información duplicada (Tasks 1-2)

### Task 1: Retirar `LocationInfo` y mostrar el radio en la lista
**Files:** `app/page.tsx`, `app/components/StationList/index.tsx`, `app/components/StationList/__tests__/StationList.test.tsx`, `app/components/LocationInfo/**`, `app/__tests__/page.test.tsx`.
- [x] Quitar el render de `<LocationInfo />` y eliminar el componente, CSS y test si no queda ningún consumidor.
- [x] Mostrar en la cabecera de `StationList` un badge `A 3 km de tu ubicación` solo con `useLocation`.
- [x] Actualizar los tests de página que esperaban el toast (`2 gasolineras.`) para esperar la cabecera de lista (`2 estaciones`).
- [x] Verificar que no hay anuncios duplicados de conteo/media y que el estado de carga conserva un único `role="status"`.

### Task 2: Unificar formato de precio y delta
**Files:** `app/utils/priceFormat.ts` (nuevo), `app/utils/__tests__/priceFormat.test.ts` (nuevo), `app/components/StationList/index.tsx`.
- [x] Extraer `formatPrice`/`formatDelta` (signo `+`/`−`, coma decimal, redondeo a 2 decimales, retorno nulo para cero/no finito).
- [x] Reutilizar el helper en `StationList` sin alterar sus textos ni colores actuales.
- [x] Añadir tests unitarios de valores positivos, negativos, cero, `NaN` y precios con coma.

## Lote 2 — Mapa: leyenda, foco y clusters (Tasks 3-5)

### Task 3: Leyenda accesible del mapa
**Files:** `app/components/MapLegend/index.tsx` (nuevo), `app/components/MapLegend/__tests__/MapLegend.test.tsx` (nuevo), `app/page.tsx`, `app/globals.css` si requiere ajuste.
- [x] Crear la leyenda con cuatro entradas (verde/amarillo/rojo/gris), texto completo y puntos de color.
- [x] Implementar apertura/cierre con botón `aria-expanded`/`aria-controls`; abierta por defecto en escritorio y cerrada en móvil con listener de media query.
- [x] Envolver el mapa en pantalla con contenedor `relative` y colocar la leyenda sin tapar zoom, atribución, panel de lista ni barra móvil.
- [x] Tests de estado inicial por viewport, toggle y textos accesibles; comprobar foco visible.

### Task 4: Halo visual del marcador enfocado
**Files:** `app/components/GasStationsMap/index.tsx`, `app/globals.css`, `app/components/GasStationsMap` tests si existen.
- [x] Pasar `focusedStation.IDEESS` a los `StationMarker` como `isFocused` y usar una caché de iconos enfocados por color con clase `station-marker-focused`.
- [x] Aplicar halo estático con color de acento y `zIndexOffset` suficiente para destacar el marcador seleccionado.
- [x] Añadir animación de pulso opcional desactivada en `prefers-reduced-motion`; verificar que el halo desaparece al limpiar foco o cambiar de estación.
- [x] Test de renderizado de icono enfocado/no enfocado y de que no se recrean iconos en cada render.

### Task 5: Clusters circulares y etiqueta `99+`
**Files:** `app/utils/mapClusters.ts`, `app/utils/__tests__/mapClusters.test.ts`, `app/components/GasStationsMap/index.tsx`, `app/globals.css`.
- [x] Exportar `getClusterLabel(count)` con `99+` para más de 99 y `getClusterDiameter(label)` con tamaños constantes por longitud.
- [x] Construir `L.divIcon` con `iconSize: [size, size]` e `iconAnchor` centrado en ambos ejes; mantener caché.
- [x] Ajustar `.station-cluster` para círculo perfecto (`aspect-ratio: 1`, centrado flex, `line-height: 1`).
- [x] Tests de etiqueta/tamaño para 1-99 y >99, y comprobar que el clic sigue haciendo `fitBounds` con `maxZoom: 16`.

## Lote 3 — Popup y skeleton de carga (Tasks 6-7)

### Task 6: Precio protagonista en `StationCard`
**Files:** `app/components/StationCard/index.tsx`, `app/components/StationCard/__tests__/StationCard.test.tsx`, `app/components/GasStationsMap/index.tsx`.
- [x] Añadir `averagePrice?: number` a `StationCardProps` y pasar la media desde el mapa.
- [x] Renderizar bloque principal con etiqueta del combustible seleccionado, precio grande mono/tabular y `N/D` si falta.
- [x] Mostrar delta frente a la media con `formatDelta` y colores de señal; omitir negocios si es cero/no finito.
- [x] Excluir el combustible protagonista de la rejilla `dl` y conservar resto de filas, horario, distancia y enlace a Google Maps.
- [x] Actualizar tests del componente para el bloque principal, delta y accesibilidad.

### Task 7: Skeletons de carga en la lista
**Files:** `app/components/StationList/index.tsx`, `app/components/StationList/__tests__/StationList.test.tsx`, `app/page.tsx`, `app/__tests__/page.test.tsx`.
- [x] Añadir prop `loading` a `StationList` y pasarla desde `page.tsx`.
- [x] Renderizar cabecera y 3-4 filas skeleton con la misma estructura/posición responsive que la lista real, marcadas `aria-hidden`.
- [x] Aplicar animación solo con `motion-safe` y desactivarla en `prefers-reduced-motion`; evitar saltos de layout.
- [x] Mantener el texto de estado de la página como único anuncio y ocultar el skeleton al cargar datos/error/vacío; no mostrarlo cuando la estación viene de caché sin `loading`.
- [x] Tests de skeleton visible con `loading=true`, ausente con `loading=false` y sin duplicar textos de estado.

## Lote 4 — Verificación y documentación (Tasks 8-9)

### Task 8: Documentación visual
**Files:** `DESIGN.md`, `constitution/ROADMAP.md`, `features/004-tailwind-redesign` si se referencia.
- [x] Documentar en `DESIGN.md` la leyenda del mapa, el halo de foco, el bloque de precio protagonista, los clusters circulares y el skeleton.
- [x] Actualizar ROADMAP con las mejoras de pulido visual entregadas.
- [x] Revisar que no quedan referencias activas a `LocationInfo` en código, tests, `DESIGN.md`, `ROADMAP.md` ni `docs/TESTING.md`.

### Task 9: Verificación final
- [x] Ejecutar `npm test -- --run`, `npm run lint` y `npm run build`.
- [x] Verificar en `agent-browser` escritorio `1440×1000`: leyenda sin solapamientos, precio protagonista en popup, halo al seleccionar estación, clusters circulares.
- [x] Verificar en móvil `390×844`: leyenda colapsable, skeleton durante carga, popup y barra fija sin solapamientos.
- [x] Comprobar `prefers-reduced-motion` y que no hay errores de consola.

## Follow-ups

- [ ] Revisar con datos reales si el tamaño de fuente de los clusters sigue siendo legible en pantallas de alta densidad.
- [ ] Evaluar si el halo de foco debe permanecer tras cerrar el popup o limpiarse al hacer clic en el mapa.
- [ ] Confirmar visualmente el skeleton con conexión lenta real además de la emulación de red.
