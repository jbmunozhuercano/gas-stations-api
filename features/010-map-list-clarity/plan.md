# Plan: Claridad visual y accesibilidad entre mapa y lista

## Estado

Propuesto en la rama `feat/004-tailwind-redesign` (pendiente de implementar). Detalle de requisitos en `spec.md`. Depende de `006` y `007`; si `009-lazy-map-popups` se implementa antes, el estado de apertura del popup convive con la selección de estación.

## Dependencia

Parte de `StationList` (tickets memoizados, `favoriteIds`, `openById`), `StationCard` (insignia `Cerrada` y precio protagonista), `GasStationsMap` (`getMarkerColor`, cachés de iconos, halo y `StationMarker`) y `MapLegend`. Requiere que `page.tsx` conozca las vistas efectivas y el `focusedStation` actual.

## Architecture

### 1. Estación más barata: helper puro y estado en página

- Crear `app/utils/stationInsights.ts`:
  ```ts
  export function getCheapestStationId(
    views: StationView[],
  ): string | null;
  ```
- Contrato:
  - filtrar vistas con `Number.isFinite(view.priceValue)` y `view.priceValue > 0` (los precios 0/no válidos no cuentan);
  - si quedan menos de 2 estaciones, devolver `null`;
  - ordenar por `priceValue` ascendente y, en empate, `station.IDEESS` lexicográficamente (`localeCompare`/comparación estable);
  - devolver el `IDEESS` de la primera o `null`.
- En `page.tsx`, derivar `cheapestStationId` con `useMemo` a partir de las vistas efectivas (las mismas que alimentan lista y mapa, después de filtro de abiertas de `008` si existe). Pasarlo a `StationList` y `GasStationsMap`.
- Tests unitarios en `app/utils/__tests__/stationInsights.test.ts`: empates, precios no finitos/0, una sola estación, lista vacía y cambio de combustible simulado con vistas distintas.

### 2. Iconos de marcador con estado no cromático y caché

- Extender la creación de iconos en `app/components/GasStationsMap/index.tsx`:
  - mantener tamaño `25×41`, anchor, popup anchor y sombra actuales;
  - añadir opciones `{ focused?: boolean; cheapest?: boolean; closed?: boolean }` o equivalente;
  - generar un SVG cacheado por combinación de color + estado (foco, más barata, cerrada), por ejemplo mediante data URI o `L.divIcon` con la misma geometría; la clave de caché debe incluir los tres booleanos;
  - conservar la clase `station-marker-focused` para el halo existente;
  - para `closed`, dibujar un glifo distintivo (línea diagonal/`×`) dentro del pin además del relleno gris;
  - para `cheapest`, añadir una estrella/insignia visible en el pin; si coincide con foco, mantener halo y estrella; si coincide con cerrada, mostrar ambos estados.
- `getMarkerIcon`/helper expuesto deberá aceptar el estado extendido conservando compatibilidad con la firma actual o actualizando todos los consumidores y tests.
- No crear iconos dentro del render de `StationMarker`: el padre o una caché de módulo los resuelve por clave estable.

### 3. Sincronización de estación activa lista ↔ mapa

- `StationList`:
  - añadir props `focusedStationId?: string | null` y `cheapestStationId?: string | null`;
  - pasar a `StationListItem` booleanos `isFocused` e `isCheapest` (además de `isFavorite`/`isOpen` ya existentes); el memo se actualiza solo en los tickets afectados;
  - el ticket activo recibe una clase visual con borde/indicador lateral de acento, fondo suavizado y `aria-current="true"` en el botón de la estación; conservar hover/focus y no auto-scrollear;
  - el ticket más barato muestra una insignia textual `Más barata` con tokens existentes; puede convivir con `Cerrada` y con el estado activo sin solaparse.
