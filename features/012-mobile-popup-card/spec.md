# Spec: Popup de estación compacto y visible en móvil

## Estado

En implementación sobre `feat/012-mobile-popup-card`. Versión objetivo: siguiente parche posterior a `3.1.0`.

## Goal

Hacer que el popup de `StationCard` quepa y sea legible en la vista móvil del mapa sin recortar información, corrigiendo los márgenes heredados de Leaflet y compactando la tarjeta en pantallas pequeñas sin alterar el diseño de escritorio.

## Contexto y decisiones

- En `390×844` el mapa mide `456px` de alto, pero el popup mide `548px` (`290px` de ancho) y queda recortado por `overflow-hidden` del mapa: desaparecen los combustibles secundarios y el enlace a Google Maps.
- Leaflet aplica `.leaflet-popup-content p { margin: 1.3em 0; }`, que gana en especificidad a las utilidades `mt-*` de Tailwind y añade huecos verticales de hasta `31px` por párrafo. Resetear ese margen solo dentro del popup elimina la mayor parte del exceso.
- En móvil/tablet (`< lg`) el popup puede aprovechar más ancho: `min(340px, calc(100vw - 24px))`, y limitar su contenido con scroll interno como red de seguridad para horarios largos o filas adicionales.
- Los cambios de compactación se aplican con variantes `max-lg:` para conservar intacta la tarjeta de escritorio (`290px` / `256px`).
- El popup sigue montándose bajo demanda (`009-lazy-map-popups`) y refrescando su geometría al abrirse.

## Requirements

### REQ-001: Reset de márgenes de párrafos de Leaflet

- Los `<p>` dentro de `.leaflet-popup-content` SHALL tener margen `0`, sin afectar al resto de la aplicación.
- El espaciado interno de la tarjeta SHALL controlarse con padding/utilidades propias del componente.

### REQ-002: Popup adaptable en móvil y tablet

- Por debajo de `lg` (`1024px`), el wrapper del popup SHALL tener `width: min(340px, calc(100vw - 24px))` y el contenido `width: auto` con margen `12px`.
- El contenido del popup SHALL limitar su altura máxima para no superar el mapa (`clamp(220px, calc(54svh - 72px), 430px)`) y permitir scroll vertical interno solo si es necesario.
- En dispositivos táctiles (`pointer: coarse`) la barra de scroll nativa SHALL ocultarse para no tapar valores; en puntero fino SHALL reservarse un gutter estable.
- El botón de cierre SHALL permanecer visible y fuera del área desplazable.
- En escritorio (`>= lg`) SHALL mantenerse el tamaño y espaciado actuales (`290px` / `256px`, margen `16px`).

### REQ-003: Tarjeta compacta sin pérdida de información

- En `< lg`, `StationCard` SHALL ocultar solo la etiqueta decorativa `Estación de servicio` y reducir paddings/alturas de filas, manteniendo visibles nombre, insignias, acciones, precio protagonista, delta, ahorro en 50 L, municipio, código postal, horario, combustibles restantes, distancia (si aplica) y enlace a Google Maps.
- El horario SHALL poder ocupar varias líneas; cada fila del grid de detalles SHALL tener un único borde inferior continuo a todo lo ancho, sin escalones entre etiqueta y valor.
- Municipio y código postal SHALL compartirse en una misma fila (`Municipio · C.P.`) con etiqueta accesible para el código postal.
- La acción de Google Maps y los botones de compartir/favorito SHALL conservar sus áreas táctiles y etiquetas accesibles.

### REQ-004: Verificación

- Se SHALL verificar en navegador a `390×844` que el popup completo cabe en el mapa sin recorte y que, con una tarjeta larga, aparece scroll interno en lugar de recortarse.
- Se SHALL verificar en escritorio (`1440×1000`) que el popup mantiene el diseño existente.
- Se SHALL añadir/actualizar tests de `StationCard` para la fila combinada de municipio y código postal.
- Se SHALL actualizar `DESIGN.md` y `constitution/ROADMAP.md`.

## Acceptance Criteria

1. En móvil el popup no queda recortado por el mapa y toda la información es alcanzable.
2. Los párrafos del popup no reciben los márgenes `1.3em` de Leaflet.
3. La tarjeta móvil es más compacta y usa el ancho disponible; escritorio no cambia visualmente.
4. Si el contenido excede la altura disponible, el popup hace scroll interno y mantiene visible el botón de cierre.
5. Pasan `npm test -- --run`, `npm run lint` y `npm run build`.

## Verificación

- `390×844`, estación 5798: popup `320×343` dentro del mapa `375×456` (`y=82..425` frente a mapa `y=65..521`), sin scroll interno y con enlace a Google Maps visible.
- `390×844`, estación 12273 con horario de dos tramos: `Horario` en dos líneas y borde inferior de la fila continuo de extremo a extremo; popup dentro del mapa sin recorte.
- `390×667`, estación 13985 con horario largo: popup `320×314` dentro del mapa de `380px` de alto; contenido con scroll interno (`349px` de contenido en `288px` visibles) y botón de cierre visible.
- `1440×1000`: popup `290×396` con contenido `256px` de ancho y sin overflow interno.
- `npm test -- --run`: 36 archivos, 290 tests en verde.
- `npm run lint`: 0 errores (1 warning preexistente en `coverage/block-navigation.js`).
- `npm run build`: compilación y TypeScript correctos.
