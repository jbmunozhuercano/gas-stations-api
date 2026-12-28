# Spec: Búsqueda clara, estado compartible y preferencias

## Estado

Propuesto. No implementado. Parte del estado de `feat/004-tailwind-redesign` (pendiente de merge/release) y debe implementarse después de integrar esa rama. Versión objetivo: siguiente minor posterior a `3.0.0`.

## Goal

Reducir la fricción de la búsqueda y hacer que la comunidad, el combustible y la búsqueda sobrevivan a recargas y puedan compartirse mediante la URL, sin cambiar la fuente de datos, el comportamiento de favoritos ni la privacidad de la geolocalización.

## Contexto y estado de partida

- El buscador de `app/components/InputField/index.tsx` usa el placeholder `Introduce el municipio` y `aria-label="Buscar por municipio"`, aunque desde 002/004 la búsqueda también cubre rótulo y código postal.
- El único botón visible para vaciar la búsqueda es `ClearButton`, que ejecuta `clearSelections` y borra también la comunidad autónoma seleccionada. `clearSearch` existe en `app/page.tsx`, pero solo se usa desde el estado vacío de búsqueda/geolocalización.
- `regionCode`, `selectedFuel` y el texto de búsqueda viven únicamente en estado de React: al recargar se pierde la selección y no hay forma de enlazar una vista concreta.
- `Select` carga las comunidades por su cuenta mediante `loadCommunities`; `app/constants/ministryApi.ts` expone los endpoints y `app/utils/search.ts` ya normaliza tildes/mayúsculas y prioriza municipio sobre C.P. y rótulo.
- `ROADMAP.md` mantiene pendientes «Save preferred fuel type in localStorage», «Remember last selected region» y «Share station via URL».

## Non-Goals

- No se añade backend, proxy, autenticación ni sincronización entre dispositivos.
- No se cambia la API del ministerio, el fetch directo desde el navegador ni el TTL de estaciones.
- No se serializan coordenadas GPS, `useLocation` ni el radio de 3 km en la URL.
- No se modifica el almacenamiento de favoritos (`favoriteStations`) ni el orden de resultados de la lista.
- No se cambia la prioridad de búsqueda ya establecida (municipio > C.P. > rótulo) ni el debounce de 300 ms.
- No se rediseña la cabecera, el mapa ni las tarjetas; solo se añaden los controles y estados descritos.

## Requirements

### REQ-001: Limpiar solo la búsqueda sin perder la comunidad

- `InputField` SHALL mostrar un botón accesible de limpieza (icono «X», `type="button"`) cuando el campo tenga texto y no esté deshabilitado.
- Al pulsarlo, `app/page.tsx` SHALL ejecutar `clearSearch`: cancelar el debounce pendiente, vaciar `inputValue` y `searchTerm`, desactivar `useLocation`/`locationRequested`, limpiar error de ubicación y `focusedStation`.
- `clearSearch` SHALL conservar `regionCode`, `stations`, combustibles disponibles, `selectedFuel`, favoritos y la lista resultante; no SHALL llamar a `clearSelections`.
- El botón `ClearButton` («Limpiar todas las selecciones») SHALL mantener su comportamiento actual de reiniciar también la comunidad.
- La acción del estado vacío «Limpiar búsqueda» SHALL seguir usando `clearSearch`.

### REQ-002: Placeholder y etiqueta accesibles coherentes

- El placeholder SHALL ser `Municipio, estación o C.P.`.
- El `aria-label` del input SHALL ser `Buscar por municipio, estación o código postal`.
- El comentario/docstring del componente SHALL describir los tres criterios de búsqueda.
- Los tests existentes que buscan el label antiguo SHALL actualizarse.

### REQ-003: Estado compartible en la URL

- La aplicación SHALL aceptar estos parámetros de query string:
  - `ccaa`: código `IDCCAA` de una comunidad existente.
  - `q`: texto de búsqueda, máximo 80 caracteres.
  - `fuel`: slug estable de combustible (`gasolina95`, `gasolina98`, `gasoleo-a`, `gasoleo-premium`).
