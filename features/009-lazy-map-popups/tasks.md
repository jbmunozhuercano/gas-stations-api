# Tasks: Renderizado bajo demanda de popups del mapa

> Estado: implementado en la rama `feat/004-tailwind-redesign`. Requisitos en `spec.md` y arquitectura en `plan.md`.

## Lote 1 — Montaje condicional (Tasks 1-3)

### Task 1: Estado local de apertura en `StationMarker`
**Files:** `app/components/GasStationsMap/index.tsx`.
- [x] Añadir estado local `popupOpen` y `eventHandlers` estables para `popupopen`/`popupclose` en el `<Marker>`.
- [x] Mantener el `<Popup>` enlazado al marcador y renderizar `StationCard` solo cuando `popupOpen` sea true.
- [x] Asegurar que el estado de apertura no provoca re-render de otros marcadores ni recalcula clusters/iconos.
- [x] Mantener `autoPanPaddingTopLeft` y el resto de props del popup sin cambios.

### Task 2: Flujo de foco programático y geometría
**Files:** `app/components/GasStationsMap/index.tsx`.
- [x] Verificar que `MapController` con `marker.openPopup()` dispara `popupopen` y monta `StationCard` con el foco existente.
- [x] Actualizar la geometría del popup tras el montaje (`popup.update()` o equivalente) sin cambiar el padding.
- [x] Comprobar que cerrar y reabrir el popup desmonta/monta el contenido con los props vigentes y sin popup vacío permanente.
- [x] Evitar estados en `GasStationsMap` que cambien en cada render y rompan la memoización de marcadores.

### Task 3: Tests de ciclo de vida del popup
**Files:** `app/components/GasStationsMap/__tests__/GasStationsMapPopupLifecycle.test.tsx`, `app/components/StationCard/__tests__/StationCard.test.tsx` (si aplica), `app/__tests__/page.test.tsx` (si aplica).
- [x] Test con varios marcadores: sin popup abierto no hay `StationCard`/encabezados de estación en popup.
- [x] Test de abrir popup: se monta un único `StationCard` con sus acciones; cerrar lo desmonta; abrir otro deja solo el nuevo.
- [x] Test de foco programático (`focusedStation`/`focusNonce`): abre popup y monta la tarjeta.
- [x] Adaptar tests existentes que asumían el contenido del popup siempre montado.

## Lote 2 — Medición y cierre (Tasks 4-5)

### Task 4: Medición de rendimiento en navegador
**Files:** `features/009-lazy-map-popups/spec.md` (sección Verificación), `features/009-lazy-map-popups/tasks.md`.
- [x] Medir antes/después con una comunidad grande y zoom con muchos marcadores visibles: número de `StationCard`/encabezados montados y tiempo de commit/render inicial.
- [x] Verificar apertura por clic y por foco, cierre, reapertura y posicionamiento del popup en escritorio y móvil.
- [x] Registrar las métricas obtenidas en la sección `Verificación` de `spec.md`.

### Task 5: Documentación y verificación final
**Files:** `DESIGN.md` (si aplica), `docs/TESTING.md`, `constitution/ROADMAP.md`.
- [x] Documentar en `docs/TESTING.md` los nuevos tests de popups y en `constitution/ROADMAP.md` la optimización si se cierra la feature.
- [x] Ejecutar `npm test -- --run`, `npm run lint` y `npm run build`.
- [x] Confirmar ausencia de errores de consola y de regresiones en clustering, foco y halo.

## Follow-ups

- [ ] Evaluar si otros overlays Leaflet (por ejemplo clusters) pueden beneficiarse de un patrón similar si aparecen cuellos de botella.
- [ ] Medir en dispositivos de gama baja antes de considerar optimizaciones adicionales de marcadores.
- [ ] Revisar si el `popup.update()` tras montaje es necesario en todas las versiones de Leaflet soportadas.
- [ ] Revisar el recorte vertical del popup en móvil cuando la tarjeta supera la altura del mapa (preexistente, detectado en la verificación de 009).
