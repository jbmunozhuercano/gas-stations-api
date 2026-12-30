# Spec: Planificación de ruta y gasolineras en el corredor

## Estado

Especificado. Pendiente de implementación sobre `main` (v3.0.0) después de `004`–`010`. Versión objetivo: siguiente minor posterior a `3.1.0` (`3.2.0`).

## Goal

Permitir planificar una ruta en coche entre dos puntos A y B y mostrar en el mapa y en la lista las gasolineras situadas dentro de un corredor fijo de 5 km a cada lado del trazado, reutilizando los datos oficiales, filtros, ordenación, estados y componentes visuales existentes.

## Contexto y decisiones

- La app ya carga estaciones del ministerio por comunidad autónoma, las cachea en `sessionStorage` (máximo 3 regiones) y deriva vistas incrementales por combustible. El mapa usa Leaflet con `react-leaflet`, marcadores propios, clusters, popups diferidos y sincronización con la lista.
- Las rutas pueden cruzar comunidades autónomas, por lo que el modo ruta no puede depender de la comunidad seleccionada. Se usará el endpoint oficial de todas las estaciones de España (`EstacionesTerrestres/`) bajo demanda, con caché en memoria y sin persistirlo en `sessionStorage`.
- A y B se pueden introducir como direcciones o seleccionar haciendo clic en el mapa.
- El proveedor de rutas y geocodificación será público y sin clave, llamado desde el navegador como el ministerio: OSRM para rutas y Nominatim para direcciones.
- «En ruta» significa dentro de un corredor fijo de 5 km a cada lado de la polilínea, no un cálculo exacto de desvío mediante rutas alternativas por estación.
- El modo ruta no serializa coordenadas en la URL ni comparte la ruta completa en el MVP.

## Non-Goals

- No autocompletado de direcciones ni búsqueda de direcciones mientras se escribe.
- No cálculo exacto de desvío o tiempo de llegada por estación.
- No rutas con múltiples paradas ni perfiles distintos de coche.
- No compartir la ruta completa por URL ni persistir puntos A/B entre recargas.
- No añadir dependencias de routing/geometría (`turf`, librerías de mapas de pago, etc.).
- No cambiar clustering, popups, favoritos, geolocalización, ordenación o caché regional fuera de lo necesario para el modo ruta.
- No implementar un backend propio ni proxy para OSRM/Nominatim en el MVP.
- No compartir una estación desde el popup mientras el modo ruta esté activo; se restaurará el comportamiento actual al volver al modo comunidad (follow-up: compartir vista de ruta).

## Requirements

### REQ-001: Planificador de ruta A/B

- La aplicación SHALL ofrecer un modo `Ruta` accesible desde la barra de filtros y desde el estado inicial sin comunidad seleccionada.
- El planificador SHALL permitir introducir A y B como direcciones o seleccionarlos con clic en el mapa, intercambiar A/B, calcular la ruta y limpiar la ruta.
- Cada extremo SHALL mostrar su estado: vacío, resolviendo dirección, resuelto con etiqueta o coordenadas, o con error.
- La ruta SHALL calcularse solo tras una acción explícita (`Calcular ruta`) y no en cada pulsación de tecla.
- Si falta algún extremo, los puntos coinciden o no son válidos, la UI SHALL mostrar un error comprensible sin lanzar peticiones.
- El estado de comunidad seleccionada no SHALL destruirse al entrar en modo ruta; se ignorará mientras haya ruta activa y se restaurará al limpiarla.

### REQ-002: Geocodificación de direcciones

- Las direcciones SHALL geocodificarse con Nominatim (`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=3&accept-language=es&q=...`) únicamente al confirmar la dirección o al calcular la ruta, nunca como autocompletado.
- Si hay varias coincidencias, la UI SHALL mostrar hasta 3 candidatas para que el usuario elija; si hay una única coincidencia, se asignará directamente.
- Las peticiones SHALL incluir timeout y `AbortController`, gestionar errores de red/cuota y mostrar mensajes en español con opción de reintentar.
- Las peticiones de geocodificación SHALL serializarse y espaciarse al menos 1 segundo entre sí, y cachearse en memoria por consulta normalizada para respetar la política de uso de Nominatim.
- La interfaz SHALL mostrar atribución a OpenStreetMap/Nominatim y explicar que la dirección se busca al confirmar, no al escribir.

