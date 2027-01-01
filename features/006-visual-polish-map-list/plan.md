# Plan: Pulido visual del mapa, la lista y los estados de carga

## Estado

Implementado y mergeado en `main` mediante PR #43. Detalle de requisitos en `spec.md`. Depende de `004-tailwind-redesign`.

## Dependencia

Asume el diseño Tailwind v4 y los componentes actuales: `StationList` con cabecera de conteo/media, `GasStationsMap` con clustering/viewport/foco, `StationCard` memoizado y `LocationInfo` todavía renderizado desde `page.tsx`.

## Architecture

### 1. Retirar `LocationInfo` y conservar el contexto de ubicación

- Eliminar el render de `<LocationInfo />` en `app/page.tsx` y borrar `app/components/LocationInfo/{index.tsx,LocationInfo.module.css,__tests__/LocationInfo.test.tsx}` si no queda ningún consumidor.
- Añadir en la cabecera de `StationList` un indicador compacto dependiente de `useLocation`:
  ```tsx
  {useLocation && (
    <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[0.62rem] font-medium text-accent">
      A 3 km de tu ubicación
    </span>
  )}
  ```
- Mantener el texto de conteo/media existente y actualizar `page.test.tsx` para esperar la cabecera de la lista (`2 estaciones`) en lugar del toast (`2 gasolineras.`).
- No añadir nuevos `role="status"`; el único anuncio de carga sigue siendo el de `page.tsx`.

### 2. Leyenda del mapa

- Crear `app/components/MapLegend/index.tsx`:
  - Lista de cuatro entradas con punto de color (`bg-signal-green`, `bg-signal-yellow`, `bg-signal-red`, `bg-signal-grey`) y texto completo.
  - Estado local `open`; en escritorio inicializa abierto (`matchMedia('(min-width: 1024px)')`) y escucha cambios de media; en móvil inicia cerrado.
  - Botón `type="button"` con `aria-expanded` y `aria-controls`; panel con `id` estable y texto alternativo; no depende solo del color.
  - Estilos Tailwind: superficie `bg-surface/95`, borde `border-line`, sombra `shadow-float`, `text-[0.68rem]`, z-index por encima de controles Leaflet pero por debajo de popups/pinzas.
- En `app/page.tsx`, envolver `<GasStationsMap />` en un contenedor `relative` y renderizar `<MapLegend />` como hermano superpuesto:
  - Escritorio: `absolute bottom-3 left-3 z-[1005]`, con panel abierto por defecto.
  - Móvil: botón compacto en la misma esquina; el panel desplegable se apila encima mediante `flex-col-reverse` y no tapa atribución ni barra fija.
- Alternativa si el wrapper afecta al sizing de Leaflet: mantener las clases de altura en el wrapper y pasar `h-full w-full` al `MapContainer`; verificar en navegador antes de cerrar la tarea.

### 3. Halo del marcador enfocado

- Pasar `focusedStation` ya existente; derivar `focusedIdeess = focusedStation?.IDEESS` y pasarlo a los `StationMarker` como `isFocused`.
- En `GasStationsMap`, mantener una caché `focusedMarkerIcons` por color creando `L.Icon` con `className: 'station-marker-focused'` o reutilizar `createMarkerIcon` añadiendo clase; no crear instancias por render.
- En `app/globals.css`:
  - `.station-marker-focused { filter: drop-shadow(0 0 2px #fff) drop-shadow(0 0 6px var(--color-accent)); }`
  - Animación opcional `marker-focus` sobre `filter`; dentro de `prefers-reduced-motion: reduce` se desactiva y queda el filtro estático.
- Asegurar que el marcador enfocado mantiene `zIndexOffset`/orden visual suficiente para no quedar bajo otros marcadores (Leaflet permite `zIndexOffset` en `Marker`).
- Mantener `MapController` sin cambios de comportamiento; el halo depende del estado de página y desaparece al limpiar foco.

### 4. Precio protagonista en `StationCard`

- Extraer/utilizar un helper de formato de delta compartido con `StationList` (por ejemplo `app/utils/priceFormat.ts`: `formatPrice`, `formatDelta`) para evitar duplicar signos/redondeo.
- Ampliar `StationCardProps` con `averagePrice?: number`.
- Al inicio del cuerpo de la tarjeta, antes de la rejilla:
  - Calcular el combustible protagonista a partir de `highlightFuelKey` (por defecto el primero disponible o `Precio Gasolina 95 E5`).
  - Mostrar etiqueta, precio grande (`font-mono text-2xl font-semibold tabular-nums`) y delta vs media si `averagePrice` finito y distinto de cero, con colores `signal-green`/`signal-red`.
  - Excluir ese combustible de `fuelRows` para no duplicarlo; el resto se mantiene en la rejilla `dl`.
  - Si no hay precio, mostrar `N/D` sin delta.
