# Tasks: Compartir estación, filtro de abiertas y ahorro estimado

> Estado: implementado. Requisitos en `spec.md` y arquitectura en `plan.md`.

## Lote 1 — Estado compartible y URL de estación (Tasks 1-3)

### Task 1: Ampliar `ShareState` con `open` y `sort`
**Files:** `app/utils/shareState.ts`, `app/utils/__tests__/shareState.test.ts`.
- [x] Definir `StationSort = 'precio' | 'distancia' | 'apertura'` y añadir `openOnly`/`sort` a `ShareState`.
- [x] Parsear `open=1` y validar `sort`; ignorar valores inválidos sin lanzar error.
- [x] Serializar `open=1` solo si está activo y `sort` solo si no es `precio`; conservar parámetros ajenos y hash.
- [x] Añadir tests de parseo/construcción, valores inválidos, omisión de valores por defecto y `station`.

### Task 2: Implementar compartir/copiar URL
**Files:** `app/utils/shareUrl.ts` (nuevo), `app/utils/__tests__/shareUrl.test.ts` (nuevo).
- [x] Implementar `shareOrCopyUrl` con `navigator.share`, cancelación `AbortError`, fallback a `navigator.clipboard.writeText` y resultado `shared | copied | cancelled | error`.
- [x] Permitir inyectar `share`/`writeClipboard` para tests y añadir guardas de SSR/ausencia de `navigator`.
- [x] Tests de éxito, cancelación, fallback, error doble y entorno sin APIs.

### Task 3: Conectar compartir estación desde página y popup
**Files:** `app/page.tsx`, `app/components/GasStationsMap/index.tsx`, `app/components/StationCard/index.tsx`, `app/components/StationCard/__tests__/StationCard.test.tsx`, `app/__tests__/page.test.tsx`.
- [x] Construir en `page.tsx` el callback de compartir con `buildShareStateUrl` y el estado vigente (`ccaa`, `q`, `fuel`, `station`, `open`, `sort`) como URL absoluta sin coordenadas.
- [x] Propagar `onShareStation` por `GasStationsMap` → `StationMarker` → `StationCard` sin romper memoización ni popup.
- [x] Añadir botón `Compartir` accesible, feedback `role="status"`/`aria-live="polite"` y manejo silencioso de cancelación en `StationCard`.
- [x] Tests de componente y de página con `navigator.share`/portapapeles simulados y sin llamadas reales.

## Lote 2 — Filtro de abiertas y orden (Tasks 4-7)

### Task 4: Helpers puros de filtro y orden
**Files:** `app/utils/stationSort.ts` (nuevo), `app/utils/__tests__/stationSort.test.ts` (nuevo).
- [x] Implementar `filterOpenStations` manteniendo solo `openById.get(id) === true`.
- [x] Implementar `sortStationViews` con favoritos primero y órdenes `precio`, `distancia` y `apertura`, desconocidos al final y desempates deterministas (`precio`, `IDEESS`).
- [x] Fallback de `distancia` a `precio` cuando no hay ubicación activa.
- [x] Tests de todos los órdenes, filtro, empates, valores no finitos y fallback.

### Task 5: Integrar estado, URL y anuncios en la página
**Files:** `app/page.tsx`, `app/__tests__/page.test.tsx`.
- [x] Añadir estados `openOnly` y `sort`; hidratar desde `parseShareState` antes de `hydrated` y normalizar `distancia` sin coordenadas.
- [x] Derivar `displayViews` y usar el conjunto efectivo para lista, mapa, clusters, media, centro, conteo y anuncio.
- [x] Sincronizar `open`/`sort` en la URL con `replaceState`; incluir filtro y orden en `filterAnnouncement`.
- [x] Restablecer ambos en `clearSelections`; conservar comunidad/búsqueda al cambiar filtro u orden.
- [x] Tests de hidratación, URL, anuncios y cambio de estado sin peticiones extra.

### Task 6: Controles accesibles en la barra de filtros
**Files:** `app/page.tsx`, `app/components/StationList/index.tsx`, tests de página/lista.
- [x] Añadir checkbox/switch `Abiertas ahora` con foco visible y sin depender solo del color.
- [x] Añadir selector `Ordenar por` con opciones `Precio`, `Distancia` (deshabilitada sin coordenadas) y `Abiertas primero`.
- [x] Integrar controles en la barra responsive móvil/escritorio sin overflow horizontal.
- [x] Tests de teclado, estados disabled y labels accesibles.

### Task 7: Estado vacío específico y orden en lista
**Files:** `app/components/StationList/index.tsx`, `app/page.tsx`, tests.
- [x] Sustituir la ordenación interna de `StationList` por `sortStationViews` con `sort`, `openById` y `favoriteIds`.
- [x] Mostrar estado vacío específico cuando solo `Abiertas ahora` deja sin resultados y acción `Quitar filtro` que conserve comunidad y búsqueda.
- [x] Mantener límite de 50, «Ver más» y ordenación de favoritos primero; actualizar tests existentes de lista.
- [x] Tests de filtro con estado vacío, acción de limpieza y orden antes de «Ver más».

## Lote 3 — Ahorro por depósito y verificación (Tasks 8-10)

### Task 8: Formatear y mostrar ahorro estimado
**Files:** `app/utils/priceFormat.ts`, `app/utils/__tests__/priceFormat.test.ts`, `app/components/StationCard/index.tsx`, `app/components/StationCard/__tests__/StationCard.test.tsx`.
- [x] Implementar `formatTankDifference(delta, liters = 50)` con importe a dos decimales y coma decimal, signo textual `menos`/`más` y `null` para cero/no finito.
- [x] Renderizar la línea en el bloque protagonista de `StationCard` con tono semántico y texto accesible; omitirla cuando no aplique.
- [x] Tests unitarios y de componente para valores positivos, negativos, cero, `NaN`, redondeo y sin media.

### Task 9: Documentación
**Files:** `DESIGN.md`, `docs/TESTING.md`, `constitution/ROADMAP.md`.
- [x] Documentar en `DESIGN.md` el botón compartir, el filtro de abiertas, el selector de orden y el ahorro estimado.
- [x] Actualizar `docs/TESTING.md` con los nuevos tests y `constitution/ROADMAP.md` con las capacidades entregadas.
- [x] Revisar que las nuevas reglas de URL (`open`, `sort`) y el fallback de distancia quedan documentadas.

### Task 10: Verificación final
- [x] Ejecutar `npm test -- --run`, `npm run lint` y `npm run build`.
- [x] Verificar en `agent-browser` escritorio `1440×1000` y móvil `390×844`: compartir/cancelar/copiar, abrir URL compartida, filtro de abiertas, selector de orden, estado vacío y anuncios.
- [x] Comprobar teclado, foco visible, ausencia de overflow horizontal y de errores de consola.

## Follow-ups

- [ ] Evaluar si conviene persistir `sort`/`openOnly` en `localStorage` como preferencias de usuario.
- [ ] Valorar añadir el botón compartir también en la lista móvil si se detecta demanda.
- [ ] Revisar el texto de ahorro con usuarios para validar si 50 L es un tamaño de depósito representativo.
