# Spec: Compartir estación, filtro de abiertas y ahorro estimado

## Estado

Implementado en `feat/004-tailwind-redesign`. Depende de `005-search-url-preferences` (estado en URL y `buildShareStateUrl`) y de `006-visual-polish-map-list` / `007-persistent-cache-render` (precio protagonista, `openById` y estado de apertura). Versión objetivo: siguiente minor posterior a `3.0.0`.

## Goal

Convertir acciones útiles que hoy existen de forma implícita en funciones descubribles y accionables: compartir una estación concreta desde el mapa, filtrar y ordenar resultados según el momento de uso (abiertas ahora, precio, distancia) y traducir la diferencia frente a la media a un ahorro comprensible por depósito.

## Contexto y estado de partida

- `app/utils/shareState.ts` ya parsea y construye `ccaa`, `q`, `fuel` y `station`, y `app/page.tsx` mantiene la URL sincronizada con `history.replaceState`. Sin embargo, no existe ningún control visible para compartir una estación: el usuario tendría que copiar la URL manualmente.
- `app/page.tsx` calcula `openById` con `buildOpenStatusMap(stationViews, referenceNow)` y `filteredStations` con búsqueda o geolocalización, pero no hay filtro por estado de apertura ni selector de orden.
- `StationList` ordena siempre favoritos primero y después por precio ascendente; aunque `filterStationsByDistance` devuelve estaciones con `distance` ordenadas, la lista vuelve a ordenar por precio. No existe control para elegir distancia o apertura.
- `StationCard` muestra el precio protagonista y el delta frente a la media con `formatDelta`, pero no traduce ese delta a euros por depósito.
- La región de anuncios `aria-live="polite"` de `page.tsx` anuncia el conteo y el combustible; deberá reflejar también el filtro de abiertas y el orden efectivo.

## Non-Goals

- No se añade backend, proxy ni nuevos endpoints; se sigue consultando la API del ministerio desde el navegador.
- No se persisten el filtro de abiertas ni el orden en `localStorage`; su fuente de verdad es la URL (preferencias de comunidad/combustible no cambian).
- No se guarda historial de precios ni se estima un ahorro anual o por kilómetro.
- No se cambia el radio de geolocalización de 3 km ni se añade orden por distancia fuera de ese radio.
- No se rediseña la barra de filtros ni la tarjeta de estación; se reutilizan tokens y controles existentes.
- No se modifica el formato de precio/delta de la lista ni se añaden botones de compartir en cada ticket de la lista (solo popup del mapa).
- No se implementa analítica ni seguimiento de eventos de compartir.

## Requirements

### REQ-001: Compartir estación desde el popup

- El popup del mapa (`StationCard` dentro de `GasStationsMap`) SHALL incluir un botón nativo `Compartir` con etiqueta accesible que identifique la estación (por ejemplo `Compartir estación`, con el nombre en el texto o `aria-label`) y un objetivo táctil de al menos 32 px.
- Al pulsarlo, la aplicación SHALL construir una URL absoluta y canónica con la ruta y origen actuales, el `station` de la estación seleccionada y el estado de vista vigente (`ccaa`, `q`, `fuel`, `open`, `sort`), reutilizando `buildShareStateUrl`/`buildShareStateQuery` y preservando parámetros ajenos y el hash. No SHALL incluir coordenadas GPS.
- La URL SHALL ser válida para abrir la estación directamente: al cargarla se aplica la comunidad, búsqueda, combustible y filtros/orden codificados, y la estación queda enfocada cuando está disponible en los resultados.
- El botón SHALL usar `navigator.share` si está disponible y la promesa se resuelve; si no está disponible o falla por un motivo distinto de cancelación, SHALL intentar copiar la URL con `navigator.clipboard.writeText`.
- Si el usuario cancela el diálogo nativo (`AbortError`), no SHALL mostrarse error ni cambiarse el estado a éxito.
- Tras compartir o copiar, el componente SHALL mostrar una confirmación breve y accesible (`Enlace copiado` o `Enlace compartido`) en una región `aria-live="polite"`, sin mover el foco ni provocar saltos de layout. Si ambas vías fallan, SHALL mostrar un mensaje de error comprensible sin lanzar excepciones.
- La lógica de compartir/copiar SHALL ser testeable con dependencias inyectables o globals simulados, y no SHALL romper en SSR ni cuando `navigator` no existe.

### REQ-002: Filtro «Abiertas ahora» y orden configurable

- La barra de filtros SHALL ofrecer un control accesible de tipo checkbox/switch con etiqueta `Abiertas ahora` (o `Solo abiertas ahora`) que, cuando esté activo, limite los resultados mostrados a las estaciones cuyo estado en `openById` sea `true`.
- Las estaciones con estado desconocido (`null`) o cerradas (`false`) SHALL quedar excluidas mientras el filtro esté activo; el filtro SHALL aplicarse después de la búsqueda/ubicación y antes de calcular el conteo, la media, el centro, los clusters, la lista y el anuncio accesible.
- La barra SHALL ofrecer un `select` accesible con etiqueta `Ordenar por` y estas opciones:
  - `Precio` (valor `precio`, por defecto): favoritos primero y después precio ascendente, conservando el comportamiento actual.
  - `Distancia` (valor `distancia`): favoritos primero y después distancia ascendente; SHALL estar deshabilitada o no seleccionable si no hay coordenadas de geolocalización activas. Si la URL solicita `sort=distancia` sin coordenadas, la aplicación SHALL usar `precio` como orden efectivo.
  - `Abiertas primero` (valor `apertura`): favoritos primero y después abiertas (`true`), desconocidas (`null`) y cerradas (`false`); dentro de cada grupo, precio ascendente.
