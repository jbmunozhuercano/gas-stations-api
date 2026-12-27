# Tasks: UX y fiabilidad de búsqueda

> Estado: todas las tareas completadas y mergeadas en `main` (v2.6.0). La verificación conjunta 002+003 en `main` (v2.6.1) fue 20 archivos / 126 tests, lint 0 errores y build correcto.

## Task 1: Utilidades de búsqueda, horario y caché
**Files:** `app/utils/search.ts`, `app/utils/formatSchedule.ts`, `app/utils/stationCache.ts`, `app/utils/communities.ts` + tests en `app/utils/__tests__/`.

- Implementar normalización sin tildes y `matchesStation` por municipio/rótulo/C.P.
- Implementar `splitSchedule`.
- Implementar caché por CCAA con TTL.
- Implementar `loadCommunities` deduplicado, con timeout y reset para tests.

## Task 2: InputField y filtro de página
**Files:** `app/components/InputField/index.tsx`, tests, `app/page.tsx`.

- Quitar regex y `trim()` del `onChange`; permitir cualquier carácter.
- Añadir `maxLength` y `enterKeyHint`.
- Usar `matchesStation` en `filteredStations`.

## Task 3: Georreferencia y scroll
**Files:** `app/page.tsx`, `app/hooks/useGeolocation.ts`, `app/components/LocationButton/*`.

- Desacoplar `useLocation` de la petición de geolocalización; permitir reintento tras error.
- Ajustar opciones de geolocalización (`timeout: 8000`, `enableHighAccuracy: false`).
- Quitar scroll al teclear; limpiar timer al desmontar.
- Mostrar spinner/`aria-busy` y mantener texto visible en móvil durante carga.

## Task 4: Fetch robusto y estados UI
**Files:** `app/page.tsx`, `app/page.module.css`, `app/components/Select/*`.

- `AbortController`, timeout 10 s, caché por CCAA, retry.
- Reset de filtros solo al cambiar CCAA.
- Indicador de carga, estado vacío con acción y error con botón de reintento.
- Select con carga/error/reintento y caché de comunidades.

## Task 5: Tarjeta, lista, plural y preconnect
**Files:** `StationCard/*`, `StationList/*`, `LocationInfo/index.tsx`, `app/layout.tsx`.

- Horario como JSX en tarjeta y lista; eliminar `sanitizeHtml` de ambos.
- Google Maps siempre habilitado; tildes en etiquetas.
- Item de lista con botón principal nativo y corazón hermano.
- Pluralizar LocationInfo; añadir `preconnect`.

## Task 6: Verificación
- Actualizar/añadir tests afectados.
- Ejecutar `npm test -- --run`, `npm run lint`, `npm run build`.
