# Spec: Caché persistente y renderizado incremental

## Estado

Implementado y verificado en la rama `feat/004-tailwind-redesign` (pendiente de merge/release). Parte de `feat/004-tailwind-redesign` y resuelve el follow-up de AC-2 estricta de `003-rendering-performance`. Versión objetivo: siguiente minor posterior a `3.0.0`.

## Goal

Reducir el tiempo percibido de carga y el trabajo de renderizado en sesiones repetidas: reutilizar estaciones ya descargadas al recargar, adelantar la descarga del chunk del mapa solo cuando hay intención de uso y evitar reconstruir/reparsear todas las vistas cuando solo cambian combustible, favoritos o el reloj de apertura.

## Contexto y estado de partida

- `app/utils/stationCache.ts` mantiene una caché en memoria (`Map`) por comunidad con TTL de 10 minutos (`STATIONS_CACHE_TTL_MS`); al recargar la página se pierde y hay que repetir la petición al ministerio.
- `app/page.tsx` importa `GasStationsMap` con `next/dynamic(..., { ssr: false })` y lo monta cuando hay comunidad seleccionada. El chunk de Leaflet se descarga al montar el mapa, no antes; no existe precarga por intención.
- `app/utils/stationView.ts` (`buildStationViews`) parsea coordenadas y precio seleccionado en cada llamada. El `useMemo` de `stationViews` depende de `filteredStations`, `selectedFuel`, `favorites` y `referenceNow`; el tick de 60 s reconstruye todas las vistas y vuelve a parsear coordenadas y precios.
- En `003-rendering-performance`, AC-2 quedó parcialmente cumplida: los componentes están memoizados, pero el array completo de `StationView` se recalcula al cambiar combustible, favoritos o reloj; el follow-up pide un test con espías sobre `parseCoordinate`/`parsePrice`.
- `GasStationsMap` y `StationList` reciben `StationView` con `isOpen`/`isFavorite` ya calculados; cualquier cambio de esos campos cambia el array de props.

## Non-Goals

- No se añade backend, proxy ni se cambia la API del ministerio.
- No se implementa IndexedDB ni un service worker; la persistencia de esta iteración es `sessionStorage` con tamaño acotado.
- No se cachean teselas ni datos de geolocalización; no se modifica el TTL de 10 minutos.
- No se cambia el clustering, el filtrado por viewport, `fitBounds`, el foco ni el comportamiento del mapa.
- No se modifica el esquema de favoritos (`favoriteStations`) ni el de preferencias de usuario (feature 005).
- No se aumenta el límite inicial de 50 estaciones ni se altera «Ver más».

## Requirements

### REQ-001: Caché persistente por comunidad con TTL y cuota segura

- `app/utils/stationCache.ts` SHALL usar `sessionStorage` como respaldo de la caché en memoria, con una clave versionada por comunidad (prefijo `gasStationsCache:v1:`).
- Cada entrada SHALL guardar `{ version: 1, regionCode, stations, expiresAt, lastAccessedAt }`; `expiresAt` SHALL derivarse de `STATIONS_CACHE_TTL_MS` y la entrada caducada SHALL eliminarse al leerla o limpiarla.
- Al leer una comunidad: primero memoria; si no hay entrada válida en memoria, `sessionStorage`; si el JSON es inválido, la versión no coincide, `regionCode` no coincide, `stations` no es array o `expiresAt <= Date.now()`, se descarta sin lanzar error y se devuelve `null`.
- `setCachedStations` SHALL escribir memoria y `sessionStorage`; se mantendrán como máximo 3 entradas de comunidad, desalojando primero las caducadas y después la menos recientemente usada (`lastAccessedAt`).
- Los errores de `sessionStorage` (modo privado, cuota agotada, bloqueo) SHALL capturarse; si no se puede escribir, la caché en memoria SHALL seguir funcionando y la carga de estaciones no SHALL fallar.
- `clearStationsCache` SHALL vaciar memoria y todas las claves con el prefijo versionado; `getCachedStations` SHALL actualizar `lastAccessedAt` de la entrada leída.
- Los accesos SHALL ser seguros en SSR (`typeof window === 'undefined'`).

### REQ-002: Precarga del chunk del mapa por intención

- SHALL existir un cargador único e idempotente del módulo `GasStationsMap` compartido entre `next/dynamic` y la precarga, de forma que no se descargue dos veces el chunk.
- La precarga SHALL dispararse solo tras una intención explícita del usuario con el selector de comunidad (foco, `pointerdown` o tecla de apertura) o al seleccionar una comunidad, con `requestIdleCallback` y un `setTimeout` de respaldo; nunca en la carga inicial sin interacción, para conservar el requisito de 003 de no cargar Leaflet antes de elegir comunidad.
- La precarga SHALL ser una única promesa cacheada; los errores de descarga SHALL ignorarse silenciosamente y no SHALL impedir que el mapa se monte cuando haga falta.
- Si `navigator.connection?.saveData === true`, la precarga SHALL omitirse.
- `GasStationsMap` SHALL seguir cargándose con `ssr: false` y sin cambiar su montaje condicional.