- `GasStationsMap` pasa `averagePrice` ya disponible a `StationCard`.
- Actualizar `StationCard.test.tsx` para el bloque protagonista, delta y ausencia de fila duplicada.

### 5. Clusters circulares

- En `app/utils/mapClusters.ts` (o helper puro exportado desde allí):
  - `getClusterLabel(count): string` → `count > 99 ? '99+' : String(count)`.
  - `getClusterDiameter(label): number` → tamaño constante por longitud (`2` caracteres `34`, `3` caracteres `40`, `4` caracteres `46`), siempre `iconSize: [size, size]` e `iconAnchor: [size / 2, size / 2]`.
- En `GasStationsMap.getClusterIcon`, usar esas funciones y cachear por etiqueta/tamaño; `className: 'station-cluster-icon'`, HTML `<span class="station-cluster">...</span>`.
- En `globals.css`, garantizar `aspect-ratio: 1`, `width/height: 100%`, `display:flex`, `align-items/justify-content:center`, `line-height:1`; retirar el `padding-top: 2px` si ya no es necesario para el centrado óptico; mantener hover `scale(1.06)` y colores actuales.
- Tests unitarios de `getClusterLabel`/`getClusterDiameter` y de la integración de clusters existente.

### 6. Skeletons de lista

- Añadir `loading?: boolean` a `StationListProps` y pasarlo desde `page.tsx` (`loading={loading}`).
- Cuando `loading` y haya comunidad seleccionada:
  - Renderizar un contenedor de lista con la misma posición/clases responsive que la lista real (escritorio panel derecho, móvil debajo del mapa) y `aria-hidden="true"`.
  - Cabecera con barras placeholder y 3-4 filas con forma de `StationListItem` (círculo corazón, dos líneas de texto, bloque de precio).
  - Usar `animate-pulse` o shimmer CSS con `motion-safe:` y bloqueo en `prefers-reduced-motion`.
- El texto visible/accesible `Cargando gasolineras…` del overlay de `page.tsx` permanece como único `role="status"`; no duplicar el texto dentro del skeleton.
- Al pasar `loading` a `false`, el skeleton se desmonta y se muestra la lista/estado vacío/error existentes; no mostrar skeleton cuando `loadStations` resuelve desde caché sin loading.

## Files to Modify

| File | Change |
|---|---|
| `app/components/LocationInfo/**` | Eliminar componente, CSS y test si queda sin uso |
| `app/components/StationList/index.tsx` | Badge de 3 km, prop `loading`, skeleton |
| `app/components/StationList/__tests__/StationList.test.tsx` | Tests de badge, skeleton y carga |
| `app/components/MapLegend/index.tsx` (nuevo) | Leyenda accesible colapsable |
| `app/components/MapLegend/__tests__/MapLegend.test.tsx` (nuevo) | Tests de apertura/cierre y textos |
| `app/components/GasStationsMap/index.tsx` | Iconos enfocados, paso de `averagePrice`, clusters circulares |
| `app/components/StationCard/index.tsx` | Bloque de precio protagonista y delta |
| `app/components/StationCard/__tests__/StationCard.test.tsx` | Tests del nuevo bloque |
| `app/utils/mapClusters.ts`, `app/utils/__tests__/mapClusters.test.ts` | Helpers de etiqueta/diámetro circular |
| `app/utils/priceFormat.ts` (nuevo) y tests | Formato de precio/delta compartido |
| `app/globals.css` | Halo de marcador, animación, ajuste de cluster |
| `app/page.tsx` | Quitar `LocationInfo`, pasar `loading`, envolver mapa con leyenda |
| `app/__tests__/page.test.tsx` | Ajustar esperas al header y cubrir leyenda/skeleton |

## Testing Strategy

- **Unitarios:** helpers de tamaño/etiqueta de cluster, `formatPrice`/`formatDelta`.
- **Componentes:** `StationCard` (precio protagonista, `N/D`, delta cero/fuera de media), `MapLegend` (toggle, aria y textos), `StationList` (badge 3 km, skeleton sin datos, sin skeleton cargado).
- **Página:** quitar expectativas de `LocationInfo`; comprobar que la información de conteo aparece una sola vez y que el skeleton existe durante carga.
- **Visual/navegador:** `agent-browser` en `1440×1000` y `390×844`: leyenda, halo al seleccionar estación, popup con precio protagonista, clusters circulares con `99+` simulado si es posible y ausencia de solapamientos; comprobar `prefers-reduced-motion` con emulación.
- **Estática:** `npm test -- --run`, `npm run lint`, `npm run build`.