- `GasStationsMap`:
  - añadir prop opcional `onStationSelect?: (station: Station) => void` y `cheapestStationId?: string | null`;
  - al abrirse el popup de un marcador (evento `popupopen`) o al pulsar un marcador, invocar `onStationSelect(station)` una sola vez por apertura para que la página actualice `focusedStation` sin incrementar `focusNonce` ni hacer scroll;
  - `StationMarker` recibe `isCheapest` y `isFocused`; el título/alt accesible se compone con estado: `{Rótulo} - {Municipio}` + ` · Abierta`/` · Cerrada` si `isOpen` es booleano + ` · Más barata` si aplica;
  - `StationCard` recibe `isCheapest` y muestra la insignia `Más barata` en el encabezado, junto a `Cerrada` si corresponde.
- En `page.tsx`:
  - añadir `handleMarkerSelect = useCallback((station: Station) => { setSharedStationId(null); setFocusedStation(station); }, [])` (sin `focusNonce` ni scroll) y pasarlo al mapa;
  - pasar `focusedStationId={focusedStation?.IDEESS ?? null}` a `StationList`;
  - mantener `handleStationClick` existente para la lista (foco, popup y scroll actuales).
- Tests:
  - `StationList.test.tsx`: ticket activo con `aria-current`, insignia `Más barata` en el correcto, ausencia de activo si el id no está visible, convivencia con `Cerrada`/favorito.
  - `GasStationsMap.test.ts`: `popupopen`/clic llama a `onStationSelect` con la estación; icono con estrella/glifo para cheapest/closed; caché no recrea iconos; halo + estrella conviven.
  - `page.test.tsx`: clic en marcador actualiza ticket activo sin cambiar el orden; `cheapestStationId` cambia con filtro/combustible.

### 4. Leyenda y documentación visual

- Extender `app/components/MapLegend/index.tsx`:
  - añadir glifo/patrón (línea/`×`) al punto de la entrada `Cerrada`;
  - añadir una quinta entrada `Más barata` con el símbolo de estrella usado en el marcador, manteniendo las cuatro entradas semánticas actuales;
  - conservar `aria-expanded`/`aria-controls`, el comportamiento abierto en escritorio/cerrado en móvil y la geometría sin solapamientos (zoom, atribución, panel y barra móvil);
  - probar el layout móvil/escritorio si la quinta fila aumenta la altura del panel.
- Actualizar `DESIGN.md` con la simbología de cerrada/más barata, el estado activo de la lista y la sincronización mapa-lista.
- Actualizar `docs/TESTING.md` y `constitution/ROADMAP.md` al implementar.

## Files to Modify

| File | Change |
|---|---|
| `app/utils/stationInsights.ts` (nuevo), `app/utils/__tests__/stationInsights.test.ts` (nuevo) | Cálculo determinista de la estación más barata |
| `app/components/GasStationsMap/index.tsx`, `app/components/GasStationsMap/__tests__/GasStationsMap.test.ts` | Iconos con estrella/glifo y caché; callback de selección; props `cheapestStationId` |
| `app/components/StationList/index.tsx`, `app/components/StationList/__tests__/StationList.test.tsx` | Ticket activo, insignia más barata y props de foco |
| `app/components/StationCard/index.tsx`, `app/components/StationCard/__tests__/StationCard.test.tsx` | Insignia `Más barata` y convivencia con `Cerrada` |
| `app/components/MapLegend/index.tsx`, `app/components/MapLegend/__tests__/MapLegend.test.tsx` | Glifo de cerrada y entrada `Más barata` |
| `app/page.tsx`, `app/__tests__/page.test.tsx` | `cheapestStationId`, `handleMarkerSelect` y props a lista/mapa |
| `DESIGN.md`, `docs/TESTING.md`, `constitution/ROADMAP.md` | Documentación y verificación al implementar |

## Testing Strategy

- **Unitarios:** `getCheapestStationId` con empates, precios inválidos y menos de dos estaciones.
- **Componentes:** iconos cacheados por color/foco/barata/cerrada; títulos accesibles; `StationList`/`StationCard` con insignias; `MapLegend` con nuevas entradas y toggle.
- **Página:** selección desde lista y desde marcador, cambio de más barata con filtros/combustible, estado activo coherente y sin scroll inesperado.
- **Estática:** `npm test -- --run`, `npm run lint`, `npm run build`.
- **Navegador:** escritorio `1440×1000` y móvil `390×844`, foco, cambio de filtro/combustible, leyenda sin solapamientos y ausencia de overflow.