- Al cargar, la aplicación SHALL hidratar `regionCode`, `inputValue`/`searchTerm` y `selectedFuel` desde la URL cuando los valores sean válidos; los valores inválidos o desconocidos SHALL ignorarse sin lanzar error.
- `ccaa` SHALL validarse contra el catálogo de `loadCommunities` antes de seleccionarlo y antes de lanzar la petición de estaciones; si el catálogo falla o no contiene el código, se ignorará el parámetro.
- `fuel` inválido SHALL caer al combustible por defecto (`gasolina95`). `q` SHALL truncarse a 80 caracteres y conservar espacios interiores; los parámetros ausentes no SHALL sobrescribir el estado por defecto/preferencias.
- Los cambios de `regionCode`, búsqueda aplicada y `selectedFuel` SHALL reflejarse en la URL con `history.replaceState`, preservando otros parámetros y el hash, sin añadir entradas al historial.
- La URL SHALL omitir `ccaa` y `q` cuando estén vacíos y `fuel` cuando sea el valor por defecto; no SHALL incluir coordenadas ni estado de geolocalización.
- La sincronización de URL SHALL esperar a que termine la hidratación inicial para no sobrescribir enlaces compartidos.

### REQ-004: Recordar última comunidad y combustible

- En `localStorage`, con clave versionada, se SHALL persistir la última `regionCode` y `selectedFuel` válidos.
- Al arrancar sin parámetros equivalentes en la URL, la aplicación SHALL restaurar primero la URL y después las preferencias guardadas; el valor por defecto queda como último recurso.
- Seleccionar una comunidad SHALL guardar esa comunidad; cambiar el combustible SHALL guardar ese combustible.
- `clearSelections` SHALL borrar la comunidad guardada, pero conservar el combustible preferido; la búsqueda no se persiste en preferencias.
- Los accesos a `localStorage` SHALL tolerar modo privado, JSON corrupto, valores no válidos y errores de cuota sin romper la página.

### REQ-005: Accesos rápidos a comunidades frecuentes

- En el estado inicial sin comunidad seleccionada, se SHALL mostrar una lista breve de botones accesibles con comunidades frecuentes (Madrid, Cataluña, Andalucía y Comunitat/Comunidad Valenciana) resueltas contra el catálogo real de comunidades; las que no existan en el catálogo se omiten.
- Pulsar una comunidad SHALL seleccionarla mediante el mismo flujo que `Select` (incluida la carga de estaciones, limpieza de búsqueda y guardado de preferencia).
- Los accesos rápidos SHALL desaparecer al seleccionar una comunidad o cuando el catálogo no esté disponible; no SHALL bloquear la carga del resto de la página si falla la petición de comunidades.
- Los botones SHALL ser controles nativos con foco visible y texto comprensible sin depender solo del color.

## Acceptance Criteria

1. Con una comunidad seleccionada, escribir una búsqueda y pulsar la «X» del input limpia el texto y la búsqueda, pero conserva la comunidad, el combustible, los favoritos y las estaciones cargadas.
2. El placeholder y el nombre accesible del buscador indican municipio, estación y C.P.
3. Abrir una URL con `ccaa`, `q` y `fuel` válidos restaura esa vista; un `ccaa` inexistente o un `fuel` inválido se ignoran sin provocar una petición a una comunidad desconocida.
4. Cambiar comunidad, búsqueda o combustible actualiza la URL con `replaceState` sin crear entradas de historial y sin incluir coordenadas GPS.
5. Recargar sin query string restaura la última comunidad/combustible guardados; `clearSelections` elimina la comunidad recordada y conserva el combustible.
6. El estado inicial muestra los accesos rápidos disponibles y seleccionar uno carga su comunidad.
7. `localStorage` o `sessionStorage` corruptos/no disponibles no rompen la aplicación.
8. Pasan `npm test -- --run`, `npm run lint` y `npm run build`; la verificación en navegador cubre escritorio y móvil (incluida URL compartida y recarga).

## Verificación

- `npm test -- --run`: 25 archivos, 169 tests en verde.
- `npm run lint`: 0 errores (aviso preexistente en `coverage/block-navigation.js`).
- `npm run build`: compilación y prerender de Next.js correctos.
- Verificación en navegador: escritorio y móvil (390×844) comprobados con la API real; URL compartida, recarga con preferencias, chips iniciales, limpieza de búsqueda sin perder comunidad/combustible y `replaceState` correctos, sin overflow horizontal en móvil.
