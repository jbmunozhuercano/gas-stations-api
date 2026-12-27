# Spec: UX y fiabilidad de búsqueda

## Estado

Implementado y mergeado en `main` (v2.6.0). Los puntos que 002 dejó fuera de alcance sobre `motion`, FontAwesome, vista de favoritos en escritorio y mapa diferido/viewport se resolvieron después en `003-rendering-performance`; la lista actual añade teclado móvil awareness y límite de 50 con «Ver más».

## Goal

Eliminar fricciones y fallos de fiabilidad en la búsqueda de gasolineras: poder escribir municipios con espacios y apóstrofos, buscar por rótulo/código postal ignorando tildes, entender siempre el estado de la aplicación (cargando, vacío, error con reintento), recuperarse de fallos de geolocalización y evitar peticiones huérfanas o repetidas.

## Non-Goals

- No se cambia el modelo de datos ni se añade backend/proxy (la API del ministerio sigue llamándose desde el navegador).
- Fuera del alcance de 002 (resuelto posteriormente en 003): eliminar `motion`/FontAwesome, clustering/filtrado por viewport y carga diferida del mapa.
- No se cambia el comportamiento de favoritos ni de la lista en escritorio/móvil salvo la estructura accesible de cada item. La vista de favoritos en escritorio sin búsqueda se incorporó después, junto con el corazón en el popup y el límite de lista de 003.

## Requirements

### REQ-001: Entrada de texto libre (U1, U2)

`InputField` SHALL permitir cualquier carácter y SHALL NOT recortar el valor mientras se escribe. La búsqueda SHALL normalizar mayúsculas y tildes (incluida `ñ`) y SHALL coincidir con `Municipio`, `Rótulo` o `C.P.`.

### REQ-002: Geolocalización recuperable (U4)

`LocationButton` SHALL permanecer habilitado cuando existe una CCAA seleccionada aunque la geolocalización haya fallado, para permitir reintentar. Durante la geolocalización SHALL mostrarse un indicador visible también en móvil. `useGeolocation` SHALL usar timeout de 8 s y baja precisión.

### REQ-003: Sin saltos de scroll al teclear (U5)

La escritura en el buscador SHALL NOT desplazar la página. Solo la selección explícita de una estación SHALL desplazar el mapa a la vista, limpiando el timer si el componente se desmonta.

### REQ-004: Estados de carga, vacío y error (U3)

- Mientras se cargan estaciones SHALL mostrarse un indicador accesible (`aria-busy`, texto de estado).
- Sin resultados SHALL mostrarse un mensaje contextual con acción para limpiar búsqueda/ubicación cuando aplique.
- Un error de carga SHALL mostrarse en un `role="alert"` con botón «Reintentar».

### REQ-005: Peticiones cancelables, con timeout y caché (R4)

- Al cambiar de CCAA o desmontar, la petición en curso SHALL abortarse y su resultado SHALL ignorarse.
- Las peticiones SHALL tener timeout de 10 s y mensaje específico.
- Las respuestas exitosas por CCAA SHALL cachearse en memoria 10 minutos.
- El listado de comunidades SHALL cachearse, mostrar estado de carga/error y ofrecer reintento sin recargar la página.

### REQ-006: Tarjeta y lista accesibles (U8, U9, U11)

- `StationCard` SHALL mostrar el horario como nodos React (sin `dangerouslySetInnerHTML`), SHALL permitir abrir Google Maps también en estaciones cerradas y SHALL usar «Gasóleo» con tilde.
- Cada item de `StationList` SHALL ser un botón nativo para abrir el mapa, sin anidar el botón de favorito dentro de otro botón interactivo.
- `LocationInfo` SHALL pluralizar «gasolinera/gasolineras».
- `layout.tsx` SHALL incluir `preconnect` al dominio del ministerio.

## Acceptance Criteria

1. Escribir «San Sebastián» o «L'Hospitalet» funciona y se conserva el texto mientras se escribe.
2. Buscar «alcorcon» encuentra municipio «Alcorcón»; buscar un C.P. o parte del rótulo también filtra.
3. Tras denegar geolocalización, el botón «Cerca de mí» sigue habilitado y puede reintentarse.
4. Al escribir no hay `scrollIntoView`; al pulsar una estación sí.
5. Cargando, vacío y error son visibles y accesibles; «Reintentar» relanza la petición.
6. Cambiar de CCAA rápidamente no muestra datos de la anterior.
7. Los tests actualizados y nuevos pasan; `npm run lint` y `npm run build` pasan.
8. `LocationButton` recupera el intento tras error de geolocalización y `preconnect` está presente en `layout.tsx`.

## Verificación

- Suite conjunta 002+003 en `main` (v2.6.1): 20 archivos, 126 tests; `npm run lint` (0 errores, 1 warning en `coverage/block-navigation.js`); `npm run build` correcto.
- No quedan peticiones sin `AbortController` ni `sanitizeHtml` en `StationCard`/`StationList`; `StationList` usa botón principal nativo y botón corazón hermano.
