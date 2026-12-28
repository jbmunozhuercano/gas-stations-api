# Tasks: Búsqueda clara, estado compartible y preferencias

> Estado: propuesto, pendiente de implementación tras integrar `004-tailwind-redesign`. Ejecutar en orden de lotes.

## Lote 1 — Base de estado y preferencias (Tasks 1-3)

### Task 1: Centralizar combustibles y slugs
**Files:** `app/constants/fuels.ts` (nuevo), `app/page.tsx`, `app/components/GasTypeSelector/index.tsx`, tests.
- [ ] Crear la lista ordenada de combustibles con `key`, `label` y `slug` (`gasolina95`, `gasolina98`, `gasoleo-a`, `gasoleo-premium`) y el combustible por defecto.
- [ ] Exportar helpers de búsqueda por slug/clave y tests de validación.
- [ ] Sustituir las listas duplicadas de `page.tsx` y `GasTypeSelector` por el catálogo común.

### Task 2: Utilidades puras de estado en URL
**Files:** `app/utils/shareState.ts` (nuevo), `app/utils/__tests__/shareState.test.ts` (nuevo).
- [ ] Implementar `parseShareState` para `ccaa`, `q` (máximo 80 caracteres) y `fuel` (solo slugs conocidos).
- [ ] Implementar `buildShareStateQuery` omitiendo valores vacíos y combustible por defecto.
- [ ] Testear parámetros extra, hash, valores inválidos, truncado de `q` y ausencia de coordenadas.

### Task 3: Preferencias seguras en `localStorage`
**Files:** `app/utils/preferences.ts` (nuevo), `app/utils/__tests__/preferences.test.ts` (nuevo).
- [ ] Implementar lectura/escritura versionada de `{ regionCode, fuel }` con validación de tipos y slugs.
- [ ] Implementar `clearRememberedRegion` conservando el combustible.
- [ ] Cubrir JSON corrupto, versión/tipos inválidos, errores de cuota, modo privado y SSR.

## Lote 2 — Búsqueda y controles (Tasks 4-5)

### Task 4: Botón de limpieza y textos del buscador
**Files:** `app/components/InputField/index.tsx`, `app/components/InputField/__tests__/InputField.test.tsx`.
- [ ] Añadir prop `onClear` y botón «X» accesible visible solo con texto y control habilitado, sin romper el layout responsive.
- [ ] Cambiar placeholder a `Municipio, estación o C.P.` y `aria-label` a `Buscar por municipio, estación o código postal`.
- [ ] Actualizar tests existentes y añadir test de clic en limpiar.

### Task 5: Conectar limpieza sin perder comunidad
**Files:** `app/page.tsx`, `app/__tests__/page.test.tsx`.
- [ ] Pasar `onClear={clearSearch}` a `InputField` y verificar que cancela debounce, limpia búsqueda/ubicación/foco y conserva comunidad, combustible, favoritos y lista.
- [ ] Mantener `ClearButton`/`clearSelections` y la acción del estado vacío sin cambios de comportamiento.
- [ ] Añadir test de página: con comunidad y búsqueda activa, pulsar la «X» mantiene estaciones y comunidad.

## Lote 3 — Hidratación, URL y persistencia (Tasks 6-8)

### Task 6: Hidratar desde URL y preferencias
**Files:** `app/page.tsx`, `app/__tests__/page.test.tsx`.
- [ ] Añadir `hydratedRef` y efecto de arranque con precedencia URL > preferencias > defecto.
- [ ] Validar `ccaa` de la URL contra `loadCommunities` antes de seleccionar y evitar fetch de códigos desconocidos.
- [ ] Aplicar `q` y `fuel` válidos; ignorar inválidos sin romper la carga.
- [ ] Tests de URL completa, URL inválida, preferencias y combinación URL+preferencias.

### Task 7: Sincronizar el estado con la URL
**Files:** `app/page.tsx`, `app/__tests__/page.test.tsx`.
- [ ] Tras la hidratación, actualizar la URL con `history.replaceState` al cambiar comunidad, búsqueda aplicada o combustible.
- [ ] Preservar parámetros ajenos y hash; omitir valores vacíos/default y no serializar geolocalización.
- [ ] Testear que se usa `replaceState` (sin `pushState`) y que una URL inicial no se sobrescribe antes de hidratar.

### Task 8: Persistir y limpiar preferencias
**Files:** `app/page.tsx`, `app/__tests__/page.test.tsx`.
- [ ] Guardar comunidad al seleccionarla y combustible al cambiarlo; `clearSelections` llama a `clearRememberedRegion` y conserva el combustible.
- [ ] Restaurar preferencias al arrancar sin parámetros equivalentes en la URL.
- [ ] Añadir tests de recarga simulada y de borrado de comunidad recordada.

## Lote 4 — Comunidades frecuentes y verificación (Tasks 9-10)

### Task 9: Chips de comunidades frecuentes en el estado inicial
**Files:** `app/components/QuickCommunities/index.tsx` (nuevo), `app/components/QuickCommunities/__tests__/QuickCommunities.test.tsx` (nuevo), `app/page.tsx`.
- [ ] Resolver alias de Madrid, Cataluña, Andalucía y Comunitat/Comunidad Valenciana contra `loadCommunities` normalizando texto.
- [ ] Renderizar botones accesibles solo cuando haya coincidencias; ocultar el bloque en carga/error y al seleccionar comunidad.
- [ ] Integrar en el placeholder inicial para invocar `handleRegionChange(code)`; tests de resolución, clic y fallo de catálogo.

### Task 10: Verificación final y documentación
**Files:** `DESIGN.md`, `constitution/ROADMAP.md`, tests y página.
- [ ] Revisar y actualizar documentación de controles/estado y marcar en roadmap la preferencia de región/combustible y URL compartida.
- [ ] Ejecutar `npm test -- --run`, `npm run lint` y `npm run build`.
- [ ] Verificar en navegador escritorio y móvil: URL compartida, recarga con preferencias, «X» sin perder comunidad, chips iniciales y accesibilidad de teclado.

## Follow-ups

- [ ] Evaluar si la URL debe soportar un enlace directo a una estación concreta (fuera de alcance de esta feature).
- [ ] Revisar contraste de los chips y del botón «X» en condiciones de luz exterior si se reporta.
- [ ] Confirmar que release-please incluye la nueva feature en la siguiente release.