### REQ-003: Cálculo de ruta con OSRM

- La ruta SHALL solicitarse a OSRM en modo conducción con geometría completa en GeoJSON:
  `https://router.project-osrm.org/route/v1/driving/{lonA},{latA};{lonB},{latB}?overview=full&geometries=geojson&steps=false`.
- La respuesta SHALL validarse (`code === 'Ok'`, `routes[0]` presente) y transformarse a:
  - polilínea en orden Leaflet `[lat, lon]` a partir de GeoJSON `[lon, lat]`;
  - distancia en km a partir de `distance` en metros;
  - duración en minutos a partir de `duration` en segundos;
  - puntos A/B y etiquetas asociadas.
- Los errores `NoRoute`, HTTP no OK, timeout, respuesta inválida y error de red SHALL mostrarse en español, indicando si el problema es de la ruta o de conexión, con opción de reintentar.
- Las peticiones SHALL tener timeout y `AbortController`; las rutas idénticas normalizadas podrán cachearse en memoria durante la sesión.
- La interfaz SHALL mostrar atribución a OSRM y OpenStreetMap.

### REQ-004: Catálogo completo de estaciones bajo demanda

- Al calcular una ruta válida se SHALL cargar el catálogo completo de España desde `${MINISTRY_BASE_URL}/EstacionesTerrestres/` si no existe una entrada vigente en caché.
- El catálogo completo SHALL cachearse solo en memoria con TTL de 10 minutos; nunca SHALL escribirse en `sessionStorage` ni en `localStorage`.
- La caché regional existente (`gasStationsCache:v1:*`, máximo 3 regiones) SHALL conservar su comportamiento intacto.
- La carga completa SHALL usar un timeout específico (30 s inicialmente, ajustable tras medir el endpoint), `AbortController` y un estado de error con `Reintentar` que no impida seguir viendo la ruta calculada.
- Si la carga de estaciones falla, la polilínea y el resumen de ruta SHALL seguir visibles y la lista/mapa de estaciones SHALL mostrar el error correspondiente.

### REQ-005: Filtrado por corredor fijo de 5 km

- Se SHALL considerar «en ruta» toda estación cuya distancia mínima a la polilínea de la ruta sea menor o igual a 5 km (constante `ROUTE_CORRIDOR_KM = 5`).
- El cálculo SHALL:
  - prefiltrar estaciones por el bounding box de la ruta expandido en 5 km;
  - convertir coordenadas con coma decimal y descartar coordenadas inválidas;
  - calcular la distancia mínima punto-segmento sobre todos los segmentos de la polilínea mediante proyección local adecuada para distancias cortas (equirectangular con corrección por latitud);
  - incluir los extremos de la ruta y devolver `routeDistance` en km.
- El filtro de corredor SHALL aplicarse sobre las estaciones crudas antes de construir vistas de precio, estado de apertura o marcadores, para no procesar las ~11.500 estaciones completas en cada cambio de filtro.
- El corredor SHALL ser la base del modo ruta; después se aplicarán los filtros existentes: combustible seleccionado, búsqueda, abiertas ahora, favoritos y ordenación (`precio`/`apertura`; `distancia` sigue reservado a geolocalización).
- La estación más barata y las insignias `Más barata`/`Cerrada` SHALL recalcularse sobre las estaciones visibles del corredor.
- En modo ruta la lista SHALL mostrar las estaciones del corredor aunque no haya búsqueda ni ubicación; no SHALL aplicarse el panel de solo favoritos.

### REQ-006: Mapa con ruta, extremos y selección por clic

- Con una ruta activa, el mapa SHALL mostrarse aunque no haya comunidad seleccionada y SHALL pintar:
  - la polilínea de la ruta con un estilo diferenciado del resto de marcadores;
  - marcadores accesibles de inicio A y fin B;
  - las estaciones del corredor con los marcadores, colores, clusters, popups, foco y más barata existentes.
