# Plan: Popup de estación compacto en móvil

## Enfoque

1. Resetear en `app/globals.css` los márgenes de `<p>` dentro de `.leaflet-popup-content` con especificidad suficiente para ganar a Leaflet, y sustituir los `mt-*` afectados de `StationCard` por padding.
2. Añadir reglas `@media (max-width: 1023px)` para ensanchar el popup, reducir su margen y limitar la altura del contenido con scroll interno.
3. Aplicar clases `max-lg:` en `StationCard` para ocultar la etiqueta decorativa y compactar cabecera, bloque de precio, filas de detalle y enlace a Google Maps.
4. Combinar municipio y código postal en una sola fila de detalle con texto accesible.
5. Añadir cobertura de la fila combinada, actualizar `DESIGN.md` y `ROADMAP.md`, y verificar en navegador móvil/escritorio.

## Archivos

- `app/globals.css`
- `app/components/StationCard/index.tsx`
- `app/components/StationCard/__tests__/StationCard.test.tsx`
- `DESIGN.md`
- `constitution/ROADMAP.md`
- `features/012-mobile-popup-card/*`

## Riesgos

- El scroll interno podría interferir con la interacción del mapa; se limita a `overflow-y: auto` dentro del contenido y se comprueba en navegador.
- Cambiar la fila de municipio/C.P. puede afectar tests que buscan `Madrid`; se mantiene en un `<span>` con texto exacto.
- El autoPan de Leaflet depende de medir el DOM tras el montaje; el `popup.update()` existente se conserva y se verifica visualmente.