### REQ-003: Vistas base y de combustible sin reparseo

- `app/utils/stationView.ts` SHALL separar:
  - `StationBaseView`: estación, coordenadas parseadas, `latLng` y precios/textos de todos los combustibles soportados.
  - `StationView`: vista de un combustible seleccionado (`station`, coordenadas, `latLng`, `priceValue`, `priceText`).
- `buildStationBases(stations)` SHALL cachear el parseo por objeto `Station` (por ejemplo `WeakMap`) de modo que `parseCoordinate` se ejecute una vez por estación y `parsePrice` una vez por precio de combustible soportado, no en cada cambio de estado.
- `getFuelViews(baseViews, priceKey)` SHALL construir/reutilizar las vistas de un combustible sin volver a llamar a `parseCoordinate` ni `parsePrice`; cambiar de combustible con las mismas vistas base SHALL reutilizar el array cacheado para ese combustible.
- Los consumidores de precios, ordenación, media y centro SHALL usar `StationView`; no SHALL quedar llamadas redundantes a `parseCoordinate` en `page.tsx`, `GasStationsMap` o `StationList` para datos ya derivados.

### REQ-004: Estado abierto y favoritos separados del array de vistas

- `isOpen` y `isFavorite` SHALL dejar de formar parte del array de `StationView` que se reconstruye por cambios de reloj o favoritos.
- La página SHALL derivar:
  - un `Set` de favoritos a partir del array de favoritos;
  - un `Map<IDEESS, boolean | null>` de estado abierto con `buildOpenStatusMap`. El tick de 60 s podrá regenerar solo ese mapa, sin reconstruir vistas ni reparsear coordenadas/precios.
- `StationList` y `GasStationsMap` SHALL recibir las vistas estables, el `Set` de favoritos y el mapa de apertura; cada item/marcador memoizado SHALL recibir sus booleanos propios (`isFavorite`, `isOpen`) para que solo se re-rendericen los que cambian.
- La ordenación de la lista (favoritos primero, luego precio) y el color de los marcadores (`getMarkerColor`) SHALL conservar exactamente su comportamiento actual.
- Los tests de `stationView` y de componentes SHALL actualizarse a la nueva firma; se añadirá un test con espías sobre `parseCoordinate` y `parsePrice` que verifique que cambiar combustible, favoritos o avanzar el reloj no incrementa sus llamadas.

### REQ-005: Verificación y documentación

- Se SHALL actualizar la documentación de la feature 003 (follow-up AC-2) y `constitution/ROADMAP.md` para reflejar caché persistente y el estado de la optimización.
- Tras implementar, se documentarán en esta feature mediciones de:
  - llamadas a `parseCoordinate`/`parsePrice` antes/después de cambiar combustible, favoritos y reloj;
  - tiempo de restauración desde `sessionStorage` frente a fetch;
  - peticiones de red al recargar con datos en caché;
  - llamadas a `npm test -- --run`, `npm run lint` y `npm run build`.

## Acceptance Criteria

1. Seleccionar una comunidad guarda sus estaciones en `sessionStorage`; recargar dentro de los 10 min restaura la lista sin petición de red y sin estado de carga.
2. Entradas caducadas, JSON corrupto, versión/región incorrecta o `sessionStorage` bloqueado devuelven `null` o caen a memoria sin lanzar errores; nunca se superan 3 entradas de comunidad.
3. `clearStationsCache` elimina memoria y claves persistidas versionadas.
4. El chunk del mapa no se solicita en la carga inicial sin interacción; se precarga de forma idempotente al enfocar/usar el selector o seleccionar comunidad, salvo `saveData`, y no se duplica la descarga.
5. Construir vistas base una vez y cambiar entre los cuatro combustibles no repite `parseCoordinate`/`parsePrice`; los tests con espías lo comprueban.
6. Cambiar favoritos o avanzar `referenceNow` no reconstruye las vistas base/de combustible ni reparsea precios/coordenadas; solo cambian los estados derivados y se re-renderizan los items/marcadores afectados.
7. La lista sigue ordenando favoritos primero y precio ascendente, y los marcadores conservan los cuatro colores actuales.
8. Pasan `npm test -- --run`, `npm run lint` y `npm run build`; la verificación en navegador confirma restauración desde caché y ausencia de Leaflet antes de la intención en carga inicial.

## Verificación

- Pendiente de implementación. Se completará con espías de tests, tiempos de restauración, peticiones de red en navegador y resultados de build/lint/test.
