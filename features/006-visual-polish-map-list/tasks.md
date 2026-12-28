# Tasks: Pulido visual del mapa, la lista y los estados de carga

> Estado: propuesto, pendiente de implementación tras integrar `004-tailwind-redesign`. Ejecutar en orden de lotes.

## Lote 1 — Limpieza de información duplicada (Tasks 1-2)

### Task 1: Retirar `LocationInfo` y mostrar el radio en la lista
**Files:** `app/page.tsx`, `app/components/StationList/index.tsx`, `app/components/StationList/__tests__/StationList.test.tsx`, `app/components/LocationInfo/**`, `app/__tests__/page.test.tsx`.
- [ ] Quitar el render de `<LocationInfo />` y eliminar el componente, CSS y test si no queda ningún consumidor.
- [ ] Mostrar en la cabecera de `StationList` un badge `A 3 km de tu ubicación` solo con `useLocation`.
- [ ] Actualizar los tests de página que esperaban el toast (`2 gasolineras.`) para esperar la cabecera de lista (`2 estaciones`).
- [ ] Verificar que no hay anuncios duplicados de conteo/media y que el estado de carga conserva un único `role="status"`.

### Task 2: Unificar formato de precio y delta
**Files:** `app/utils/priceFormat.ts` (nuevo), `app/utils/__tests__/priceFormat.test.ts` (nuevo), `app/components/StationList/index.tsx`.
- [ ] Extraer `formatPrice`/`formatDelta` (signo `+`/`−`, coma decimal, redondeo a 2 decimales, retorno nulo para cero/no finito).
- [ ] Reutilizar el helper en `StationList` sin alterar sus textos ni colores actuales.
- [ ] Añadir tests unitarios de valores positivos, negativos, cero, `NaN` y precios con coma.

## Lote 2 — Mapa: leyenda, foco y clusters (Tasks 3-5)

### Task 3: Leyenda accesible del mapa
**Files:** `app/components/MapLegend/index.tsx` (nuevo), `app/components/MapLegend/__tests__/MapLegend.test.tsx` (nuevo), `app/page.tsx`, `app/globals.css` si requiere ajuste.
- [ ] Crear la leyenda con cuatro entradas (verde/amarillo/rojo/gris), texto completo y puntos de color.
- [ ] Implementar apertura/cierre con botón `aria-expanded`/`aria-controls`; abierta por defecto en escritorio y cerrada en móvil con listener de media query.
- [ ] Envolver el mapa en pantalla con contenedor `relative` y colocar la leyenda sin tapar zoom, atribución, panel de lista ni barra móvil.
- [ ] Tests de estado inicial por viewport, toggle y textos accesibles; comprobar foco visible.

### Task 4: Halo visual del marcador enfocado
**Files:** `app/components/GasStationsMap/index.tsx`, `app/globals.css`, `app/components/GasStationsMap` tests si existen.
- [ ] Pasar `focusedStation.IDEESS` a los `StationMarker` como `isFocused` y usar una caché de iconos enfocados por color con clase `station-marker-focused`.
- [ ] Aplicar halo estático con color de acento y `zIndexOffset` suficiente para destacar el marcador seleccionado.
- [ ] Añadir animación de pulso opcional desactivada en `prefers-reduced-motion`; verificar que el halo desaparece al limpiar foco o cambiar de estación.
- [ ] Test de renderizado de icono enfocado/no enfocado y de que no se recrean iconos en cada render.

### Task 5: Clusters circulares y etiqueta `99+`
**Files:** `app/utils/mapClusters.ts`, `app/utils/__tests__/mapClusters.test.ts`, `app/components/GasStationsMap/index.tsx`, `app/globals.css`.
- [ ] Exportar `getClusterLabel(count)` con `99+` para más de 99 y `getClusterDiameter(label)` con tamaños constantes por longitud.
- [ ] Construir `L.divIcon` con `iconSize: [size, size]` e `iconAnchor` centrado en ambos ejes; mantener caché.
- [ ] Ajustar `.station-cluster` para círculo perfecto (`aspect-ratio: 1`, centrado flex, `line-height: 1`).
- [ ] Tests de etiqueta/tamaño para 1-99 y >99, y comprobar que el clic sigue haciendo `fitBounds` con `maxZoom: 16`.

## Lote 3 — Popup y skeleton de carga (Tasks 6-7)

### Task 6: Precio protagonista en `StationCard`
**Files:** `app/components/StationCard/index.tsx`, `app/components/StationCard/__tests__/StationCard.test.tsx`, `app/components/GasStationsMap/index.tsx`.
- [ ] Añadir `averagePrice?: number` a `StationCardProps` y pasar la media desde el mapa.
- [ ] Renderizar bloque principal con etiqueta del combustible seleccionado, precio grande mono/tabular y `N/D` si falta.
- [ ] Mostrar delta frente a la media con `formatDelta` y colores de señal; omitir negocios si es cero/no finito.
- [ ] Excluir el combustible protagonista de la rejilla `dl` y conservar resto de filas, horario, distancia y enlace a Google Maps.
- [ ] Actualizar tests del componente para el bloque principal, delta y accesibilidad.

### Task 7: Skeletons de carga en la lista
**Files:** `app/components/StationList/index.tsx`, `app/components/StationList/__tests__/StationList.test.tsx`, `app/page.tsx`, `app/__tests__/page.test.tsx`.
- [ ] Añadir prop `loading` a `StationList` y pasarla desde `page.tsx`.
- [ ] Renderizar cabecera y 3-4 filas skeleton con la misma estructura/posición responsive que la lista real, marcadas `aria-hidden`.
- [ ] Aplicar animación solo con `motion-safe` y desactivarla en `prefers-reduced-motion`; evitar saltos de layout.
- [ ] Mantener el texto de estado de la página como único anuncio y ocultar el skeleton al cargar datos/error/vacío; no mostrarlo cuando la estación viene de caché sin `loading`.
- [ ] Tests de skeleton visible con `loading=true`, ausente con `loading=false` y sin duplicar textos de estado.

## Lote 4 — Verificación y documentación (Tasks 8-9)

### Task 8: Documentación visual
**Files:** `DESIGN.md`, `constitution/ROADMAP.md`, `features/004-tailwind-redesign` si se referencia.
- [ ] Documentar en `DESIGN.md` la leyenda del mapa, el halo de foco, el bloque de precio protagonista, los clusters circulares y el skeleton.
- [ ] Actualizar ROADMAP con las mejoras de pulido visual entregadas.
- [ ] Revisar que las referencias a `LocationInfo` en documentación/tests ya no existen.

### Task 9: Verificación final
- [ ] Ejecutar `npm test -- --run`, `npm run lint` y `npm run build`.
- [ ] Verificar en `agent-browser` escritorio `1440×1000`: leyenda sin solapamientos, precio protagonista en popup, halo al seleccionar estación, clusters circulares.
- [ ] Verificar en móvil `390×844`: leyenda colapsable, skeleton durante carga, popup y barra fija sin solapamientos.
- [ ] Comprobar `prefers-reduced-motion` y que no hay errores de consola.

## Follow-ups

- [ ] Revisar con datos reales si el tamaño de fuente de los clusters sigue siendo legible en pantallas de alta densidad.
- [ ] Evaluar si el halo de foco debe permanecer tras cerrar el popup o limpiarse al hacer clic en el mapa.
- [ ] Confirmar visualmente el skeleton con conexión lenta real además de la emulación de red.
