# Tasks: Claridad visual y accesibilidad entre mapa y lista

> Estado: propuesto — pendiente de implementar. Requisitos en `spec.md` y arquitectura en `plan.md`.

## Lote 1 — Cálculo y estado de estación más barata (Tasks 1-2)

### Task 1: Helper puro `getCheapestStationId`
**Files:** `app/utils/stationInsights.ts` (nuevo), `app/utils/__tests__/stationInsights.test.ts` (nuevo).
- [ ] Implementar el cálculo con precios finitos y positivos, mínimo dos estaciones y desempate por `IDEESS` ascendente.
- [ ] Devolver `null` con cero/una estación o sin precios válidos.
- [ ] Tests de empate, precios `0`/`NaN`, lista vacía y cambio de vistas.

### Task 2: Integrar la más barata en página, lista, mapa y popup
**Files:** `app/page.tsx`, `app/__tests__/page.test.tsx`, `app/components/StationList/index.tsx`, `app/components/StationCard/index.tsx`, tests.
- [ ] Derivar `cheapestStationId` en `page.tsx` sobre las vistas efectivas y pasarlo a `StationList`/`GasStationsMap`.
- [ ] Mostrar insignia textual `Más barata` en `StationListItem` y `StationCard`; convivir con `Cerrada` y estado activo.
- [ ] Recalcular al cambiar combustible, búsqueda, ubicación o filtro de abiertas; desaparecer si no aplica.
- [ ] Tests de lista, tarjeta y página para la insignia y su actualización.

## Lote 2 — Iconos, marcador activo y sincronización (Tasks 3-5)

### Task 3: Iconos de marcador con glifos y caché
**Files:** `app/components/GasStationsMap/index.tsx`, `app/components/GasStationsMap/__tests__/GasStationsMap.test.ts`.
- [ ] Extender la creación de iconos para soportar `cheapest`, `closed` y `focused` manteniendo tamaño, anchor, popup anchor y sombra.
- [ ] Añadir estrella/insignia para `cheapest` y glifo distintivo para `closed` (línea/`×`), conservando los cuatro colores semánticos y el halo.
- [ ] Cachear iconos por combinación de color y estados; no crearlos en cada render.
- [ ] Componer `title`/`alt` accesible con `Abierta`/`Cerrada` y `Más barata` cuando corresponda.
- [ ] Tests de combinaciones, caché y títulos accesibles.

### Task 4: Sincronizar estación activa mapa → lista
**Files:** `app/components/GasStationsMap/index.tsx`, `app/components/StationList/index.tsx`, `app/page.tsx`, tests de mapa/lista/página.
- [ ] Añadir `onStationSelect` a `GasStationsMap` y dispararlo al abrir el popup de un marcador; en página actualizar `focusedStation` sin `focusNonce` ni scroll.
- [ ] Pasar `focusedStationId` a `StationList` y marcar el ticket correspondiente con indicador no cromático y `aria-current="true"`.
- [ ] No marcar ningún ticket si la estación activa no está visible; conservar el flujo actual de clic en lista.
- [ ] Tests de selección desde marcador, desde lista, cambio de foco y limpieza.

### Task 5: Leyenda actualizada
**Files:** `app/components/MapLegend/index.tsx`, `app/components/MapLegend/__tests__/MapLegend.test.tsx`.
- [ ] Añadir glifo/patrón a la entrada `Cerrada` y la nueva entrada `Más barata` con el símbolo del marcador.
- [ ] Mantener las cuatro entradas semánticas, el toggle móvil y la geometría sin solapamientos.
- [ ] Tests de textos, iconos, `aria-expanded`/`aria-controls` y estado inicial por viewport.

## Lote 3 — Documentación y verificación (Tasks 6-7)

### Task 6: Documentación visual y de pruebas
**Files:** `DESIGN.md`, `docs/TESTING.md`, `constitution/ROADMAP.md`.
- [ ] Documentar en `DESIGN.md` la estrella de más barata, el glifo de cerrada, la leyenda ampliada y el estado activo del ticket.
- [ ] Actualizar `docs/TESTING.md` con los nuevos tests y `constitution/ROADMAP.md` al cerrar la feature.

### Task 7: Verificación final
- [ ] Ejecutar `npm test -- --run`, `npm run lint` y `npm run build`.
- [ ] Verificar en `agent-browser` escritorio `1440×1000` y móvil `390×844`: ticket activo, sincronización desde marcador, estrella de más barata, glifo de cerrada, leyenda sin solapamientos y ausencia de overflow.
- [ ] Comprobar cambio de combustible/filtro recalcula la más barata y que no hay errores de consola.

## Follow-ups

- [ ] Validar la simbología con usuarios con daltonismo o baja visión.
- [ ] Evaluar si la insignia `Más barata` debe aparecer también en el título de la pestaña o en un resumen de resultados.
- [ ] Revisar el tamaño de la quinta fila de la leyenda en pantallas móviles pequeñas.