- En todos los órdenes, los elementos sin valor finito para el criterio SHALL quedar al final; los empates SHALL resolverse de forma determinista (precio ascendente y, si persiste, `IDEESS` ascendente).
- Cambiar el filtro o el orden SHALL conservar la comunidad, búsqueda, combustible y favoritos; el estado SHALL reflejarse en la URL con `replaceState` (`open=1` solo cuando esté activo; `sort` solo cuando no sea `precio`), preservando el resto de parámetros y el hash.
- Al hidratar desde URL, `open=1` SHALL activar el filtro y valores de `sort` desconocidos SHALL ignorarse cayendo en `precio`; sin parámetros, ambos toman su valor por defecto.
- `clearSelections` SHALL restablecer filtro y orden a sus valores por defecto; el estado vacío causado únicamente por `Abiertas ahora` SHALL explicar el motivo y ofrecer una acción para quitar ese filtro sin borrar la comunidad ni la búsqueda.
- El anuncio `aria-live="polite"` SHALL incluir el número de resultados tras aplicar el filtro y el orden efectivo (por ejemplo `2 estaciones abiertas ahora, ordenadas por Precio`), sin duplicar el `role="status"` de carga existente.
- Los controles SHALL ser usables con teclado, tener foco visible, no depender solo del color y no provocar overflow horizontal en móvil (390×844).

### REQ-003: Ahorro estimado por depósito en el popup

- En el bloque de precio protagonista de `StationCard`, cuando el precio seleccionado y `averagePrice` sean finitos y su delta sea distinto de cero, SHALL mostrarse una línea secundaria con la diferencia estimada para un depósito de 50 litros:
  - Por debajo de la media: `≈ {importe} € menos en 50 L`.
  - Por encima de la media: `≈ {importe} € más en 50 L`.
- El importe SHALL calcularse como `abs(precio - media) * 50`, formatearse con dos decimales y coma decimal (reutilizando `formatPrice` o un helper equivalente) y omitirse si el delta es cero, no finito o no hay media/precio válidos.
- La línea SHALL usar el mismo tono semántico que el delta (`signal-green` para menos, `signal-red` para más) y texto explícito (`menos`/`más`), de modo que el significado no dependa solo del color.
- La lógica de cálculo/formato SHALL extraerse a una función pura testeable en `app/utils/priceFormat.ts` y cubrirse con tests de valores positivos, negativos, cero, `NaN`, redondeo y formato español.
- El popup SHALL conservar su estructura accesible, el enlace a Google Maps, el botón de favorito y el resto de filas de combustible sin cambios.

## Acceptance Criteria

1. Con una estación enfocada, el popup muestra un botón `Compartir`; al pulsarlo con `navigator.share` disponible se comparte la URL con `station` y el estado de vista, y al cancelar no aparece error.
2. Sin `navigator.share`, o si falla, se copia la URL al portapapeles y se anuncia `Enlace copiado`; si también falla el portapapeles se muestra un error accesible.
3. Abrir la URL compartida restaura comunidad, búsqueda, combustible, filtro/orden y estación enfocada; la URL no contiene coordenadas.
4. Activar `Abiertas ahora` elimina de lista y mapa las estaciones cerradas o de apertura desconocida, actualiza conteo/media/anuncio y muestra un estado vacío específico con acción para quitar el filtro.
5. El selector de orden cambia el orden de la lista entre precio, distancia (solo con coordenadas) y apertura, mantiene favoritos primero y resuelve empates de forma determinista.
6. `open=1` y `sort` se reflejan en la URL con `replaceState`, se hidratan correctamente y un valor inválido de `sort` cae en `precio`; `clearSelections` los restablece.
7. El popup muestra `≈ X,XX € menos/más en 50 L` solo cuando corresponde y con formato español; los tests unitarios de la función pura pasan.
8. Pasan `npm test -- --run`, `npm run lint` y `npm run build`; la verificación en navegador cubre escritorio y móvil, teclado, anuncios accesibles y ausencia de overflow horizontal.

## Verificación

- `npm test -- --run`: 33 archivos / 262 tests OK, incluyendo tests unitarios de `shareState`, `shareUrl`, `stationSort` y `priceFormat`, y tests de componente/página de compartir, filtro de abiertas, orden, URL, estado vacío, anuncios y ahorro.
- `npm run lint`: 0 errores (1 warning preexistente en `coverage/block-navigation.js`).
- `npm run build`: compilación y generación estática correctas.
- Verificación manual con `agent-browser`: escritorio `1440×1000` y móvil `390×844`; filtro `Abiertas ahora`, orden `Abiertas primero`, URL sincronizada e hidratada al recargar, popup con botón `Compartir`, línea de ahorro de 50 L, fallback a portapapeles (`Enlace copiado`) y ausencia de overflow horizontal o errores de consola.