- Al calcular una ruta o cambiar sus extremos, el mapa SHALL encuadrar el trazado completo (`fitBounds`) y después mantener el comportamiento actual de foco/lista.
- El modo de selección por clic SHALL activarse desde A o B, mostrar una indicación accesible y asignar el siguiente clic en el mapa al extremo activo; los clics en marcadores o popups no SHALL asignar un punto nuevo.
- La selección por clic SHALL poder cancelarse con `Escape` o con la acción de cancelar del panel, y no SHALL requerir geocodificación inversa en el MVP.
- La polilínea y los extremos SHALL conservar la atribución de OpenStreetMap y añadir la de OSRM.

### REQ-007: Interfaz, responsive y accesibilidad

- El panel de ruta SHALL ser usable con teclado y lector de pantalla, con etiquetas explícitas para A, B, dirección, elegir en mapa, intercambiar, calcular y limpiar.
- El resumen de ruta SHALL mostrar distancia total, duración estimada, nombre/etiqueta de A y B y número de estaciones del corredor.
- Cada estación del corredor SHALL mostrar `A X,X km de la ruta` en lista y popup, usando coma decimal y el sistema visual existente.
- Los estados de carga, error, ruta sin estaciones y corredor sin resultados SHALL ser claros y accesibles, sin duplicar `role="status"` ni anuncios.
- En móvil el panel SHALL adaptarse sobre la barra fija inferior sin overflow horizontal; en escritorio SHALL convivir con la barra flotante, la lista superpuesta, la leyenda y los controles de Leaflet sin solapamientos.
- Al limpiar la ruta se SHALL restaurar el modo comunidad/estado previo, la lista y el mapa existentes.
- El modo ruta SHALL respetar `prefers-reduced-motion` y no añadir animaciones obligatorias.

### REQ-008: Compatibilidad, pruebas y documentación

- El modo comunidad, la caché regional, filtros, URL compartida existente, geolocalización, favoritos y compartir estación en modo comunidad SHALL seguir funcionando sin regresiones.
- En modo ruta, la acción de compartir estación del popup SHALL ocultarse o deshabilitarse en el MVP para no generar enlaces sin la ruta; al salir del modo ruta se restaurará.
- Se SHALL añadir cobertura de:
  - parseo/errores de OSRM y Nominatim;
  - espaciado/caché de geocodificación;
  - caché en memoria del catálogo completo sin escritura en `sessionStorage`;
  - distancia punto-polilínea, bbox, extremos y corredor;
  - `RoutePlanner`, mapa con polilínea/A/B y modo clic;
  - página con ruta por direcciones, ruta por mapa, filtros, estados de error y limpieza.
- Se SHALL actualizar `DESIGN.md`, `docs/TESTING.md`, `constitution/ROADMAP.md` y la sección `Verificación` de esta spec al implementar.

## Acceptance Criteria

1. Se puede introducir una dirección en A y otra en B, resolverlas con Nominatim solo al confirmar y calcular una ruta OSRM; también se pueden asignar A y B con dos clics en el mapa.
2. El panel permite intercambiar A/B, calcular, cancelar selección en mapa y limpiar; los errores de dirección, ruta o estaciones son legibles y reintentables.
3. Al calcular una ruta válida se carga el catálogo completo de España una sola vez en memoria, sin escribirlo en `sessionStorage`, y se muestran solo estaciones a ≤ 5 km de la polilínea.
4. El mapa encuadra la ruta y muestra polilínea, extremos A/B y estaciones del corredor con marcadores, popups, colores, foco y más barata existentes.
5. Los filtros existentes de combustible, búsqueda, abiertas ahora, favoritos y ordenación se aplican al corredor y recalculan la lista y la más barata.
6. Cada estación del corredor muestra su distancia a la ruta en lista y popup; los estados vacíos de corredor/ruta sin estaciones explican la situación.
7. La UI funciona en escritorio y móvil sin overflow ni solapamientos con la barra, leyenda, lista o controles del mapa, y los anuncios accesibles no se duplican.
8. Limpiar la ruta restaura el modo comunidad anterior; el modo comunidad y el resto de funciones existentes no presentan regresiones.
9. Pasan `npm test -- --run`, `npm run lint` y `npm run build`; la verificación en navegador cubre rutas por dirección y por clic, filtros, errores y móvil/escritorio.

## Verificación

Pendiente de implementación.
